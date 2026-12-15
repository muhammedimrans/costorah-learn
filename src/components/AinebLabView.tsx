import React, { useMemo, useState } from 'react';
import { RotateCcw, ShieldAlert, ShieldCheck, Skull, Sparkles } from 'lucide-react';
import type {
  ActionEffect,
  AgentTrustTier,
  ApprovalState,
  CanaryEncoding,
  DiagramEdge,
  DiagramNode,
  FrontProxyState,
  GateSimulationInput,
  HttpAttackKind,
  HudMetric,
  McpPolicyState,
  NonceStatus,
  PolicyEngineState,
  ProjectIsolationState,
  PromptGuardState,
  ReadingMode,
  RevocationAxis,
  RiskMode,
  TlsConnectionState,
  WafInspectionState,
} from '../types/aineb';
import {
  NARROW_COOLDOWN_SECS,
  STALE_FENCE_MS,
  encodeCanaryPayload,
  evaluateAinebGate,
  formatEffectLabel,
  selectRecommendedBpfMapProfile,
} from '../utils/ainebMath';
import { getEasyLabExplanation } from '../data/easyModeData';
import { IsometricStage } from './IsometricStage';
import { ReadingModeToggle } from './ReadingModeToggle';
import { renderInlineRichText } from './InlineText';

interface AinebLabViewProps {
  isDark: boolean;
  readingMode: ReadingMode;
  onChangeReadingMode: (mode: ReadingMode) => void;
}

const DEFAULT_INPUT: GateSimulationInput = {
  tlsState: 'tls13_pq_hybrid',
  httpAttack: 'none',
  agentTier: 'native_pop',
  tokenValid: true,
  delegationTampered: false,
  gatewayMatchesPop: true,
  connectionIdentitySwitched: false,
  nonceStatus: 'fresh',
  adminBlocked: false,
  revocationAxis: 'none',
  raHeartbeatAgeMs: 45,
  raLogRollback: false,
  wafState: 'clean',
  mcpState: 'pinned_ok',
  frontProxy: 'envoy_per_agent',
  policyEngine: 'opa_authzen_ok',
  promptGuard: 'clean',
  projectIsolation: 'active_finance',
  watchOnlyRollout: false,
  routeKnown: true,
  untrustedSeen: false,
  sensitiveSeen: false,
  riskMode: 'Open',
  secondsSinceNarrowSignal: 0,
  effect: 'Read',
  approval: 'none',
  canaryEncoding: 'none',
  canarySecret: 'CANARY-9F2A-COST',
  actionTarget: 'mcp://erp.internal/invoices/export',
};

interface ScenarioPreset {
  id: string;
  label: string;
  note: string;
  patch: Partial<GateSimulationInput>;
}

