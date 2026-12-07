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
  const isHighImpact =
    input.effect === 'WriteIrreversible' || input.effect === 'Money';
  const lethalTrifectaActive =
    input.untrustedSeen && (input.sensitiveSeen || isHighImpact);

  const buildResult = (
    decision: GateDecision,
    denyReason: DenyReason,
    effectiveModeAfter: RiskMode,
    canaryDetected: boolean,
    canaryMatchedEncoding: CanaryEncoding,
    upstreamCalled: boolean,
    httpStatus: number,
    decisionSummary: string
  ): GateSimulationResult => {
    const taintFlags: string[] = [];
    if (input.untrustedSeen) taintFlags.push('UNTRUSTED_SEEN');
    if (input.sensitiveSeen) taintFlags.push('SENSITIVE_SEEN');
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
      traceSteps,
      receipt: {
        domain: 'aineb-receipt-v1\\0',
        seq: 1048,
        prevHash,
        spiffeId: 'spiffe://prod.costorah/agent/payments-07',
        humanDelegator: 'alice.chen@corp.example',
        decision,
        denyReason,
        modeAfter: effectiveModeAfter,
        taintFlags,
        hmacTag,
        kmsKeyId: 'kms://hsm-ed25519-audit-k3',
      },
    };
  };

  // 0a. Phase 11 TLS 1.3 termination & optional mutual TLS (rustls 0.23 / ring)
  if (
    input.tlsState === 'tls12_or_plain' ||
    input.tlsState === 'slow_handshake'
  ) {
    const isSlow = input.tlsState === 'slow_handshake';
    const msg = isSlow
      ? 'Silent TLS handshake cut off by header timeout (~1.4 s for 0.7 s limit; TL6).'
      : 'Non-TLS 1.3 client (plain HTTP, garbage, or TLS 1.2) refused before HTTP parsing (TL3–TL5).';
    traceSteps.push({
      stage: '0a. TLS 1.3 Termination',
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
      stage: '0a. TLS 1.3 Termination',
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
    stage: '0a. TLS 1.3 Termination',
    outcome: 'pass',
    detail:
      input.tlsState === 'tls13_mtls_ok'
        ? 'TLS 1.3 negotiated + mTLS client cert verified against configured CA (TL1/TL10).'
        : 'TLS 1.3 negotiated via rustls 0.23 (plain HTTP & TLS 1.2 rejected; TL1–TL5).',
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

  // 1. Revocation Authority durable log rollback & 300 ms stale-fence check (Phase 10)
  if (input.raLogRollback) {
    traceSteps.push({
      stage: '1. RA Durable Log & Fence',
      outcome: 'block',
      detail: 'Authority epoch moved backward after restart -> gateway fails closed immediately (rollback guard).',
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
      stage: '1. RA Durable Log & Fence',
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
      'Denied fail-closed (503): Revocation Authority heartbeat exceeded 300 ms stale fence.'
    );
  }
  traceSteps.push({
    stage: '1. RA Durable Log & Fence',
    outcome: 'pass',
    detail: `RA durable epoch caught up & heartbeat fresh (${input.raHeartbeatAgeMs} ms < ${STALE_FENCE_MS} ms fence).`,
  });

  // 2. Identity-service-signed token & delegation integrity (Phase 7 lib.rs)
  if (!input.tokenValid) {
    traceSteps.push({
      stage: '2. Identity Token',
      outcome: 'block',
      detail: 'Ed25519 signature invalid or malformed postcard payload (no alg field; 401 reveals no oracle reason).',
    });
    return buildResult(
      'Deny',
      'BadSig',
      effectiveModeBefore,
      false,
      'none',
      false,
      401,
      'Denied (401 Unauthorized): Fixed Ed25519 verification failed on postcard token.'
    );
  }
  if (input.delegationTampered) {
    traceSteps.push({
      stage: '2. Identity Token',
      outcome: 'block',
      detail: 'T14 delegation_swapped blocked: agent key cannot re-sign the `human` claim.',
    });
    return buildResult(
      'Deny',
      'DelegationSwapped',
      effectiveModeBefore,
      false,
      'none',
      false,
      401,
      'Denied (401 / T14): Human delegator claim is signed solely by the Identity Service.'
    );
  }
  traceSteps.push({
    stage: '2. Identity Token',
    outcome: 'pass',
    detail: 'Identity-Service Ed25519 signature + canonical postcard re-encode verified.',
  });

  // 3. Three-axis revocation check + G9 connection identity binding
  if (input.revocationAxis !== 'none') {
    const reasonMap: Record<Exclude<typeof input.revocationAxis, 'none'>, DenyReason> = {
      credential: 'RevokedCredential',
      agent: 'RevokedAgent',
      human: 'RevokedHuman',
    };
    const reason = reasonMap[input.revocationAxis];
    traceSteps.push({
      stage: '3. Revocation & Conn Bind',
      outcome: 'block',
      detail: `Principal revoked on ${input.revocationAxis} axis (${reason}). Active TCP sockets closed (~5.3 ms p50 loopback).`,
    });
    return buildResult(
      'Deny',
      reason,
      effectiveModeBefore,
      false,
      'none',
      false,
      401,
      `Denied (401 ${reason}): Revoked on ${input.revocationAxis} axis; gateway & eBPF tear down active connections.`
    );
  }
  if (input.connectionIdentitySwitched) {
    traceSteps.push({
      stage: '3. Revocation & Conn Bind',
      outcome: 'block',
      detail: 'Test G9 (IMP-03): Keep-alive connection attempted to switch agent/human identity -> refused and socket closed.',
    });
    return buildResult(
      'Deny',
      'ConnectionIdentitySwitch',
      effectiveModeBefore,
      false,
      'none',
      false,
      403,
      'Denied (403 G9): One connection is bound to one agent + human for its entire life; socket closed.'
    );
  }
  traceSteps.push({
    stage: '3. Revocation & Conn Bind',
    outcome: 'pass',
    detail: 'Credential, agent, and human active; connection identity matches initial bind (IMP-03).',
  });

  // 4. Agent PoP gateway binding + atomic fail-closed nonce store (Phase 7b)
  if (!input.gatewayMatchesPop) {
    traceSteps.push({
      stage: '4. Agent PoP & Nonce',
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
    detail: 'Agent Ed25519 PoP verified + fresh nonce recorded in shared Redis 7 (SET NX EX 11 s; p50 2.12 ms).',
  });

  // 5. Default-deny route table (Phase 10 IMP-01 — routing runs AFTER auth)
  if (!input.routeKnown) {
    traceSteps.push({
      stage: '5. Default-Deny Route',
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
  traceSteps.push({
    stage: '5. Default-Deny Route',
    outcome: 'pass',
    detail: `Matched explicit route table entry (${input.actionTarget}) with effect=${input.effect}; fresh upstream conn per req.`,
  });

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

  // 7. Graduated Risk State Machine + Server-Side Taint/IFC + Action-Bound Approval
  if (effectiveModeBefore === 'Closed') {
    traceSteps.push({
      stage: '7. Taint & Risk Engine',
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
      stage: '7. Taint & Risk Engine',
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
    (input.untrustedSeen && isHighImpact) ||
    (input.untrustedSeen && input.sensitiveSeen && input.effect !== 'Read');

  if (!needsStepUp) {
    traceSteps.push({
      stage: '7. Taint & Risk Engine',
      outcome: 'pass',
      detail: `Mode=${effectiveModeBefore}${narrowDecayed ? ' (decayed from Narrow after 300s)' : ''}, Effect=${input.effect}. Permitted directly.`,
    });
    return buildResult(
      'Allow',
      'None',
      effectiveModeBefore,
      false,
      'none',
      true,
      200,
      `Allowed (200 OK): Mode ${effectiveModeBefore} permits ${input.effect} with current taint state.`
    );
  }

  // Step-up required -> inspect signed human approval
  if (input.approval === 'valid') {
    traceSteps.push({
      stage: '7. Taint & Risk Engine',
      outcome: 'pass',
      detail: `Single-use signed human approval matches exact action hash, session, and taint epoch -> ALLOW.`,
    });
    return buildResult(
      'Allow',
      'None',
      effectiveModeBefore,
      false,
      'none',
      true,
      200,
      `Allowed via Step-Up: Valid single-use human approval matched action hash + taint state.`
    );
  }

  if (input.approval === 'wrong_action') {
    traceSteps.push({
      stage: '7. Taint & Risk Engine',
      outcome: 'block',
      detail: 'Signed human approval bound to a different action hash/parameters -> rejected.',
    });
    return buildResult(
      'StepUp',
      'ApprovalInvalid',
      effectiveModeBefore,
      false,
      'none',
      false,
      403,
      'Step-Up Required (ApprovalInvalid): Approval signature does not match this exact action hash.'
    );
  }

  if (input.approval === 'stale_taint') {
    traceSteps.push({
      stage: '7. Taint & Risk Engine',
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
    stage: '6. Taint & Risk Engine',
    outcome: 'warn',
    detail: `Effect=${input.effect} under Mode=${effectiveModeBefore} with Taint=[${input.untrustedSeen ? 'UNTRUSTED' : ''}${input.untrustedSeen && input.sensitiveSeen ? '+' : ''}${input.sensitiveSeen ? 'SENSITIVE' : ''}] requires signed human step-up approval.`,
  });
  return buildResult(
    'StepUp',
    'None',
    effectiveModeBefore,
    false,
    'none',
    false,
    403,
    `Step-Up Approval Required: Deterministic containment blocks untrusted/high-impact ${input.effect} without a signed human approval.`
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
