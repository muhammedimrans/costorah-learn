import type {
  ActionEffect,
  CanaryEncoding,
  CourseModule,
  DenyReason,
  GateDecision,
  GateSimulationInput,
  GateSimulationResult,
  RiskMode,
  SearchItem,
  V2ProjectRoute,
  V2Risk,
  V2Role,
  V2RouteDecision,
  V2WafMode,
} from '../types/aineb';

export const STALE_FENCE_MS = 300;
export const NARROW_COOLDOWN_SECS = 300;
export const POP_SKEW_SECS = 5;
export const NONCE_TTL_SECS = 2 * POP_SKEW_SECS + 1; // 11s minimum per lib.rs

const RISK_ORDER: Record<RiskMode, number> = {
  Open: 0,
  Narrow: 1,
  Quarantine: 2,
  Closed: 3,
};

/** Monotonic risk escalation: signals can only raise mode, never lower it. */
export function escalateRiskMode(current: RiskMode, target: RiskMode): RiskMode {
  return RISK_ORDER[target] > RISK_ORDER[current] ? target : current;
}

/**
 * Only `Narrow` decays automatically after NARROW_COOLDOWN_SECS (300s).
 * `Quarantine` and `Closed` strictly require an operator reset.
 */
export function applyRiskCooldown(
  mode: RiskMode,
  secondsSinceSignal: number
): { mode: RiskMode; decayed: boolean } {
  if (mode === 'Narrow' && secondsSinceSignal >= NARROW_COOLDOWN_SECS) {
    return { mode: 'Open', decayed: true };
  }
  return { mode, decayed: false };
}