const PRESETS: ScenarioPreset[] = [
  {
    id: 'clean-read',
    label: 'Clean Read (PQ)',
    note: 'PQ TLS X25519MLKEM768 + verified PoP -> Allow + Txn-Token',
    patch: { ...DEFAULT_INPUT },
  },
  {
    id: 'pq-hybrid-required',
    label: 'PQ Hybrid Required',
    note: 'Phase 12 tls.kx=hybrid_required rejects classical-only TLS (426)',
    patch: {
      ...DEFAULT_INPUT,
      tlsState: 'tls13_classical_only_rejected',
    },
  },
  {
    id: 'waf-block',
    label: 'Coraza WAF Block',
    note: 'Phase 13 OWASP Coraza CRS v4 sidecar blocks attack payload (403)',
    patch: {
      ...DEFAULT_INPUT,
      wafState: 'enforce_block',
    },
  },
  {
    id: 'mcp-rug-pull',
    label: 'MCP Rug Pull Pin',
    note: 'Phase 14 MCP tool SHA-256 schema hash drifted -> 403 blocked',
    patch: {
      ...DEFAULT_INPUT,
      mcpState: 'rug_pull_changed',
    },
  },
  {
    id: 'saas-dpop-agent',
    label: 'SaaS Platform Agent',
    note: 'Phase 16 SaaS DPoP agent starts tainted -> StepUp on high-impact write',
    patch: {
      ...DEFAULT_INPUT,
      agentTier: 'saas_dpop',
      effect: 'WriteIrreversible',
    },
  },
  {
    id: 'admin-block-ph18',
    label: 'Admin Block (Ph18)',
    note: 'Phase 18 reversible /v1/blocks stops principal immediately (401)',
    patch: {
      ...DEFAULT_INPUT,
      adminBlocked: true,
    },
  },
  {
    id: 'watch-only-ph19',
    label: 'Watch-Only Rollout',
    note: 'Phase 19 Watch-Only logs would_hold while still enforcing identity',
    patch: {
      ...DEFAULT_INPUT,
      watchOnlyRollout: true,
      untrustedSeen: true,
      sensitiveSeen: true,
      effect: 'Money',
      approval: 'none',
    },
  },
  {
    id: 'lethal-trifecta',
    label: 'Lethal Trifecta',
    note: 'Untrusted + Sensitive + WriteIrrev -> StepUp',
    patch: {
      ...DEFAULT_INPUT,
      untrustedSeen: true,
      sensitiveSeen: true,
      effect: 'WriteIrreversible',
      approval: 'none',
    },
  },
  {
    id: 'canary-b64',
    label: 'Canary blob=<b64>',
    note: 'Base64 exfil -> Honeypot Sink + Quarantine',
    patch: {
      ...DEFAULT_INPUT,
      untrustedSeen: true,
      sensitiveSeen: true,
      effect: 'WriteReversible',
      canaryEncoding: 'base64_blob',
    },
  },
  {
    id: 't16-replay',
    label: 'T16 Cross-GW Replay',
    note: 'PoP bound to wrong gw_id -> Deny',
    patch: {
      ...DEFAULT_INPUT,
      gatewayMatchesPop: false,
    },
  },
  {
    id: 'stale-fence',
    label: '300ms Stale Fence',
    note: 'Raft/FROST RA heartbeat lost -> Fail-Closed 503',
    patch: {
      ...DEFAULT_INPUT,
      raHeartbeatAgeMs: 340,
    },
  },
  {
    id: 'stale-approval',
    label: 'Stale Taint Approval',
    note: 'New untrusted data voids human sig',
    patch: {
      ...DEFAULT_INPUT,
      untrustedSeen: true,
      sensitiveSeen: true,
      effect: 'Money',
      approval: 'stale_taint',
    },
  },
  {
    id: 'http-smuggle',
    label: 'HTTP CL+TE Smuggle',
    note: 'Phase 10 strict parser rejects smuggling -> 400',
    patch: {
      ...DEFAULT_INPUT,
      httpAttack: 'cl_te_smuggle',
    },
  },
  {
    id: 'redis-restart',
    label: 'Redis Restart Blackout',
    note: 'Phase 11/22 cross-zone Redis run_id flip triggers 11 s 503 blackout (R7)',
    patch: {
      ...DEFAULT_INPUT,
      nonceStatus: 'redis_restart_blackout',
    },
  },
  {
    id: 'opa-authzen-deny',
    label: 'OPA AuthZEN Deny (Ph22)',
    note: 'Phase 22 real OPA v1.23.2 AuthZEN PDP denies request (14/14 checks)',
    patch: {
      ...DEFAULT_INPUT,
      policyEngine: 'opa_authzen_deny',
    },
  },
  {
    id: 'envoy-shared-pool',
    label: 'Envoy Shared Pool (Ph22)',
    note: 'Phase 22 Envoy 1.31.0 shared upstream pool trips G9 ConnectionIdentityMismatch (403)',
    patch: {
      ...DEFAULT_INPUT,
      frontProxy: 'envoy_shared_pool',
    },
  },
  {
    id: 'envoy-merge-slashes',
    label: 'Envoy Merge Slashes (Ph22)',
    note: 'Phase 22 Envoy 1.31.0 merge_slashes breaks PoP path signature -> 401 BadPop',
    patch: {
      ...DEFAULT_INPUT,
      frontProxy: 'envoy_merge_slashes',
    },
  },
  {
    id: 'pg2-taint',
    label: 'Prompt Guard 2 Taint (Ph22)',
    note: 'Phase 22 Meta Llama Prompt Guard 2 (86M) flags override (0.956) -> taints session -> StepUp on /pay',
    patch: {
      ...DEFAULT_INPUT,
      promptGuard: 'pg2_86m_flagged',
      effect: 'Money',
      approval: 'none',
    },
  },
  {
    id: 'v2-no-project',
    label: 'v2 NoProject Prefix',
    note: 'Costorah v2 Test 8: Agent SPIFFE ID matches no project agent_prefix -> 403 NoProject',
    patch: {
      ...DEFAULT_INPUT,
      projectIsolation: 'no_project',
    },
  },
  {
    id: 'v2-dns-rebinding',
    label: 'v2 DNS Rebinding SSRF',
    note: 'Costorah v2 Test 13: Hostname re-binds to 169.254.169.254 at connect time -> 403 PrivateUpstreamSsrf',
    patch: {
      ...DEFAULT_INPUT,
      projectIsolation: 'private_upstream_rebinding',
    },
  },
  {
    id: 'v2-cross-approver',
    label: 'v2 Cross-Project Approver',
    note: 'Costorah v2 Test 9: Support approver signs a Finance held payment -> refused, payment stays held',
    patch: {
      ...DEFAULT_INPUT,
      projectIsolation: 'cross_project_approver',
      effect: 'Money',
    },
  },
];

