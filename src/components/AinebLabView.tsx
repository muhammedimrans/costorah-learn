import React, { useMemo, useState } from 'react';
import { RotateCcw, ShieldAlert, ShieldCheck, Skull, Sparkles } from 'lucide-react';
import type {
  ActionEffect,
  ApprovalState,
  CanaryEncoding,
  DiagramEdge,
  DiagramNode,
  GateSimulationInput,
  HttpAttackKind,
  HudMetric,
  NonceStatus,
  ReadingMode,
  RevocationAxis,
  RiskMode,
  TlsConnectionState,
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

interface AinebLabViewProps {
  isDark: boolean;
  readingMode: ReadingMode;
  onChangeReadingMode: (mode: ReadingMode) => void;
}

const DEFAULT_INPUT: GateSimulationInput = {
  tlsState: 'tls13',
  httpAttack: 'none',
  tokenValid: true,
  delegationTampered: false,
  gatewayMatchesPop: true,
  connectionIdentitySwitched: false,
  nonceStatus: 'fresh',
  revocationAxis: 'none',
  raHeartbeatAgeMs: 45,
  raLogRollback: false,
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
    label: 'Clean Read',
    note: 'Open + verified PoP -> Allow',
    patch: { ...DEFAULT_INPUT },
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
    note: 'RA heartbeat lost -> Fail-Closed 403',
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
    id: 'g9-conn-switch',
    label: 'G9 Conn ID Switch',
    note: 'Second identity on keep-alive TCP socket -> 403',
    patch: {
      ...DEFAULT_INPUT,
      connectionIdentitySwitched: true,
    },
  },
  {
    id: 'ra-rollback',
    label: 'RA Log Rollback',
    note: 'Durable RA epoch regressed (Q6) -> Fail-Closed 503',
    patch: {
      ...DEFAULT_INPUT,
      raLogRollback: true,
    },
  },
  {
    id: 'unknown-route',
    label: 'Unknown Route 404',
    note: 'Default-deny route table rejects unlisted prefix -> 404',
    patch: {
      ...DEFAULT_INPUT,
      routeKnown: false,
    },
  },
  {
    id: 'tls12-rejected',
    label: 'TLS 1.2 Rejected',
    note: 'Phase 11 rustls refuses plain HTTP / TLS 1.2 (TL3–TL5)',
    patch: {
      ...DEFAULT_INPUT,
      tlsState: 'tls12_or_plain',
    },
  },
  {
    id: 'mtls-wrong-ca',
    label: 'mTLS Wrong CA',
    note: 'Phase 11 mTLS refuses missing or untrusted client cert (TL8–TL9)',
    patch: {
      ...DEFAULT_INPUT,
      tlsState: 'mtls_bad_ca',
    },
  },
  {
    id: 'redis-restart',
    label: 'Redis Restart Blackout',
    note: 'Phase 11 Redis run_id flip triggers 11 s 503 blackout (R7)',
    patch: {
      ...DEFAULT_INPUT,
      nonceStatus: 'redis_restart_blackout',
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
      result.denyReason === 'MtlsCertRejected' ||
      result.denyReason === 'HttpSmugglingBlocked' ||
      result.denyReason === 'BadSig' ||
      result.denyReason === 'DelegationSwapped' ||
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
      result.denyReason === 'UnknownRoute404';

    const gateTone =
      result.decision === 'Allow'
        ? 'green'
        : result.decision === 'Sink'
          ? 'violet'
          : result.decision === 'StepUp'
            ? 'amber'
            : 'rose';

    const frontTag =
      input.tlsState === 'tls12_or_plain' || input.tlsState === 'slow_handshake'
        ? 'TLS 1.3 ONLY'
        : input.tlsState === 'mtls_bad_ca'
          ? 'mTLS CA FAIL'
          : input.httpAttack !== 'none'
            ? 'HTTP 400/408'
            : input.raLogRollback
              ? 'ROLLBACK 503'
              : input.raHeartbeatAgeMs >= STALE_FENCE_MS
                ? 'FENCED'
                : input.nonceStatus === 'redis_restart_blackout'
                  ? 'REDIS 11s LOCK'
                  : input.nonceStatus === 'redis_readonly'
                    ? 'REDIS RO 503'
                    : input.connectionIdentitySwitched
                      ? 'G9 BOUND'
                      : !input.routeKnown
                        ? '404 DENY'
                        : 'Phase 7–11';

    return [
      {
        id: 'agent',
        label: 'AI Agent',
        sublabel: input.untrustedSeen ? 'taint: UNTRUSTED' : 'taint: CLEAN',
        kind: 'agent',
        tone: input.untrustedSeen ? 'amber' : 'sky',
        x: 115,
        y: 210,
        tag: formatEffectLabel(input.effect),
      },
      {
        id: 'idp',
        label: 'TLS 1.3 + PoP + Redis',
        sublabel: preEngineBlocked ? result.denyReason : 'TLS 1.3 + Redis 7 + G9 ok',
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
        sublabel: `Mode: ${result.effectiveModeAfter}`,
        kind: 'taint',
        tone: gateTone,
        x: 345,
        y: 298,
        tag: result.canaryDetected ? `Canary: ${result.canaryMatchedEncoding}` : result.decision,
        highlight: !preEngineBlocked,
      },
      {
        id: 'upstream',
        label: 'Real Upstream',
        sublabel: result.upstreamCalled ? 'HTTP 200 Executed' : '0 Calls (Protected)',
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
        label: 'KMS Receipt',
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
        label: 'HTTP + token + PoP',
        packet: preEngineBlocked ? 'alert' : 'request',
      },
    ];

    if (!preEngineBlocked) {
      edges.push({
        id: 'e-idp-engine',
        from: 'idp',
        to: 'engine',
        label: 'verified principal + route',
        packet: 'control',
      });
    }

    if (result.decision === 'Allow') {
      edges.push({
        id: 'e-engine-up',
        from: 'engine',
        to: 'upstream',
        label: 'ALLOW (200)',
        packet: 'control',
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
      label: 'HSM sign + HMAC',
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
        value: `${result.decision} (${result.httpStatus})`,
        changed: true,
        tone:
          result.decision === 'Allow'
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
        label: 'Real Upstream',
        value: result.upstreamCalled ? 'Called' : 'Untouched',
        tone: result.upstreamCalled ? 'default' : 'positive',
      },
      {
        id: 'reason',
        label: 'Deny / Trigger',
        value:
          result.canaryDetected
            ? `Canary:${result.canaryMatchedEncoding}`
            : result.denyReason !== 'None'
              ? result.denyReason
              : result.lethalTrifectaActive
                ? 'Lethal Trifecta'
                : 'Clean',
      },
    ],
    [result]
  );

  const decisionBannerStyle =
    result.decision === 'Allow'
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
              Interactive Containment Lab · Phase 10–11 aineb-gateway (TLS 1.3 + Redis 7 + server.rs)
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink)] mt-1 text-balance">
              Costorah AINEB Security Gate Simulator
            </h1>
            <p className="text-sm text-[var(--muted)] mt-1 max-w-3xl">
              {readingMode === 'easy'
                ? 'Click any scenario below to test what happens when an AI agent connects over TLS 1.3, triggers a Redis restart blackout, tries to leak a secret, or uses a fake badge — and see the gate respond in plain English.'
                : 'Trigger real Phases 7–11 scenarios — TLS 1.3 / mTLS admission (TL1–TL13), shared Redis 7 replay & run_id restart blackout (R1–R10), HTTP smuggling (400/408), T14/T16/G9, RA rollback, default-deny 404, lethal-trifecta taint, and encoded canary leaks.'}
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
            {result.decision === 'Allow' ? (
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
                {result.narrowDecayed && ' · Narrow decayed to Open (>=300s)'}
              </div>
              <p className="text-xs text-[var(--ink-2)] mt-0.5 leading-snug">
                {readingMode === 'easy'
                  ? `${easyVerdict.headline} — ${easyVerdict.plainEnglish}`
                  : result.decisionSummary}
              </p>
            </div>
          </div>
          <div className="font-mono-tech text-[11px] font-semibold text-[var(--ink)] shrink-0">
            Upstream: {result.upstreamCalled ? 'CALLED' : '0 CALLS'}
          </div>
        </div>

        {/* Main 2-Column Simulator Layout */}
        <div className="mt-5 grid grid-cols-1 xl:grid-cols-[1.12fr_0.88fr] gap-5">
          {/* Left: Live Isometric Gate + 6-Stage Trace + Receipt Preview */}
          <div className="flex flex-col gap-4 min-w-0">
            <IsometricStage
              metrics={labMetrics}
              nodes={labNodes}
              edges={labEdges}
              legend={[
                { kind: 'request', label: 'Agent request + PoP' },
                { kind: 'control', label: 'Verified allow / KMS receipt' },
                { kind: 'alert', label: 'Block / Step-Up / Honeypot Sink' },
              ]}
              paused={paused}
              replayKey={replayKey}
              onReplay={() => setReplayKey((k) => k + 1)}
              onTogglePause={() => setPaused((p) => !p)}
              isDark={isDark}
              stepKey={`lab-${result.decision}-${result.denyReason}-${result.effectiveModeAfter}`}
            />

            {/* 6-Stage Deterministic Decision Trace */}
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
                        <span className="text-[var(--ink-2)]">{step.detail}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* KMS/HSM Action Receipt JSON Preview */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="font-display text-base font-bold text-[var(--ink)]">
                  Tamper-Evident Action Receipt Preview
                </h2>
                <span className="font-mono-tech text-[11px] text-[var(--muted)]">
                  Dedicated KMS/HSM Key · Per-Tenant HMAC
                </span>
              </div>
              <pre className="overflow-x-auto rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] p-3 font-mono-tech text-[11.5px] leading-relaxed text-[var(--ink)]">
                <code>{JSON.stringify(result.receipt, null, 2)}</code>
              </pre>
            </div>
          </div>

          {/* Right: Interactive Security Controls */}
          <div className="flex flex-col gap-4">
            {/* Panel 1: Phase 7 / 7b / 10 HTTP Parser, Identity, PoP & RA Fencing */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4 space-y-3.5">
              <h2 className="font-display text-base font-bold text-[var(--ink)]">
                1. TLS 1.3, HTTP Parser, Identity, Redis 7 &amp; RA Fence (Phases 7–11)
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="tls-state-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Phase 11 TLS 1.3 &amp; mTLS (rustls · 17/17)
                  </label>
                  <select
                    id="tls-state-select"
                    value={input.tlsState}
                    onChange={(e) =>
                      updateInput({ tlsState: e.target.value as TlsConnectionState })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="tls13">TLS 1.3 Negotiated (Pass)</option>
                    <option value="tls13_mtls_ok">TLS 1.3 + Trusted mTLS CA (Pass)</option>
                    <option value="tls12_or_plain">Plain HTTP / TLS 1.2 (Refused)</option>
                    <option value="mtls_bad_ca">mTLS Missing / Wrong CA (Refused)</option>
                    <option value="slow_handshake">Silent Slow Handshake (Cut @ 1.4s)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="http-attack-select"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Phase 10 Strict HTTP Parser (22 blocks)
                  </label>
                  <select
                    id="http-attack-select"
                    value={input.httpAttack}
                    onChange={(e) =>
                      updateInput({ httpAttack: e.target.value as HttpAttackKind })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="none">Well-Formed HTTP/1.1 (Pass)</option>
                    <option value="cl_te_smuggle">CL + TE Smuggling (400)</option>
                    <option value="path_traversal">Path Traversal /.. (400)</option>
                    <option value="slowloris">Slowloris Stalled Stream (408)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="nonce-status"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Shared Redis 7 Nonce Store (19/19)
                  </label>
                  <select
                    id="nonce-status"
                    value={input.nonceStatus}
                    onChange={(e) =>
                      updateInput({ nonceStatus: e.target.value as NonceStatus })
                    }
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--ink)]"
                  >
                    <option value="fresh">Fresh Nonce (Redis SET NX → Allow)</option>
                    <option value="replayed">Cross-Replica Replay (401 R1/R3)</option>
                    <option value="store_down">Redis Down (503 Fail-Closed R6)</option>
                    <option value="redis_restart_blackout">Redis Restart run_id (11s 503 R7)</option>
                    <option value="redis_readonly">Redis Read-Only (503 R10/N1)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="revocation-axis"
                    className="block font-mono-tech text-[11px] font-semibold text-[var(--muted)] mb-1"
                  >
                    Revocation Axis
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
                    <option value="human">Revoke Human Delegator</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between font-mono-tech text-[11px]">
                  <label htmlFor="ra-hb-slider" className="text-[var(--muted)] font-semibold">
                    RA Heartbeat Age (Fence @ {STALE_FENCE_MS} ms)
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

            {/* Panel 2: Phase 8 Taint/IFC, Risk Mode, Approvals & Canaries */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4 space-y-3.5">
              <h2 className="font-display text-base font-bold text-[var(--ink)]">
                2. Taint/IFC, Risk Mode & Canaries (Phase 8)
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
                    Human Signed Approval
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
                Grounded in `phase9_map_memory_results.json`: 65,536 prealloc uses 6 MB (94% less than 1M prealloc) at 82 ns net lookup; reserve `BPF_F_NO_PREALLOC` for sparse multi-million tables.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