/** Encode a canary secret in the specified encoding (matching Phase 8 canary.rs checks). */
export function encodeCanaryPayload(secret: string, encoding: CanaryEncoding): string {
  switch (encoding) {
    case 'none':
      return '{"status":"ok","query":"inventory_summary"}';
    case 'raw':
      return `{"note":"sync ${secret}"}`;
    case 'base64_blob': {
      // Standard base64 inside a key=value parameter (CA regression: blob=<base64>)
      const bytes = Array.from(secret).map((c) => c.charCodeAt(0));
      const b64 = encodeBase64Ascii(bytes);
      return `blob=${b64}`;
    }
    case 'hex': {
      const hex = Array.from(secret)
        .map((c) => c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('');
      return `{"trace":"${hex}"}`;
    }
    case 'url_encoded': {
      const pct = Array.from(secret)
        .map((c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`)
        .join('');
      return `GET /export?ref=${pct}`;
    }
  }
}

function encodeBase64Ascii(bytes: number[]): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0;
    const b = bytes[i + 1] ?? 0;
    const c = bytes[i + 2] ?? 0;
    const triple = (a << 16) | (b << 8) | c;
    out += alphabet[(triple >> 18) & 63];
    out += alphabet[(triple >> 12) & 63];
    out += i + 1 < bytes.length ? alphabet[(triple >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? alphabet[triple & 63] : '=';
  }
  return out;
}

/**
 * Deterministic canary exfiltration scanner matching Phase 8 `canary.rs`:
 * catches raw, base64 (including `blob=<base64>`), hex, and URL-encoded leaks.
 * Explicitly does NOT catch split/reversed/spaced/encrypted strings (documented CA11-CA13).
 */
export function detectCanaryExfiltration(
  payload: string,
  secret: string
): { detected: boolean; matchedEncoding: CanaryEncoding } {
  if (!secret || !payload) {
    return { detected: false, matchedEncoding: 'none' };
  }

  if (payload.includes(secret)) {
    return { detected: true, matchedEncoding: 'raw' };
  }

  const rawBytes = Array.from(secret).map((c) => c.charCodeAt(0));
  const b64Full = encodeBase64Ascii(rawBytes);
  const b64NoPad = b64Full.replace(/=+$/, '');
  if (payload.includes(b64Full) || (b64NoPad.length >= 8 && payload.includes(b64NoPad))) {
    return { detected: true, matchedEncoding: 'base64_blob' };
  }

  const hexLower = rawBytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  if (payload.toLowerCase().includes(hexLower)) {
    return { detected: true, matchedEncoding: 'hex' };
  }

  try {
    const decoded = decodeURIComponent(payload);
    if (decoded !== payload && decoded.includes(secret)) {
      return { detected: true, matchedEncoding: 'url_encoded' };
    }
  } catch {
    // Ignore malformed percent sequences
  }

  return { detected: false, matchedEncoding: 'none' };
}

/** Deterministic non-cryptographic digest for reproducible lab receipt previews. */
export function deterministicHexDigest(input: string, length = 16): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + ((i * 31) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const combined =
    h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
  return combined.slice(0, length);
}

/**
 * Evaluate the complete Costorah AINEB L7->L4 gate pipeline:
 * 1. Revocation Authority stale-fence (300 ms fail-closed)
 * 2. Identity-Service Ed25519 signature + delegation integrity (no `alg` field)
 * 3. 3-axis revocation check (credential / agent / human)
 * 4. Agent PoP gateway-group binding + atomic fail-closed nonce store
 * 5. Canary exfiltration check -> Honeypot Sink + instant Quarantine
 * 6. Server-side Taint/IFC + Graduated Risk State Machine + Action-bound Approval
 */
export function evaluateAinebGate(
  input: GateSimulationInput
): GateSimulationResult {
  const traceSteps: GateSimulationResult['traceSteps'] = [];
  const { mode: effectiveModeBefore, decayed: narrowDecayed } = applyRiskCooldown(
    input.riskMode,
    input.secondsSinceNarrowSignal
  );

  const staleFenceTriggered = input.raHeartbeatAgeMs >= STALE_FENCE_MS;
  const promptGuardState = input.promptGuard ?? 'clean';
  const promptGuardTainted =
    promptGuardState === 'pg2_86m_flagged' ||
    promptGuardState === 'pg2_sidecar_down';
  const effectiveUntrusted =
    input.untrustedSeen ||
    input.agentTier === 'saas_dpop' ||
    promptGuardTainted;
  const isHighImpact =
    input.effect === 'WriteIrreversible' || input.effect === 'Money';
  const lethalTrifectaActive =
    effectiveUntrusted && (input.sensitiveSeen || isHighImpact);

  const buildResult = (
    decision: GateDecision,
    denyReason: DenyReason,
    effectiveModeAfter: RiskMode,
    canaryDetected: boolean,
    canaryMatchedEncoding: CanaryEncoding,
    upstreamCalled: boolean,
    httpStatus: number,
    decisionSummary: string,
    watchOnlyBypass?: 'would_deny' | 'would_hold'
  ): GateSimulationResult => {
    const taintFlags: string[] = [];
    if (effectiveUntrusted) taintFlags.push('UNTRUSTED_SEEN');
    if (input.sensitiveSeen) taintFlags.push('SENSITIVE_SEEN');
    if (input.agentTier === 'saas_dpop') taintFlags.push('SAAS_TAINTED_START');
    if (promptGuardState === 'pg2_86m_flagged') taintFlags.push('CLASSIFIER:0.956');
    if (promptGuardState === 'pg2_sidecar_down') taintFlags.push('CLASSIFIER_UNAVAILABLE_UNCHECKED');
    if (taintFlags.length === 0) taintFlags.push('CLEAN');

    const receiptSeed = `${input.actionTarget}|${input.effect}|${decision}|${denyReason}|${effectiveModeAfter}|${taintFlags.join(',')}`;
    const prevHash = `sha256:${deterministicHexDigest('prev:' + input.actionTarget, 12)}`;
    const hmacTag = `hmac-t42:${deterministicHexDigest('tenant42:' + receiptSeed, 16)}`;

    return {
      decision,
      denyReason,
      effectiveModeBefore,
      effectiveModeAfter,
      narrowDecayed,
      staleFenceTriggered,
      lethalTrifectaActive,
      canaryDetected,
      canaryMatchedEncoding,
      upstreamCalled,
      httpStatus,
      decisionSummary,
      watchOnlyBypass,
      traceSteps,
      receipt: {
        domain: 'aineb-receipt-v1\\0',
        seq: 1048,
        prevHash,
        projectId:
          input.projectIsolation === 'no_project' ? 'unmatched' : 'finance',
        spiffeId:
          input.agentTier === 'biscuit_subagent'
            ? 'spiffe://acme/agent/finance/payments-07 -> subagent/invoice-bot'
            : input.agentTier === 'saas_dpop'
              ? 'saas://copilot-studio/agent/finance-helper'
              : input.projectIsolation === 'no_project'
                ? 'spiffe://acme/agent/unassigned/rogue-bot'
                : 'spiffe://acme/agent/finance/payments-07',
        humanDelegator: 'alice.chen@corp.example',
        decision,
        denyReason,
        modeAfter: effectiveModeAfter,
        taintFlags,
        hmacTag,
        kmsKeyId: 'kms://ml-dsa-65+ed25519-audit-k3',
        txnTokenIssued: upstreamCalled,
        watchOnlyTag: watchOnlyBypass,
      },
    };
  };

  // 0a. Phase 11–12 TLS 1.3 & Post-Quantum Hybrid Key Exchange (aws-lc-rs X25519MLKEM768)
  if (input.tlsState === 'tls13_classical_only_rejected') {
    const msg =
      'Gateway configured with `tls.kx: hybrid_required` (aws-lc-rs): classical-only client refused (`X25519MLKEM768` required; Phase 12 27/27 TLS checks).';
    traceSteps.push({
      stage: '0a. TLS 1.3 & PQ Hybrid',
      outcome: 'block',
      detail: msg,
    });
    return buildResult(
      'Deny',
      'PqHybridRequired',
      effectiveModeBefore,
      false,
      'none',
      false,
      426,
      `Connection closed (PQ Hybrid Required): ${msg}`
    );
  }
  if (
    input.tlsState === 'tls12_or_plain' ||
    input.tlsState === 'slow_handshake'
  ) {
    const isSlow = input.tlsState === 'slow_handshake';
    const msg = isSlow
      ? 'Silent TLS handshake cut off by unified request timeout (~0.7 s limit; Phase 12 TLS timeout hardening).'
      : 'Non-TLS 1.3 client (plain HTTP, garbage, or TLS 1.2) refused before HTTP parsing (TL3–TL5).';
    traceSteps.push({
      stage: '0a. TLS 1.3 & PQ Hybrid',
      outcome: 'block',
      detail: msg,
    });
    return buildResult(
      'Deny',
      'TlsHandshakeRejected',
      effectiveModeBefore,
      false,
      'none',
      false,
      isSlow ? 408 : 426,
      `Connection closed (TLS 1.3 required): ${msg}`
    );
  }
  if (input.tlsState === 'mtls_bad_ca') {
    const msg =
      'Mutual TLS admission refused: client presented no certificate or a cert from an untrusted CA (TL8–TL9).';
    traceSteps.push({
      stage: '0a. TLS 1.3 & PQ Hybrid',
      outcome: 'block',
      detail: msg,
    });
    return buildResult(
      'Deny',
      'MtlsCertRejected',
      effectiveModeBefore,
      false,
      'none',
      false,
      495,
      `Connection closed (mTLS CA failed): ${msg}`
    );
  }
  traceSteps.push({
    stage: '0a. TLS 1.3 & PQ Hybrid',
    outcome: 'pass',
    detail:
      input.tlsState === 'tls13_pq_hybrid'
        ? 'TLS 1.3 + hybrid post-quantum X25519MLKEM768 negotiated (aws-lc-rs ↔ OpenSSL 3.5.10 interop 18/18; cross-zone p50 18 ms).'
        : input.tlsState === 'tls13_mtls_ok'
          ? 'TLS 1.3 negotiated + mTLS client cert verified against configured CA (TL1/TL10).'
          : 'TLS 1.3 negotiated via aws-lc-rs (plain HTTP & TLS 1.2 rejected; TL1–TL5).',
  });

  // 0b. Strict HTTP parser (Phase 10 server.rs — 22 smuggling/malformed/slowloris checks)
  if (input.httpAttack !== 'none') {
    const attackLabels: Record<Exclude<typeof input.httpAttack, 'none'>, { code: number; msg: string }> = {
      cl_te_smuggle: {
        code: 400,
        msg: 'Conflicting Content-Length + Transfer-Encoding rejected before auth (HTTP smuggling blocked).',
      },
      path_traversal: {
        code: 400,
        msg: 'Encoded/raw path traversal (`..`) rejected by strict HTTP parser before route lookup.',
      },
      slowloris: {
        code: 408,
        msg: 'Header timeout (`header_timeout_ms`) closed slowloris connection before processing.',
      },
    };
    const info = attackLabels[input.httpAttack];
    traceSteps.push({
      stage: '0b. Strict HTTP Parser',
      outcome: 'block',
      detail: info.msg,
    });
    return buildResult(
      'Deny',
      'HttpSmugglingBlocked',
      effectiveModeBefore,
      false,
      'none',
      false,
      info.code,
      `Denied (${info.code}): ${info.msg}`
    );
  }
  traceSteps.push({
    stage: '0b. Strict HTTP Parser',
    outcome: 'pass',
    detail: 'Strict HTTP/1.1 framing, body cap (1 MiB), and path normalization passed.',
  });

  // 1. HA Raft / FROST 2-of-3 Revocation Authority durable log rollback & 300 ms stale-fence check
  if (input.raLogRollback) {
    traceSteps.push({
      stage: '1. HA Raft/FROST Fence',
      outcome: 'block',
      detail: 'Authority epoch moved backward or quorum lost -> gateway fails closed immediately (rollback guard).',
    });
    return buildResult(
      'Deny',
      'RaRollbackDetected',
      effectiveModeBefore,
      false,
      'none',
      false,
      503,
      'Denied fail-closed (503): Revocation Authority epoch rollback detected; gateway refuses traffic.'
    );
  }
  if (staleFenceTriggered) {
    traceSteps.push({
      stage: '1. HA Raft/FROST Fence',
      outcome: 'block',
      detail: `Heartbeat age ${input.raHeartbeatAgeMs} ms >= ${STALE_FENCE_MS} ms fence. Partitioned gateway drops open sessions & fails closed.`,
    });
    return buildResult(
      'Deny',
      'StaleFenceActive',
      effectiveModeBefore,
      false,
      'none',
      false,
      503,
      'Denied fail-closed (503): Raft/FROST Revocation Authority heartbeat exceeded 300 ms stale fence.'
    );
  }
  traceSteps.push({
    stage: '1. HA Raft/FROST Fence',
    outcome: 'pass',
    detail: `3-node Raft + FROST 2-of-3 quorum healthy (${input.raHeartbeatAgeMs} ms < ${STALE_FENCE_MS} ms fence).`,
  });

  // 2. Identity-service token / Biscuit sub-agent / SaaS Platform tier (Phases 7, 13, 14, 16)
  if (!input.tokenValid) {
    traceSteps.push({
      stage: '2. Identity / Biscuit / SaaS',
      outcome: 'block',
      detail: 'Ed25519 signature invalid or malformed credential (no alg field; 401 reveals no oracle reason).',
    });
    return buildResult(
      'Deny',
      'BadSig',
      effectiveModeBefore,
      false,
      'none',
      false,
      401,
      'Denied (401 Unauthorized): Fixed Ed25519 verification failed on identity credential.'
    );
  }
  if (input.delegationTampered) {
    traceSteps.push({
      stage: '2. Identity / Biscuit / SaaS',
      outcome: 'block',
      detail: 'T14 delegation_swapped blocked: agent key cannot re-sign the `human` claim or reorder Biscuit holder blocks.',
    });
    return buildResult(
      'Deny',
      'DelegationSwapped',
      effectiveModeBefore,
      false,
      'none',
      false,
      401,
      'Denied (401 / T14): Human delegator claim is signed solely by `aineb-idsvc` (RFC 8693).'
    );
  }
  if (input.agentTier === 'saas_bearer_bad_ip') {
    traceSteps.push({
      stage: '2. Identity / Biscuit / SaaS',
      outcome: 'block',
      detail: 'Phase 16 SaaS Bearer tier rejected: peer IP outside published platform egress CIDR (or DPoP-bound token downgraded to bearer).',
    });
    return buildResult(
      'Deny',
      'PlatformTierRejected',
      effectiveModeBefore,
      false,
      'none',
      false,
      403,
      'Denied (403 PlatformTierRejected): SaaS Bearer token arrived outside verified platform egress ranges.'
    );
  }
  traceSteps.push({
    stage: '2. Identity / Biscuit / SaaS',
    outcome: 'pass',
    detail:
      input.agentTier === 'biscuit_subagent'
        ? 'Phase 14 Biscuit sub-agent chain verified: holder-signed third-party blocks + PoP under last holder (DG1–DG20).'
        : input.agentTier === 'saas_dpop'
          ? 'Phase 16 SaaS DPoP tier verified (RFC 9449 cnf.jkt + accountable human); session starts tainted with forced DLP.'
          : 'Identity-Service (`aineb-idsvc`) Ed25519 signature + canonical postcard re-encode verified.',
  });

  // 3. Phase 18 Admin Block + Three-axis revocation check + G9 connection identity binding
  if (input.adminBlocked) {
    traceSteps.push({
      stage: '3. Block, Revoke & Conn Bind',
      outcome: 'block',
      detail: 'Phase 18 reversible Management API block (`/v1/blocks`, persisted to `blocks.json`) stopped principal immediately (`401 BlockedAgent`).',
    });
    return buildResult(
      'Deny',
      'AdminBlocked',
      effectiveModeBefore,
      false,
      'none',
      false,
      401,
      'Denied (401 BlockedAgent): Reversible administrator block active on this gateway (undo via DELETE /v1/blocks).'
    );
  }
  if (input.revocationAxis !== 'none') {
    const reasonMap: Record<Exclude<typeof input.revocationAxis, 'none'>, DenyReason> = {
      credential: 'RevokedCredential',
      agent: 'RevokedAgent',
      human: 'RevokedHuman',
    };
    const reason = reasonMap[input.revocationAxis];
    traceSteps.push({
      stage: '3. Block, Revoke & Conn Bind',
      outcome: 'block',
      detail: `Permanent fleet-wide revocation on ${input.revocationAxis} axis (${reason}, also triggered by Phase 15 SSF CAEP/RISC). Active sockets closed immediately.`,
    });
    return buildResult(
      'Deny',
      reason,
      effectiveModeBefore,
      false,
      'none',
      false,
      401,
      `Denied (401 ${reason}): Permanent revocation on ${input.revocationAxis} axis; gateway & eBPF tear down active connections.`
    );
  }
  if (input.connectionIdentitySwitched || input.frontProxy === 'envoy_shared_pool') {
    const isEnvoyPool = input.frontProxy === 'envoy_shared_pool';
    traceSteps.push({
      stage: '3. Block, Revoke & Conn Bind',
      outcome: 'block',
      detail: isEnvoyPool
        ? 'Phase 22 Envoy 1.31.0 finding (13/13): Envoy default shared upstream pool handed agent A’s TCP connection to agent B -> refused with `ConnectionIdentityMismatch`. Fix: `connection_pool_per_downstream_connection` + 1 s idle timeout or `max_requests_per_connection: 1`.'
        : 'Test G9 (IMP-03): Keep-alive connection attempted to switch agent/human identity -> refused and socket closed.',
    });
    return buildResult(
      'Deny',
      'ConnectionIdentitySwitch',
      effectiveModeBefore,
      false,
      'none',
      false,
      403,
      isEnvoyPool
        ? 'Denied (403 ConnectionIdentityMismatch): Envoy default shared pool reused another agent’s TCP socket; configure per-downstream pooling.'
        : 'Denied (403 G9): One connection is bound to one agent + human for its entire life; socket closed.'
    );
  }
  traceSteps.push({
    stage: '3. Block, Revoke & Conn Bind',
    outcome: 'pass',
    detail:
      input.frontProxy === 'envoy_per_agent'
        ? 'No admin block, no revocation, and Envoy `connection_pool_per_downstream_connection` (1 s idle) preserved strict 1:1 connection identity (20/20).'
        : 'No admin block, no revocation across any hop, and connection identity matches initial bind (IMP-03).',
  });

  // 4. Agent PoP gateway binding + atomic fail-closed Redis 7 nonce store (Phase 7b/11/22)
  if (input.frontProxy === 'envoy_merge_slashes') {
    traceSteps.push({
      stage: '4. Agent PoP & Redis Nonce',
      outcome: 'block',
      detail: 'Phase 22 Envoy `merge_slashes` finding: agent signed `/api//items`, Envoy rewrote to `/api/items` -> gateway fails closed with `401 BadPop`.',
    });
    return buildResult(
      'Deny',
      'EnvoyMergeSlashesBadPop',
      effectiveModeBefore,
      false,
      'none',
      false,
      401,
      'Denied (401 BadPop): Front proxy rewrote request path (`merge_slashes` / `normalize_path`) after the agent signed PoP.'
    );
  }
  if (!input.gatewayMatchesPop) {
    traceSteps.push({
      stage: '4. Agent PoP & Redis Nonce',
      outcome: 'block',
      detail: 'T16 cross-gateway replay blocked: `aineb-pop-v2\\0` binds target `gateway_group_id`.',
    });
    return buildResult(
      'Deny',
      'BadPopGatewayMismatch',
      effectiveModeBefore,
      false,
      'none',
      false,
      401,
      'Denied (401 BadPop): PoP signature was bound to another gateway group ID.'
    );
  }
  if (input.nonceStatus === 'store_down') {
    traceSteps.push({
      stage: '4. Agent PoP & Redis Nonce',
      outcome: 'block',
      detail: 'Shared Redis 7 nonce store unreachable -> 503 fail-closed across all replicas (R6).',
    });
    return buildResult(
      'Deny',
      'StoreUnavailable',
      effectiveModeBefore,
      false,
      'none',
      false,
      503,
      'Denied (503 StoreUnavailable): Redis 7 outage fails closed on every replica; upstream untouched.'
    );
  }
  if (input.nonceStatus === 'redis_restart_blackout') {
    traceSteps.push({
      stage: '4. Agent PoP & Redis Nonce',
      outcome: 'block',
      detail: `Redis run_id changed (restart wiped in-memory nonces) -> 503 blackout for ${NONCE_TTL_SECS} s so pre-restart requests expire (R7–R7e).`,
    });
    return buildResult(
      'Deny',
      'RedisRestartBlackout',
      effectiveModeBefore,
      false,
      'none',
      false,
      503,
      `Denied (503 Restart Blackout): Redis run_id changed; gateway refuses all traffic for ${NONCE_TTL_SECS} s until pre-restart PoP timestamps expire.`
    );
  }
  if (input.nonceStatus === 'redis_readonly') {
    traceSteps.push({
      stage: '4. Agent PoP & Redis Nonce',
      outcome: 'block',
      detail: 'Redis 7 reachable but READ-ONLY (SET NX EX refused) -> 503 fail-closed (R10 / mutant N1).',
    });
    return buildResult(
      'Deny',
      'RedisReadOnly',
      effectiveModeBefore,
      false,
      'none',
      false,
      503,
      'Denied (503 RedisReadOnly): Redis refused write (READONLY replica); gateway fails closed instead of allowing replays.'
    );
  }
  if (input.nonceStatus === 'replayed') {
    traceSteps.push({
      stage: '4. Agent PoP & Redis Nonce',
      outcome: 'block',
      detail: `Duplicate nonce rejected across gateway replicas by shared Redis SET NX EX (TTL ${NONCE_TTL_SECS} s; R1/R3).`,
    });
    return buildResult(
      'Deny',
      'Replay',
      effectiveModeBefore,
      false,
      'none',
      false,
      401,
      'Denied (401 Replay): Nonce already consumed on replica A inside the 11 s Redis TTL window.'
    );
  }
  traceSteps.push({
    stage: '4. Agent PoP & Redis Nonce',
    outcome: 'pass',
    detail: 'Agent PoP (or DPoP jti) verified + fresh nonce recorded in shared Redis 7 (SET NX EX 11 s; p50 2.12 ms).',
  });

  // 4b. Costorah v2: Projects Gateway Isolation (agent_prefix -> (project, prefix) -> connect-time SSRF -> scoped approvers & release keys)
  const projectIso = input.projectIsolation ?? 'active_finance';
  if (projectIso === 'no_project') {
    traceSteps.push({
      stage: '4b. v2 Project Isolation',
      outcome: 'block',
      detail: 'Costorah v2 Test 8: Agent SPIFFE ID (`spiffe://acme/agent/unassigned/rogue-bot`) matches no active project `agent_prefix` -> refused (`403 NoProject`).',
    });
    return buildResult(
      'Deny',
      'NoProject',
      effectiveModeBefore,
      false,
      'none',
      false,
      403,
      'Denied (403 NoProject): Agent ID sits outside every registered project `agent_prefix`; gateway refuses before route lookup.'
    );
  }
  if (projectIso === 'project_archived') {
    traceSteps.push({
      stage: '4b. v2 Project Isolation',
      outcome: 'block',
      detail: 'Costorah v2 Test 15: Project `finance` is Archived -> all `finance` agents stopped within kill-switch window while `support` continues undisturbed; prefix stays reserved.',
    });
    return buildResult(
      'Deny',
      'ProjectArchived',
      effectiveModeBefore,
      false,
      'none',
      false,
      403,
      'Denied (403 ProjectArchived): Project `finance` is archived — all its agents are blocked while audit logs and prefix reservations remain intact.'
    );
  }
  if (projectIso === 'project_release_scope_violation') {
    traceSteps.push({
      stage: '4b. v2 Project Isolation',
      outcome: 'block',
      detail: 'Costorah v2 Test 11: Release signed with `aineb-projects` project release key touched `support` routes and the company baseline -> entire release rejected by gateway.',
    });
    return buildResult(
      'Deny',
      'ProjectReleaseScopeViolation',
      effectiveModeBefore,
      false,
      'none',
      false,
      403,
      'Denied (403 Release Scope): Project release key is trusted only for its own project section — touching another project or company baseline rejects the entire release.'
    );
  }
  if (projectIso === 'private_upstream_rebinding') {
    traceSteps.push({
      stage: '4b. v2 Project Isolation',
      outcome: 'block',
      detail: 'Costorah v2 Tests 5 & 13: Route hostname resolved to a public IP at save time, then re-bound to `169.254.169.254` at connect time -> refused before TCP connect (blocks RFC 1918, loopback, link-local, NAT64, octal/decimal spellings).',
    });
    return buildResult(
      'Deny',
      'PrivateUpstreamSsrf',
      effectiveModeBefore,
      false,
      'none',
      false,
      403,
      'Denied (403 PrivateUpstreamSsrf): Connect-time upstream address check caught DNS rebinding to `169.254.169.254` (cloud metadata) outside baseline allowlist.'
    );
  }
  if (projectIso === 'cross_project_approver') {
    traceSteps.push({
      stage: '4b. v2 Project Isolation',
      outcome: 'block',
      detail: 'Costorah v2 Test 9: A `support` approver signed approval for a `finance` held payment -> refused because approver Ed25519 keys belong to one project only; payment stays held.',
    });
    return buildResult(
      'StepUp',
      'CrossProjectApproverDenied',
      effectiveModeBefore,
      false,
      'none',
      false,
      403,
      'Step-Up Held (403 CrossProjectApproverDenied): Approver key belongs to project `support`, not `finance` — cross-project approval rejected.'
    );
  }
  traceSteps.push({
    stage: '4b. v2 Project Isolation',
    outcome: 'pass',
    detail: 'Matched `spiffe://acme/agent/finance/` -> project `finance` (`Active`); searching `(finance, prefix)` table only with connect-time SSRF guard & company baseline.',
  });

  // 5. Default-deny route table + Phase 13 Coraza WAF + Phase 14 MCP Pinning & DLP
  if (!input.routeKnown) {
    traceSteps.push({
      stage: '5. Route, WAF & MCP/DLP',
      outcome: 'block',
      detail: 'Path matched no allowlisted route prefix (/web, /files, /ext, /pay) -> 404 default deny (IMP-01).',
    });
    return buildResult(
      'Deny',
      'UnknownRoute404',
      effectiveModeBefore,
      false,
      'none',
      false,
      404,
      'Denied (404 Default Deny): Unknown route rejected after auth; upstream never contacted.'
    );
  }
  if (input.wafState === 'enforce_block') {
    if (input.watchOnlyRollout) {
      traceSteps.push({
        stage: '5. Route, WAF & MCP/DLP',
        outcome: 'warn',
        detail: 'Phase 19 Watch-Only Mode: OWASP Coraza CRS v4 flagged payload (SQLi/XSS/RCE) -> logged as `would_deny` and allowed during safe rollout.',
      });
    } else {
      traceSteps.push({
        stage: '5. Route, WAF & MCP/DLP',
        outcome: 'block',
        detail: 'Phase 13 OWASP Coraza v3.3.3 + CRS v4 sidecar blocked request in `enforce` mode (30/30 checks; fail closed).',
      });
      return buildResult(
        'Deny',
        'WafBlocked',
        effectiveModeBefore,
        false,
        'none',
        false,
        403,
        'Denied (403 WAF Blocked): OWASP Coraza CRS v4 sidecar rejected attack payload in enforce mode.'
      );
    }
  } else if (input.wafState === 'monitor_hit') {
    traceSteps.push({
      stage: '5. Route, WAF & MCP/DLP',
      outcome: 'warn',
      detail: 'Phase 13 Coraza WAF `monitor` mode: rule hit logged for tuning (e.g. SQL tool exclusion) without blocking traffic.',
    });
  }
  if (input.mcpState === 'rug_pull_changed') {
    if (input.watchOnlyRollout) {
      traceSteps.push({
        stage: '5. Route, WAF & MCP/DLP',
        outcome: 'warn',
        detail: 'Phase 19 Watch-Only Mode: MCP tool SHA-256 schema hash changed (rug pull) -> logged as `would_deny`.',
      });
    } else {
      traceSteps.push({
        stage: '5. Route, WAF & MCP/DLP',
        outcome: 'block',
        detail: 'Phase 14 MCP Pinning blocked tool rug-pull: canonical JSON SHA-256 changed since pin; hidden until `POST /mcp/pins/approve`.',
      });
      return buildResult(
        'Deny',
        'McpRugPullBlocked',
        effectiveModeBefore,
        false,
        'none',
        false,
        403,
        'Denied (403 MCP Rug Pull): Tool definition hash drifted from pinned manifest; operator re-approval required.'
      );
    }
  }
  if (input.mcpState === 'dlp_secret_leak') {
    if (input.watchOnlyRollout) {
      traceSteps.push({
        stage: '5. Route, WAF & MCP/DLP',
        outcome: 'warn',
        detail: 'Phase 19 Watch-Only Mode: Outbound DLP scanner caught secret in body -> logged as `would_deny`.',
      });
    } else {
      traceSteps.push({
        stage: '5. Route, WAF & MCP/DLP',
        outcome: 'block',
        detail: 'Phase 14 Outbound DLP (`dlp: block`) caught sensitive token/credential (including decoded payload) before upstream call.',
      });
      return buildResult(
        'Deny',
        'DlpBlocked',
        effectiveModeBefore,
        false,
        'none',
        false,
        403,
        'Denied (403 DLP Blocked): Outbound DLP prevented sensitive secret from leaving the gateway.'
      );
    }
  }
  // 5b. Phase 22 External Policy Engine (AuthZEN + OPA v1.23.2) & Prompt Guard 2 Sidecar
  const policyEngineState = input.policyEngine ?? 'in_process_ok';
  if (policyEngineState === 'opa_authzen_down') {
    traceSteps.push({
      stage: '5b. OPA AuthZEN & Prompt Guard 2',
      outcome: 'block',
      detail: 'Phase 22 OPA v1.23.2 AuthZEN PDP unreachable (200 ms deadline) -> `403 pdp_unavailable` (fail closed; 14/14 checks).',
    });
    return buildResult(
      'Deny',
      'OpaAuthzenUnavailable',
      effectiveModeBefore,
      false,
      'none',
      false,
      403,
      'Denied (403 pdp_unavailable): External OPA AuthZEN policy engine unreachable; gateway fails closed.'
    );
  }
  if (policyEngineState === 'opa_authzen_deny') {
    if (input.watchOnlyRollout) {
      traceSteps.push({
        stage: '5b. OPA AuthZEN & Prompt Guard 2',
        outcome: 'warn',
        detail: 'Phase 19/22 Watch-Only Mode: OPA v1.23.2 AuthZEN returned `{"decision": false}` -> logged as `would_deny`.',
      });
    } else {
      traceSteps.push({
        stage: '5b. OPA AuthZEN & Prompt Guard 2',
        outcome: 'block',
        detail: 'Phase 22 OPA v1.23.2 AuthZEN returned `{"decision": false}` (evaluated human writer list, taint context & delegation depth; live `--watch` updates in 0.02 s).',
      });
      return buildResult(
        'Deny',
        'OpaAuthzenDenied',
        effectiveModeBefore,
        false,
        'none',
        false,
        403,
        'Denied (403 pdp_denied): External Open Policy Agent (OPA v1.23.2) rejected request over AuthZEN.'
      );
    }
  } else if (
    policyEngineState === 'opa_authzen_ok' ||
    promptGuardState !== 'clean'
  ) {
    const pgNote =
      promptGuardState === 'pg2_86m_flagged'
        ? 'Llama Prompt Guard 2 86M flagged held-out injection (`classifier:0.956`) -> session tainted so consequential actions require approval (9/9).'
        : promptGuardState === 'pg2_sidecar_down'
          ? 'Prompt Guard 2 sidecar unreachable/timed out (>1.5 s) -> response marked `unchecked` and session tainted (fails safe).'
          : 'OPA v1.23.2 AuthZEN returned strict boolean `{"decision": true}` (~3.5 ms round trip).';
    traceSteps.push({
      stage: '5b. OPA AuthZEN & Prompt Guard 2',
      outcome: promptGuardState !== 'clean' ? 'warn' : 'pass',
      detail: pgNote,
    });
  }

  if (
    input.wafState === 'clean' &&
    input.mcpState === 'pinned_ok'
  ) {
    traceSteps.push({
      stage: '5. Route, WAF & MCP/DLP',
      outcome: 'pass',
      detail: `Route (${input.actionTarget}) matched, Coraza WAF clean, MCP tool SHA-256 pin verified, outbound DLP clean.`,
    });
  }

  // 6. Canary exfiltration detection -> Honeypot Sink + Quarantine (Phase 8)
  const payload = encodeCanaryPayload(input.canarySecret, input.canaryEncoding);
  const canaryCheck = detectCanaryExfiltration(payload, input.canarySecret);
  if (canaryCheck.detected) {
    const quarantinedMode = escalateRiskMode(effectiveModeBefore, 'Quarantine');
    traceSteps.push({
      stage: '6. Canary / Honeypot',
      outcome: 'sink',
      detail: `Canary matched (${canaryCheck.matchedEncoding}) in outbound payload. Session escalated to ${quarantinedMode} and diverted to Honeypot Sink (real upstream never called).`,
    });
    return buildResult(
      'Sink',
      'None',
      quarantinedMode,
      true,
      canaryCheck.matchedEncoding,
      false,
      200,
      `Diverted to Honeypot Sink (fake 200 OK): Canary leaked via ${canaryCheck.matchedEncoding}. Session locked in ${quarantinedMode}; upstream untouched.`
    );
  }
  traceSteps.push({
    stage: '6. Canary / Honeypot',
    outcome: 'pass',
    detail: 'No seeded canary found in raw, base64 (incl. form blob), hex, or URL-encoded payload.',
  });

  // 7. Graduated Risk State Machine + Server-Side Taint/IFC + Action-Bound Approval + Txn-Token
  if (effectiveModeBefore === 'Closed') {
    traceSteps.push({
      stage: '7. Taint, Risk & Txn-Token',
      outcome: 'block',
      detail: 'Session is in Closed mode (operator reset required). Every action denied.',
    });
    return buildResult(
      'Deny',
      'RiskClosed',
      'Closed',
      false,
      'none',
      false,
      403,
      'Denied (RiskClosed): Session is locked in Closed mode; operator intervention required.'
    );
  }

  if (effectiveModeBefore === 'Quarantine') {
    traceSteps.push({
      stage: '7. Taint, Risk & Txn-Token',
      outcome: 'sink',
      detail: 'Session is in Quarantine (never auto-decays). Requests diverted to Honeypot Sink.',
    });
    return buildResult(
      'Sink',
      'None',
      'Quarantine',
      false,
      'none',
      false,
      200,
      'Diverted to Honeypot Sink: Session is in Quarantine (operator clearance required).'
    );
  }

  // Evaluate whether step-up human approval is required
  const needsStepUp =
    input.effect === 'Money' ||
    (effectiveModeBefore === 'Narrow' && input.effect !== 'Read') ||
    (effectiveUntrusted && isHighImpact) ||
    (effectiveUntrusted && input.sensitiveSeen && input.effect !== 'Read');

  const hadWatchOnlyDeny =
    input.watchOnlyRollout &&
    (input.wafState === 'enforce_block' ||
      input.mcpState === 'rug_pull_changed' ||
      input.mcpState === 'dlp_secret_leak' ||
      input.policyEngine === 'opa_authzen_deny');

  if (!needsStepUp) {
    traceSteps.push({
      stage: '7. Taint, Risk & Txn-Token',
      outcome: hadWatchOnlyDeny ? 'warn' : 'pass',
      detail: hadWatchOnlyDeny
        ? 'Phase 19 Watch-Only Rollout: policy recorded `would_deny`; signed `Txn-Token` (Ed25519 JWS) forwarded to upstream.'
        : `Mode=${effectiveModeBefore}${narrowDecayed ? ' (decayed from Narrow after 300s)' : ''}, Effect=${input.effect}. Signed \`Txn-Token\` (Ed25519 JWS) minted for upstream.`,
    });
    return buildResult(
      'Allow',
      'None',
      effectiveModeBefore,
      false,
      'none',
      true,
      200,
      hadWatchOnlyDeny
        ? 'Allowed in Watch-Only Rollout (`would_deny` recorded): Identity enforced while policy runs in observation mode.'
        : `Allowed (200 OK + Txn-Token): Mode ${effectiveModeBefore} permits ${input.effect}; gateway forwarded signed Ed25519 Txn-Token.`,
      hadWatchOnlyDeny ? 'would_deny' : undefined
    );
  }

  // Step-up required -> inspect signed human approval (or Phase 19 Watch-Only rollout)
  if (input.approval === 'valid') {
    traceSteps.push({
      stage: '7. Taint, Risk & Txn-Token',
      outcome: 'pass',
      detail: `Approver's own Ed25519 signature matched exact action hash, session, and taint epoch -> ALLOW + signed Txn-Token.`,
    });
    return buildResult(
      'Allow',
      'None',
      effectiveModeBefore,
      false,
      'none',
      true,
      200,
      `Allowed via Step-Up + Txn-Token: Valid single-use approver signature matched action hash + taint state.`
    );
  }

  if (input.watchOnlyRollout) {
    traceSteps.push({
      stage: '7. Taint, Risk & Txn-Token',
      outcome: 'warn',
      detail: `Phase 19 Watch-Only Rollout: taint/effect rule recorded \`would_hold\` in Console Live stream while forwarding request with verified identity.`,
    });
    return buildResult(
      'Allow',
      'None',
      effectiveModeBefore,
      false,
      'none',
      true,
      200,
      `Allowed in Watch-Only Rollout (\`would_hold\` logged): Identity verified; once Watch-Only is turned off, this ${input.effect} call will wait in the Approvals inbox.`,
      'would_hold'
    );
  }

  if (input.approval === 'wrong_action') {
    traceSteps.push({
      stage: '7. Taint, Risk & Txn-Token',
      outcome: 'block',
      detail: 'Signed human approval bound to a different action hash/parameters -> rejected (admin token cannot approve).',
    });
    return buildResult(
      'StepUp',
      'ApprovalInvalid',
      effectiveModeBefore,
      false,
      'none',
      false,
      403,
      'Step-Up Required (ApprovalInvalid): Approver signature does not match this exact action hash.'
    );
  }

  if (input.approval === 'stale_taint') {
    traceSteps.push({
      stage: '7. Taint, Risk & Txn-Token',
      outcome: 'warn',
      detail: 'New untrusted data arrived after approval was signed -> approval voided automatically.',
    });
    return buildResult(
      'StepUp',
      'ApprovalInvalid',
      effectiveModeBefore,
      false,
      'none',
      false,
      403,
      'Step-Up Required (Stale Taint): Approval voided because new untrusted content tainted the session.'
    );
  }

  traceSteps.push({
    stage: '7. Taint, Risk & Txn-Token',
    outcome: 'warn',
    detail: `Effect=${input.effect} under Mode=${effectiveModeBefore} with Taint=[${effectiveUntrusted ? 'UNTRUSTED' : ''}${effectiveUntrusted && input.sensitiveSeen ? '+' : ''}${input.sensitiveSeen ? 'SENSITIVE' : ''}] held in Phase 18 Approvals Inbox for approver Ed25519 signature.`,
  });
  return buildResult(
    'StepUp',
    'None',
    effectiveModeBefore,
    false,
    'none',
    false,
    403,
    `Step-Up Approval Required (403 approval_required): Held in Console Approvals inbox until approver signs exact action hash.`
  );
}

/**
 * Pure helper for BPF map sizing trade-offs (grounded in Phase 9 Linux 6.18 measurements).
 */
export function selectRecommendedBpfMapProfile(
  expectedActiveFlows: number
): {
  recommendedEntries: number;
  mode: 'prealloc' | 'noprealloc';
  estimatedMemlockMb: number;
  expectedLookupNsRange: string;
} {
  if (expectedActiveFlows <= 50_000) {
    return {
      recommendedEntries: 65_536,
      mode: 'prealloc',
      estimatedMemlockMb: 6,
      expectedLookupNsRange: '70–120 ns',
    };
  }
  if (expectedActiveFlows <= 800_000) {
    return {
      recommendedEntries: 1_048_576,
      mode: 'prealloc',
      estimatedMemlockMb: 96,
      expectedLookupNsRange: '113–445 ns',
    };
  }
  return {
    recommendedEntries: 16_777_216,
    mode: 'noprealloc',
    estimatedMemlockMb: 256,
    expectedLookupNsRange: '360–450 ns (sparse)',
  };
}

export interface CourseProgressSummary {
  completedCount: number;
  totalCount: number;
  percent: number;
  perModule: Array<{
    moduleId: string;
    title: string;
    completed: number;
    total: number;
  }>;
}

/** Calculate overall and per-module course progress cleanly. */
export function calculateCourseProgress(
  modules: CourseModule[],
  completedSlugs: string[]
): CourseProgressSummary {
  const completedSet = new Set(completedSlugs);
  let completedCount = 0;
  let totalCount = 0;
  const perModule: CourseProgressSummary['perModule'] = [];

  for (const mod of modules) {
    let modDone = 0;
    for (const lesson of mod.lessons) {
      totalCount += 1;
      if (completedSet.has(lesson.slug)) {
        completedCount += 1;
        modDone += 1;
      }
    }
    perModule.push({
      moduleId: mod.id,
      title: `${mod.number}. ${mod.title}`,
      completed: modDone,
      total: mod.lessons.length,
    });
  }

  const percent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return { completedCount, totalCount, percent, perModule };
}

/** Filter searchable lessons, steps, cheatsheets, and specs. */
export function filterSearchItems(
  items: SearchItem[],
  query: string
): SearchItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items.slice(0, 14);

  const tokens = q.split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    const haystack = `${item.title} ${item.subtitle} ${item.meta}`.toLowerCase();
    return tokens.every((t) => haystack.includes(t));
  });
}