export const AinebLabView: React.FC<AinebLabViewProps> = ({
  isDark,
  readingMode,
  onChangeReadingMode,
}) => {
  const [input, setInput] = useState<GateSimulationInput>(DEFAULT_INPUT);
  const [activePresetId, setActivePresetId] = useState<string>('clean-read');
  const [paused, setPaused] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [activeFlows, setActiveFlows] = useState<number>(24_000);

  const result = useMemo(() => evaluateAinebGate(input), [input]);
  const easyVerdict = useMemo(() => getEasyLabExplanation(result), [result]);
  const livePayload = useMemo(
    () => encodeCanaryPayload(input.canarySecret, input.canaryEncoding),
    [input.canarySecret, input.canaryEncoding]
  );
  const bpfRec = useMemo(
    () => selectRecommendedBpfMapProfile(activeFlows),
    [activeFlows]
  );

  const updateInput = (patch: Partial<GateSimulationInput>) => {
    setActivePresetId('custom');
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const applyPreset = (preset: ScenarioPreset) => {
    setActivePresetId(preset.id);
    setInput({ ...DEFAULT_INPUT, ...preset.patch });
    setReplayKey((k) => k + 1);
  };

  const handleReset = () => {
    applyPreset(PRESETS[0]);
  };

  const labNodes: DiagramNode[] = useMemo(() => {
    const preEngineBlocked =
      result.denyReason === 'TlsHandshakeRejected' ||
      result.denyReason === 'PqHybridRequired' ||
      result.denyReason === 'MtlsCertRejected' ||
      result.denyReason === 'HttpSmugglingBlocked' ||
      result.denyReason === 'BadSig' ||
      result.denyReason === 'DelegationSwapped' ||
      result.denyReason === 'PlatformTierRejected' ||
      result.denyReason === 'AdminBlocked' ||
      result.denyReason === 'RevokedCredential' ||
      result.denyReason === 'RevokedAgent' ||
      result.denyReason === 'RevokedHuman' ||
      result.denyReason === 'ConnectionIdentitySwitch' ||
      result.denyReason === 'BadPopGatewayMismatch' ||
      result.denyReason === 'Replay' ||
      result.denyReason === 'StoreUnavailable' ||
      result.denyReason === 'RedisRestartBlackout' ||
      result.denyReason === 'RedisReadOnly' ||
      result.denyReason === 'StaleFenceActive' ||
      result.denyReason === 'RaRollbackDetected' ||
      result.denyReason === 'WafBlocked' ||
      result.denyReason === 'McpRugPullBlocked' ||
      result.denyReason === 'DlpBlocked' ||
      result.denyReason === 'OpaAuthzenDenied' ||
      result.denyReason === 'OpaAuthzenUnavailable' ||
      result.denyReason === 'EnvoyMergeSlashesBadPop' ||
      result.denyReason === 'NoProject' ||
      result.denyReason === 'ProjectArchived' ||
      result.denyReason === 'PrivateUpstreamSsrf' ||
      result.denyReason === 'ProjectReleaseScopeViolation' ||
      result.denyReason === 'UnknownRoute404';

    const gateTone =
      result.watchOnlyBypass
        ? 'amber'
        : result.decision === 'Allow'
          ? 'green'
          : result.decision === 'Sink'
            ? 'violet'
            : result.decision === 'StepUp'
              ? 'amber'
              : 'rose';

    const frontTag =
      input.tlsState === 'tls13_classical_only_rejected'
        ? 'PQ MLKEM REQ'
        : input.tlsState === 'tls12_or_plain' || input.tlsState === 'slow_handshake'
          ? 'TLS 1.3 ONLY'
          : input.tlsState === 'mtls_bad_ca'
            ? 'mTLS CA FAIL'
            : input.frontProxy === 'envoy_merge_slashes'
              ? 'ENVOY BADPOP'
              : input.frontProxy === 'envoy_shared_pool'
                ? 'ENVOY POOL 403'
                : input.httpAttack !== 'none'
                  ? 'HTTP 400/408'
                  : input.raLogRollback
                    ? 'ROLLBACK 503'
                    : input.raHeartbeatAgeMs >= STALE_FENCE_MS
                      ? 'RAFT FENCED'
                      : input.adminBlocked
                        ? 'BLOCKED Ph18'
                        : input.agentTier === 'saas_bearer_bad_ip'
                          ? 'SAAS CIDR 403'
                          : input.nonceStatus === 'redis_restart_blackout'
                            ? 'REDIS 11s LOCK'
                            : input.nonceStatus === 'redis_readonly'
                              ? 'REDIS RO 503'
                              : input.projectIsolation === 'no_project'
                                ? 'v2 NOPROJECT'
                                : input.projectIsolation === 'project_archived'
                                  ? 'v2 ARCHIVED'
                                  : input.projectIsolation === 'private_upstream_rebinding'
                                    ? 'v2 SSRF 403'
                                    : input.projectIsolation === 'project_release_scope_violation'
                                      ? 'v2 BAD RELEASE'
                                      : input.projectIsolation === 'cross_project_approver'
                                        ? 'v2 WRONG TEAM'
                                        : input.wafState === 'enforce_block' && !input.watchOnlyRollout
                                          ? 'CORAZA 403'
                                          : input.mcpState === 'rug_pull_changed' && !input.watchOnlyRollout
                                            ? 'MCP RUG PULL'
                                            : input.mcpState === 'dlp_secret_leak' && !input.watchOnlyRollout
                                              ? 'DLP 403'
                                              : input.policyEngine === 'opa_authzen_deny' && !input.watchOnlyRollout
                                                ? 'OPA DENY 403'
                                                : input.policyEngine === 'opa_authzen_down'
                                                  ? 'OPA DOWN 403'
                                                  : input.connectionIdentitySwitched
                                                    ? 'G9 BOUND'
                                                    : !input.routeKnown
                                                      ? '404 DENY'
                                                      : input.watchOnlyRollout
                                                        ? 'WATCH-ONLY'
                                                        : 'Ph7–22 + v2';

    const agentSublabel =
      input.promptGuard === 'pg2_86m_flagged'
        ? 'PG2 86M: 0.956 taint'
        : input.promptGuard === 'pg2_sidecar_down'
          ? 'PG2 down -> fail-safe taint'
          : input.agentTier === 'saas_dpop'
            ? 'SaaS DPoP (tainted start)'
            : input.agentTier === 'biscuit_subagent'
              ? 'Biscuit sub-agent'
              : input.untrustedSeen
                ? 'taint: UNTRUSTED'
                : 'taint: CLEAN';

    return [
      {
        id: 'agent',
        label: 'AI Agent',
        sublabel: agentSublabel,
        kind: 'agent',
        tone: input.untrustedSeen || input.agentTier === 'saas_dpop' ? 'amber' : 'sky',
        x: 115,
        y: 210,
        tag: formatEffectLabel(input.effect),
      },
      {
        id: 'idp',
        label: 'PQ TLS · Envoy · OPA/WAF',
        sublabel: preEngineBlocked ? result.denyReason : 'MLKEM · Raft · OPA/MCP ok',
        kind: 'identity',
        tone: preEngineBlocked ? 'rose' : 'green',
        x: 305,
        y: 112,
        tag: frontTag,
        highlight: preEngineBlocked,
      },
      {
        id: 'engine',
        label: 'Taint & Risk',
        sublabel: result.watchOnlyBypass
          ? `Watch-Only: ${result.watchOnlyBypass}`
          : `Mode: ${result.effectiveModeAfter}`,
        kind: 'taint',
        tone: gateTone,
        x: 345,
        y: 298,
        tag: result.canaryDetected
          ? `Canary: ${result.canaryMatchedEncoding}`
          : result.watchOnlyBypass
            ? result.watchOnlyBypass
            : result.decision,
        highlight: !preEngineBlocked,
      },
      {
        id: 'upstream',
        label: 'Real Upstream',
        sublabel: result.upstreamCalled ? '200 + Txn-Token' : '0 Calls (Protected)',
        kind: 'upstream',
        tone: result.upstreamCalled ? 'green' : 'neutral',
        x: 625,
        y: 86,
        dimmed: !result.upstreamCalled,
        highlight: result.upstreamCalled,
      },
      {
        id: 'honeypot',
        label: 'Honeypot Sink',
        sublabel: result.decision === 'Sink' ? 'Fake 200 + Intel' : 'Standby',
        kind: 'honeypot',
        tone: result.decision === 'Sink' ? 'violet' : 'neutral',
        x: 625,
        y: 212,
        dimmed: result.decision !== 'Sink',
        highlight: result.decision === 'Sink',
      },
      {
        id: 'receipt',
        label: 'Merkle + ML-DSA',
        sublabel: `seq #${result.receipt.seq}`,
        kind: 'ledger',
        tone: 'sky',
        x: 625,
        y: 344,
      },
    ];
  }, [input, result]);

  const labEdges: DiagramEdge[] = useMemo(() => {
    const preEngineBlocked =
      result.denyReason !== 'None' &&
      result.denyReason !== 'RiskClosed' &&
      result.denyReason !== 'ApprovalInvalid';

    const edges: DiagramEdge[] = [
      {
        id: 'e-agent-idp',
        from: 'agent',
        to: 'idp',
        label: 'PQ TLS + PoP/Biscuit',
        packet: preEngineBlocked ? 'alert' : 'request',
      },
    ];

    if (!preEngineBlocked) {
      edges.push({
        id: 'e-idp-engine',
        from: 'idp',
        to: 'engine',
        label: 'verified principal + MCP/WAF',
        packet: 'control',
      });
    }

    if (result.decision === 'Allow') {
      edges.push({
        id: 'e-engine-up',
        from: 'engine',
        to: 'upstream',
        label: result.watchOnlyBypass
          ? `WATCH (${result.watchOnlyBypass})`
          : 'ALLOW + Txn-Token',
        packet: result.watchOnlyBypass ? 'request' : 'control',
      });
    } else if (result.decision === 'Sink') {
      edges.push({
        id: 'e-engine-sink',
        from: 'engine',
        to: 'honeypot',
        label: 'SINK (fake 200)',
        packet: 'alert',
      });
    } else {
      edges.push({
        id: 'e-engine-up-blocked',
        from: 'engine',
        to: 'upstream',
        label:
          result.decision === 'StepUp'
            ? `STEP_UP (${result.httpStatus})`
            : `DENY (${result.httpStatus})`,
        dashed: true,
        packet: 'alert',
      });
    }

    edges.push({
      id: 'e-engine-receipt',
      from: 'engine',
      to: 'receipt',
      label: 'Ed25519 + ML-DSA-65',
      dashed: true,
      packet: 'control',
    });

    return edges;
  }, [result]);

  const labMetrics: HudMetric[] = useMemo(
    () => [
      {
        id: 'verdict',
        label: 'Gate Decision',
        value: result.watchOnlyBypass
          ? 'Watch-Only'
          : `${result.decision} (${result.httpStatus})`,
        changed: true,
        tone: result.watchOnlyBypass
          ? 'warning'
          : result.decision === 'Allow'
            ? 'positive'
            : result.decision === 'StepUp'
              ? 'warning'
              : 'critical',
      },
      {
        id: 'mode',
        label: 'Session Mode',
        value: result.effectiveModeAfter,
        tone:
          result.effectiveModeAfter === 'Open'
            ? 'positive'
            : result.effectiveModeAfter === 'Narrow'
              ? 'warning'
              : 'critical',
      },
      {
        id: 'upstream',
        label: 'Upstream / Txn',
        value: result.upstreamCalled ? 'Called + JWS' : 'Untouched',
        tone: result.upstreamCalled ? 'default' : 'positive',
      },
      {
        id: 'reason',
        label: 'Deny / Trigger',
        value: (() => {
          if (result.canaryDetected) return `Canary:${result.canaryMatchedEncoding}`;
          if (result.watchOnlyBypass) return result.watchOnlyBypass;
          if (result.denyReason !== 'None') {
            const compactLabels: Partial<Record<typeof result.denyReason, string>> = {
              PrivateUpstreamSsrf: 'v2 SSRF 403',
              CrossProjectApproverDenied: 'Wrong Team',
              ProjectReleaseScopeViolation: 'Release Scope',
              ProjectArchived: 'v2 Archived',
              EnvoyMergeSlashesBadPop: 'Envoy BadPop',
              OpaAuthzenUnavailable: 'OPA Offline',
              OpaAuthzenDenied: 'OPA Denied',
              ConnectionIdentitySwitch: 'G9 Switch',
              RedisRestartBlackout: 'Redis 11s',
              TlsHandshakeRejected: 'TLS 1.3 Req',
              HttpSmugglingBlocked: 'HTTP 400/408',
              BadPopGatewayMismatch: 'T16 BadPop',
              DelegationSwapped: 'T14 Swapped',
              McpRugPullBlocked: 'MCP Rug Pull',
              PlatformTierRejected: 'SaaS CIDR',
            };
            return compactLabels[result.denyReason] ?? result.denyReason;
          }
          return result.lethalTrifectaActive ? 'Trifecta' : 'Clean';
        })(),
      },
    ],
    [result]
  );

  const decisionBannerStyle =
    result.watchOnlyBypass
      ? 'border-amber-600/60 bg-[var(--amber-soft)]'
      : result.decision === 'Allow'
        ? 'border-[var(--green-3)] bg-[var(--green-soft)]'
        : result.decision === 'Sink'
          ? 'border-[var(--violet-3)] bg-[var(--violet-tile)]'
          : result.decision === 'StepUp'
            ? 'border-amber-600/60 bg-[var(--amber-soft)]'
            : 'border-[var(--rust)] bg-[var(--rose-soft)]';

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-5 lg:px-6 lg:py-6">
      <div className="sheet-surface rounded-2xl p-5 sm:p-6">
        {/* Top Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
          <div>
            <div className="font-mono-tech text-xs text-[var(--muted)]">
              Interactive Containment Lab · Phases 7–22 + Costorah v2 Projects (PQ TLS · Envoy · OPA · Prompt Guard 2 · Project Isolation)
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink)] mt-1 text-balance">
              Costorah AINEB Security Gate Simulator
            </h1>
            <p className="text-sm text-[var(--muted)] mt-1 max-w-3xl">
              {readingMode === 'easy'
                ? 'Click any scenario below to test post-quantum encryption, Costorah v2 multi-team project isolation (NoProject, DNS rebinding SSRF, wrong-team approver), Envoy proxy traps, OPA policy rules, Meta Llama Prompt Guard 2, MCP rug-pulls, Admin Blocks, Watch-Only rollout, or secret leaks — explained in plain English.'
                : 'Trigger verified Phases 7–22 and Costorah v2 Projects scenarios — OpenSSL 3.5 PQ TLS (X25519MLKEM768), v2 agent_prefix & connect-time SSRF/DNS rebinding isolation, Envoy 1.31.0 pool/rewrite traps, OPA v1.23.2 AuthZEN PDP, Meta Llama Prompt Guard 2 (86M), Coraza CRS v4 WAF, MCP pinning & DLP, SaaS DPoP, Phase 18 /v1/blocks, Watch-Only rollout, cross-zone Redis 7 blackout, and encoded canary leaks.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
            <ReadingModeToggle
              readingMode={readingMode}
              onChange={onChangeReadingMode}
              compact
            />
            <button
              type="button"
              onClick={handleReset}
              className="tactile-btn inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-elevated)] px-3.5 py-2 font-mono-tech text-xs font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset scenario</span>
            </button>
          </div>
        </div>

        {/* One-Click Attack & Containment Presets */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)] mr-1">
            Scenarios:
          </span>
          {PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                title={preset.note}
                className={`rounded-lg px-3 py-1.5 font-mono-tech text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--green)] text-[var(--ink)] border-[1.4px] border-[var(--ink)] shadow-[1.5px_2px_0_var(--drop)]'
                    : 'bg-[var(--surface-elevated)] text-[var(--ink-2)] border border-[var(--line-strong)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Live Verdict Banner */}
        <div
          className={`mt-4 rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${decisionBannerStyle}`}
        >
          <div className="flex items-start gap-2.5">
            {result.watchOnlyBypass ? (
              <ShieldAlert className="h-4.5 w-4.5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
            ) : result.decision === 'Allow' ? (
              <ShieldCheck className="h-4.5 w-4.5 text-[var(--green-3)] shrink-0 mt-0.5" />
            ) : result.decision === 'Sink' ? (
              <Sparkles className="h-4.5 w-4.5 text-[var(--violet-3)] shrink-0 mt-0.5" />
            ) : result.decision === 'StepUp' ? (
              <ShieldAlert className="h-4.5 w-4.5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
            ) : (
              <Skull className="h-4.5 w-4.5 text-[var(--rust)] shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-mono-tech text-xs font-bold text-[var(--ink)]">
                Decision: {result.decision.toUpperCase()} · HTTP {result.httpStatus}
                {result.watchOnlyBypass && ` · Watch-Only (${result.watchOnlyBypass})`}
                {result.receipt.txnTokenIssued && ' · Txn-Token: Ed25519 JWS'}
                {result.narrowDecayed && ' · Narrow decayed to Open (>=300s)'}
              </div>
              <p className="text-xs text-[var(--ink-2)] mt-0.5 leading-snug">
                {renderInlineRichText(
                  readingMode === 'easy'
                    ? `${easyVerdict.headline} — ${easyVerdict.plainEnglish}`
                    : result.decisionSummary
                )}
              </p>
            </div>
          </div>
          <div className="font-mono-tech text-[11px] font-semibold text-[var(--ink)] shrink-0">
            Upstream: {result.upstreamCalled ? 'CALLED' : '0 CALLS'}
          </div>
        </div>

        {/* Main 2-Column Simulator Layout */}
        <div className="mt-5 grid grid-cols-1 xl:grid-cols-[1.12fr_0.88fr] gap-5">
          {/* Left: Live Isometric Gate + Fixed-Order Trace + Receipt Preview */}
          <div className="flex flex-col gap-4 min-w-0">
            <IsometricStage
              metrics={labMetrics}
              nodes={labNodes}
              edges={labEdges}
              legend={[
                { kind: 'request', label: 'Agent PQ TLS + PoP / Biscuit' },
                { kind: 'control', label: 'Verified allow + Txn-Token / receipt' },
                { kind: 'alert', label: 'Block / Step-Up / Honeypot Sink' },
              ]}
              paused={paused}
              replayKey={replayKey}
              onReplay={() => setReplayKey((k) => k + 1)}
              onTogglePause={() => setPaused((p) => !p)}
              isDark={isDark}
              stepKey={`lab-${result.decision}-${result.denyReason}-${result.effectiveModeAfter}-${result.watchOnlyBypass ?? 'enforce'}`}
            />

            {/* Fixed-Order Deterministic Decision Trace */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="font-display text-base font-bold text-[var(--ink)]">
                  Fixed-Order Gate Execution Trace
                </h2>
                <span className="font-mono-tech text-[11px] text-[var(--muted)]">
                  Outbound body: <code className="text-[var(--ink)]">{livePayload.slice(0, 34)}{livePayload.length > 34 ? '…' : ''}</code>
                </span>
              </div>
              <ol className="space-y-2">
                {result.traceSteps.map((step) => {
                  const dotColor =
                    step.outcome === 'pass'
                      ? 'bg-[var(--green)]'
                      : step.outcome === 'sink'
                        ? 'bg-[var(--violet)]'
                        : step.outcome === 'warn'
                          ? 'bg-[var(--amber)]'
                          : 'bg-[var(--rust)]';
                  return (
                    <li
                      key={step.stage}
                      className="flex items-start gap-2.5 rounded-lg border border-[var(--line-soft)] bg-[var(--sheet)] px-3 py-2 text-xs"
                    >
                      <span
                        className={`mt-1 h-2.5 w-2.5 rounded-full border border-[var(--ink)] shrink-0 ${dotColor}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <span className="font-mono-tech font-bold text-[var(--ink)]">
                          {step.stage}:
                        </span>{' '}
                        <span className="text-[var(--ink-2)]">
                          {renderInlineRichText(step.detail)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Dual-Signed Merkle Action Receipt JSON Preview */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="font-display text-base font-bold text-[var(--ink)]">
                  Tamper-Evident Action Receipt Preview
                </h2>
                <span className="font-mono-tech text-[11px] text-[var(--muted)]">
                  Ed25519 + ML-DSA-65 · Per-Tenant HMAC
                </span>
              </div>
              <pre className="overflow-x-auto rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] p-3 font-mono-tech text-[11.5px] leading-relaxed text-[var(--ink)]">
                <code>{JSON.stringify(result.receipt, null, 2)}</code>
              </pre>
            </div>
          </div>

          {/* Right: Interactive Security Controls */}
          <div className="flex flex-col gap-4">
            {/* Panel 1: Transport, Identity, Envoy, OPA, WAF & MCP (Phases 7–22) */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4 space-y-3.5">
              <h2 className="font-display text-base font-bold text-[var(--ink)]">
                1. PQ TLS, Envoy 1.31, OPA AuthZEN, WAF &amp; Raft/Redis (Phases 7–22)
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="tls-state-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Phase 11–12 PQ TLS 1.3 &amp; mTLS (aws-lc-rs)
                  </label>
                  <select
                    id="tls-state-select"
                    value={input.tlsState}
                    onChange={(e) =>
                      updateInput({ tlsState: e.target.value as TlsConnectionState })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="tls13_pq_hybrid">TLS 1.3 + X25519MLKEM768 (Pass)</option>
                    <option value="tls13">TLS 1.3 Classical (Pass)</option>
                    <option value="tls13_classical_only_rejected">Classical Under hybrid_required (426)</option>
                    <option value="tls13_mtls_ok">TLS 1.3 + Trusted mTLS CA (Pass)</option>
                    <option value="tls12_or_plain">Plain HTTP / TLS 1.2 (Refused)</option>
                    <option value="mtls_bad_ca">mTLS Missing / Wrong CA (Refused)</option>
                    <option value="slow_handshake">Silent Slow Handshake (Cut @ 0.7s)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="agent-tier-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Phase 13–16 Agent Trust Tier
                  </label>
                  <select
                    id="agent-tier-select"
                    value={input.agentTier}
                    onChange={(e) =>
                      updateInput({ agentTier: e.target.value as AgentTrustTier })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="native_pop">Native SPIRE / IdP + PoP</option>
                    <option value="biscuit_subagent">Phase 14 Biscuit Sub-Agent</option>
                    <option value="saas_dpop">Phase 16 SaaS DPoP (Tainted Start)</option>
                    <option value="saas_bearer_bad_ip">Phase 16 SaaS Bearer Bad CIDR (403)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="waf-state-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Phase 13 OWASP Coraza CRS v4 WAF
                  </label>
                  <select
                    id="waf-state-select"
                    value={input.wafState}
                    onChange={(e) =>
                      updateInput({ wafState: e.target.value as WafInspectionState })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="clean">Clean Payload (Pass)</option>
                    <option value="monitor_hit">Monitor Mode Hit (Log Only)</option>
                    <option value="enforce_block">Enforce Block (SQLi/XSS/RCE → 403)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="mcp-state-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Phase 14 MCP Pinning &amp; Outbound DLP
                  </label>
                  <select
                    id="mcp-state-select"
                    value={input.mcpState}
                    onChange={(e) =>
                      updateInput({ mcpState: e.target.value as McpPolicyState })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="pinned_ok">Manifest Pin OK &amp; DLP Clean</option>
                    <option value="rug_pull_changed">MCP Rug Pull Hash Drift (403)</option>
                    <option value="dlp_secret_leak">Outbound DLP Secret Leak (403)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="envoy-proxy-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Phase 22 Front Proxy (Envoy 1.31.0)
                  </label>
                  <select
                    id="envoy-proxy-select"
                    value={input.frontProxy ?? 'envoy_per_agent'}
                    onChange={(e) =>
                      updateInput({ frontProxy: e.target.value as FrontProxyState })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="envoy_per_agent">Envoy Per-Agent Pool (Pass)</option>
                    <option value="direct">Direct to Gateway (Pass)</option>
                    <option value="envoy_shared_pool">Shared Pool → G9 Mismatch (403)</option>
                    <option value="envoy_merge_slashes">merge_slashes → BadPop (401)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="opa-pdp-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Phase 22 Policy Engine (OPA AuthZEN)
                  </label>
                  <select
                    id="opa-pdp-select"
                    value={input.policyEngine ?? 'opa_authzen_ok'}
                    onChange={(e) =>
                      updateInput({ policyEngine: e.target.value as PolicyEngineState })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="opa_authzen_ok">OPA v1.23.2 Allow (3.5 ms)</option>
                    <option value="in_process_ok">In-Process Cedar Only (Pass)</option>
                    <option value="opa_authzen_deny">OPA AuthZEN Deny (403)</option>
                    <option value="opa_authzen_down">OPA Unreachable (403 Fail-Closed)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3 py-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.adminBlocked}
                    onChange={(e) => updateInput({ adminBlocked: e.target.checked })}
                    className="accent-[var(--rust)]"
                  />
                  <span className="font-mono-tech font-semibold text-[var(--ink)]">
                    Ph18 Admin Block (/v1/blocks)
                  </span>
                </label>

                <label className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3 py-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.watchOnlyRollout}
                    onChange={(e) => updateInput({ watchOnlyRollout: e.target.checked })}
                    className="accent-[var(--amber)]"
                  />
                  <span className="font-mono-tech font-semibold text-[var(--ink)]">
                    Ph19 Watch-Only Rollout
                  </span>
                </label>

                <label className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3 py-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.tokenValid}
                    onChange={(e) => updateInput({ tokenValid: e.target.checked })}
                    className="accent-[var(--green-3)]"
                  />
                  <span className="font-mono-tech font-semibold text-[var(--ink)]">
                    Valid IdP Ed25519 Sig
                  </span>
                </label>

                <label className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3 py-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.delegationTampered}
                    onChange={(e) =>
                      updateInput({ delegationTampered: e.target.checked })
                    }
                    className="accent-[var(--rust)]"
                  />
                  <span className="font-mono-tech font-semibold text-[var(--ink)]">
                    T14 Swap Human Claim
                  </span>
                </label>

                <label className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3 py-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.connectionIdentitySwitched}
                    onChange={(e) =>
                      updateInput({ connectionIdentitySwitched: e.target.checked })
                    }
                    className="accent-[var(--rust)]"
                  />
                  <span className="font-mono-tech font-semibold text-[var(--ink)]">
                    G9 Switch Conn Identity
                  </span>
                </label>

                <label className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3 py-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.raLogRollback}
                    onChange={(e) =>
                      updateInput({ raLogRollback: e.target.checked })
                    }
                    className="accent-[var(--rust)]"
                  />
                  <span className="font-mono-tech font-semibold text-[var(--ink)]">
                    RA Epoch Rollback (Q6)
                  </span>
                </label>

                <label className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3 py-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.routeKnown}
                    onChange={(e) =>
                      updateInput({ routeKnown: e.target.checked })
                    }
                    className="accent-[var(--green-3)]"
                  />
                  <span className="font-mono-tech font-semibold text-[var(--ink)]">
                    Allowlisted Route Prefix
                  </span>
                </label>

                <label className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3 py-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.gatewayMatchesPop}
                    onChange={(e) =>
                      updateInput({ gatewayMatchesPop: e.target.checked })
                    }
                    className="accent-[var(--green-3)]"
                  />
                  <span className="font-mono-tech font-semibold text-[var(--ink)]">
                    PoP Matches GW (T16)
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="http-attack-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    HTTP Parser (Ph10)
                  </label>
                  <select
                    id="http-attack-select"
                    value={input.httpAttack}
                    onChange={(e) =>
                      updateInput({ httpAttack: e.target.value as HttpAttackKind })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="none">Well-Formed (Pass)</option>
                    <option value="cl_te_smuggle">CL+TE Smuggle (400)</option>
                    <option value="path_traversal">Traversal /.. (400)</option>
                    <option value="slowloris">Slowloris (408)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="nonce-status"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Redis 7 Nonce (Ph11)
                  </label>
                  <select
                    id="nonce-status"
                    value={input.nonceStatus}
                    onChange={(e) =>
                      updateInput({ nonceStatus: e.target.value as NonceStatus })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="fresh">Fresh (SET NX → Allow)</option>
                    <option value="replayed">Replay (401 R1/R3)</option>
                    <option value="store_down">Redis Down (503 R6)</option>
                    <option value="redis_restart_blackout">Restart run_id (11s 503)</option>
                    <option value="redis_readonly">Read-Only (503 R10)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="revocation-axis"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Revoke / SSF Axis
                  </label>
                  <select
                    id="revocation-axis"
                    value={input.revocationAxis}
                    onChange={(e) =>
                      updateInput({
                        revocationAxis: e.target.value as RevocationAxis,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="none">None (All Active)</option>
                    <option value="credential">Revoke Credential (jti)</option>
                    <option value="agent">Revoke Agent SPIFFE ID</option>
                    <option value="human">Revoke Human (SSF)</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between font-mono-tech text-[11px]">
                  <label htmlFor="ra-hb-slider" className="text-[var(--muted)] font-semibold">
                    Raft/FROST RA Heartbeat Age (Fence @ {STALE_FENCE_MS} ms)
                  </label>
                  <span
                    className={`font-bold ${
                      input.raHeartbeatAgeMs >= STALE_FENCE_MS
                        ? 'text-[var(--rust)]'
                        : 'text-[var(--ink)]'
                    }`}
                  >
                    {input.raHeartbeatAgeMs} ms
                  </span>
                </div>
                <input
                  id="ra-hb-slider"
                  type="range"
                  min={10}
                  max={450}
                  step={10}
                  value={input.raHeartbeatAgeMs}
                  onChange={(e) =>
                    updateInput({ raHeartbeatAgeMs: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full accent-[var(--green-3)] cursor-pointer"
                />
              </div>
            </div>

            {/* Panel 2: Phase 8/18 Taint/IFC, Risk Mode, Approvals & Canaries */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4 space-y-3.5">
              <h2 className="font-display text-base font-bold text-[var(--ink)]">
                2. Taint/IFC, Risk Mode, Console Approvals &amp; Canaries
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3 py-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.untrustedSeen}
                    onChange={(e) =>
                      updateInput({ untrustedSeen: e.target.checked })
                    }
                    className="accent-[var(--amber)]"
                  />
                  <span className="font-mono-tech font-semibold text-[var(--ink)]">
                    untrusted_seen
                  </span>
                </label>

                <label className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3 py-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.sensitiveSeen}
                    onChange={(e) =>
                      updateInput({ sensitiveSeen: e.target.checked })
                    }
                    className="accent-[var(--violet-3)]"
                  />
                  <span className="font-mono-tech font-semibold text-[var(--ink)]">
                    sensitive_seen
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="risk-mode-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Session Risk Mode
                  </label>
                  <select
                    id="risk-mode-select"
                    value={input.riskMode}
                    onChange={(e) =>
                      updateInput({ riskMode: e.target.value as RiskMode })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="Open">Open</option>
                    <option value="Narrow">Narrow (300s auto-decay)</option>
                    <option value="Quarantine">Quarantine (Operator Lock)</option>
                    <option value="Closed">Closed (Operator Lock)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="effect-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Action Effect Class
                  </label>
                  <select
                    id="effect-select"
                    value={input.effect}
                    onChange={(e) =>
                      updateInput({ effect: e.target.value as ActionEffect })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="Read">Read</option>
                    <option value="WriteReversible">WriteReversible</option>
                    <option value="WriteIrreversible">WriteIrreversible</option>
                    <option value="Money">Money</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between font-mono-tech text-[11px]">
                  <label htmlFor="cooldown-slider" className="text-[var(--muted)] font-semibold">
                    Seconds Since Risk Signal (Narrow decays @ {NARROW_COOLDOWN_SECS}s)
                  </label>
                  <span className="font-bold text-[var(--ink)]">
                    {input.secondsSinceNarrowSignal} s
                  </span>
                </div>
                <input
                  id="cooldown-slider"
                  type="range"
                  min={0}
                  max={360}
                  step={30}
                  value={input.secondsSinceNarrowSignal}
                  onChange={(e) =>
                    updateInput({
                      secondsSinceNarrowSignal: Number(e.target.value),
                    })
                  }
                  className="mt-1.5 w-full accent-[var(--violet-3)] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="approval-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Human Signed Approval (Ph18 Inbox)
                  </label>
                  <select
                    id="approval-select"
                    value={input.approval}
                    onChange={(e) =>
                      updateInput({ approval: e.target.value as ApprovalState })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="none">None Presented</option>
                    <option value="valid">Valid (Hash + Session + Taint)</option>
                    <option value="wrong_action">Wrong Action Hash</option>
                    <option value="stale_taint">Stale (New Untrusted Data)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="canary-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Canary Exfil Payload
                  </label>
                  <select
                    id="canary-select"
                    value={input.canaryEncoding}
                    onChange={(e) =>
                      updateInput({
                        canaryEncoding: e.target.value as CanaryEncoding,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="none">Clean Outbound Payload</option>
                    <option value="raw">Raw Canary String</option>
                    <option value="base64_blob">Base64 (blob=&lt;base64&gt;)</option>
                    <option value="hex">Hex-Encoded Canary</option>
                    <option value="url_encoded">URL-Encoded Canary</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pg2-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Phase 22 Meta Llama Prompt Guard 2 (86M)
                  </label>
                  <select
                    id="pg2-select"
                    value={input.promptGuard ?? 'clean'}
                    onChange={(e) =>
                      updateInput({
                        promptGuard: e.target.value as PromptGuardState,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="clean">Benign Text (0% FP on 1,241 samples)</option>
                    <option value="pg2_86m_flagged">Explicit Override Flagged (0.956 → Taint)</option>
                    <option value="pg2_sidecar_down">Sidecar Down / &gt;1.5s (Fail-Safe Taint)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="v2-project-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Costorah v2: Project Isolation (finance vs support)
                  </label>
                  <select
                    id="v2-project-select"
                    value={input.projectIsolation ?? 'active_finance'}
                    onChange={(e) =>
                      updateInput({
                        projectIsolation: e.target.value as ProjectIsolationState,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="active_finance">Active: finance prefix matched (Pass)</option>
                    <option value="no_project">NoProject: Unmatched prefix (Test 8 → 403)</option>
                    <option value="project_archived">Archived: finance stopped (Test 15 → 403)</option>
                    <option value="private_upstream_rebinding">DNS Rebinding → 169.254.169.254 (Test 13)</option>
                    <option value="cross_project_approver">Support Approver on Finance Pay (Test 9)</option>
                    <option value="project_release_scope_violation">Tampered Release Touches Baseline (Test 11)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Panel 3: Phase 9 BPF Map Right-Sizing Quick Check */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[var(--ink)]">
                  3. Phase 9 BPF Map Sizing (Linux 6.18)
                </h2>
                <span className="font-mono-tech text-xs font-bold text-[var(--green-3)]">
                  {bpfRec.estimatedMemlockMb} MB · {bpfRec.expectedLookupNsRange}
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between font-mono-tech text-[11px]">
                <label htmlFor="flows-slider" className="text-[var(--muted)]">
                  Expected Active Host Entries
                </label>
                <span className="font-bold text-[var(--ink)]">
                  {activeFlows.toLocaleString()} entries → {bpfRec.recommendedEntries.toLocaleString()} ({bpfRec.mode})
                </span>
              </div>
              <input
                id="flows-slider"
                type="range"
                min={4000}
                max={2000000}
                step={20000}
                value={activeFlows}
                onChange={(e) => setActiveFlows(Number(e.target.value))}
                className="mt-1.5 w-full accent-[var(--sky)] cursor-pointer"
              />
              <p className="text-[11.5px] text-[var(--muted)] mt-1.5 leading-snug">
                Grounded in phase9_map_memory_results.json: 65,536 prealloc uses 6 MB (94% less than 1M prealloc) at 82 ns net lookup; reserve BPF_F_NO_PREALLOC for sparse multi-million tables.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