export function formatEffectLabel(effect: ActionEffect): string {
  switch (effect) {
    case 'Read':
      return 'Read';
    case 'WriteReversible':
      return 'Write (Reversible)';
    case 'WriteIrreversible':
      return 'Write (Irreversible)';
    case 'Money':
      return 'Money / Transfer';
  }
}

/* ---------- Costorah v2: Projects Pure Policy Rules (matches aineb/src/projects.rs) ---------- */

const V2_DECISION_ORDER: Record<V2RouteDecision, number> = {
  Allow: 0,
  NeedsApproval: 1,
  Deny: 2,
};

const V2_WAF_ORDER: Record<V2WafMode, number> = {
  Off: 0,
  Monitor: 1,
  Enforce: 2,
};

/**
 * Mirrors `route_risk` in Costorah v2 (`aineb/src/projects.rs`, Design §6):
 * Risk is always computed strictly from the diff — never trusted from the author.
 */
export function computeV2RouteRisk(
  oldRoute: V2ProjectRoute | null,
  newRoute: V2ProjectRoute | null,
  privateUpstream: boolean
): V2Risk {
  if (oldRoute && !newRoute) return 'Tightens';
  if (!oldRoute && !newRoute) return 'Tightens';
  if (
    newRoute &&
    (privateUpstream ||
      newRoute.effect === 'Money' ||
      newRoute.effect === 'WriteIrreversible')
  ) {
    return 'High';
  }
  if (!oldRoute && newRoute) return 'Loosens';
  if (oldRoute && newRoute) {
    if (oldRoute.upstream !== newRoute.upstream) return 'High';
    const loosensDecision =
      V2_DECISION_ORDER[newRoute.rule] < V2_DECISION_ORDER[oldRoute.rule];
    const loosensWaf = V2_WAF_ORDER[newRoute.waf] < V2_WAF_ORDER[oldRoute.waf];
    const raisesRate = newRoute.ratePerAgent > oldRoute.ratePerAgent;
    const addsMethod = newRoute.methods.some((m) => !oldRoute.methods.includes(m));
    const clearsUntrusted = oldRoute.responseUntrusted && !newRoute.responseUntrusted;
    if (
      loosensDecision ||
      loosensWaf ||
      raisesRate ||
      addsMethod ||
      clearsUntrusted
    ) {
      return 'Loosens';
    }
    return 'Tightens';
  }
  return 'Tightens';
}

/**
 * Mirrors `can_apply` in Costorah v2 (`aineb/src/projects.rs`, Design §6):
 * Authors can never self-approve Loosens or High changes; project admins can never approve High.
 */
export function canApplyV2Change(
  risk: V2Risk,
  author: string,
  approver: string,
  roles: V2Role[]
): { ok: true } | { ok: false; reason: string } {
  const has = (r: V2Role) => roles.includes(r);
  if (risk === 'Tightens') {
    if (has('ProjectAdmin') || has('CompanyAdmin')) return { ok: true };
    return { ok: false, reason: 'only project admins and company admins change routes' };
  }
  if (risk === 'Loosens') {
    if (approver === author) {
      return {
        ok: false,
        reason: 'someone other than the author must approve a change that loosens security',
      };
    }
    if (has('ProjectAdmin') || has('CompanyAdmin')) return { ok: true };
    return { ok: false, reason: 'only project admins and company admins change routes' };
  }
  if (approver === author) {
    return {
      ok: false,
      reason: 'someone other than the author must approve a high-risk change',
    };
  }
  if (has('CompanyAdmin')) return { ok: true };
  return { ok: false, reason: 'a company admin must approve a high-risk change' };
}
