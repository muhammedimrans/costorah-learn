export type AppMode = 'overview' | 'learn' | 'lab' | 'cheatsheets' | 'blueprint';

export type ReadingMode = 'easy' | 'technical';

export type NodeKind =
  | 'laptop'
  | 'agent'
  | 'gateway'
  | 'identity'
  | 'nonce'
  | 'ebpf'
  | 'taint'
  | 'guardrail'
  | 'honeypot'
  | 'ledger'
  | 'vault'
  | 'upstream'
  | 'dashboard';

export type NodeTone = 'neutral' | 'amber' | 'sky' | 'violet' | 'green' | 'rose';

export interface DiagramNode {
  id: string;
  label: string;
  sublabel?: string;
  kind: NodeKind;
  tone: NodeTone;
  x: number; // SVG 0..760 coordinate space
  y: number; // SVG 0..415 coordinate space
  tag?: string;
  meter?: {
    percent: number;
    label: string;
    status: 'nominal' | 'warning' | 'critical';
  };
  dimmed?: boolean;
  highlight?: boolean;
}

export type PacketKind = 'request' | 'control' | 'alert';

export interface DiagramEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  packet?: PacketKind;
  bidirectional?: boolean;
  curveOffset?: number;
}

export interface HudMetric {
  id: string;
  label: string;
  value: string;
  delta?: string;
  changed?: boolean;
  tone?: 'default' | 'positive' | 'warning' | 'critical';
}

export interface StepCallout {
  kind: 'key-idea' | 'good-to-know' | 'trade-off' | 'warning';
  title: string;
  body: string;
}

export interface LessonStep {
  number: number;
  shortLabel: string;
  stageTag: string;
  stageTone: NodeTone;
  heading: string;
  paragraphs: string[];
  codeSnippet?: string;
  callout?: StepCallout;
  changes?: string[];
  unlockedObjectiveIndices: number[];
  metrics: HudMetric[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  legend: Array<{ kind: PacketKind; label: string }>;
}

export interface Lesson {
  slug: string;
  moduleId: string;
  moduleNumber: string;
  moduleTitle: string;
  lessonIndexInModule: number;
  totalInModule: number;
  title: string;
  subtitle: string;
  durationMin: number;
  level: 'Foundation' | 'Verified Core' | 'Kernel & Frontier';
  objectives: string[];
  steps: LessonStep[];
}

export interface CourseModule {
  id: string;
  number: string;
  title: string;
  accentColor: string;
  lessons: Lesson[];
}

/* ---------- Real Costorah AINEB Containment & Verification Types ---------- */

export type RiskMode = 'Open' | 'Narrow' | 'Quarantine' | 'Closed';

export type ActionEffect =
  | 'Read'
  | 'WriteReversible'
  | 'WriteIrreversible'
  | 'Money';

export type GateDecision = 'Allow' | 'StepUp' | 'Sink' | 'Deny';

export type DenyReason =
  | 'None'
  | 'TlsHandshakeRejected'
  | 'MtlsCertRejected'
  | 'HttpSmugglingBlocked'
  | 'MissingToken'
  | 'DuplicateHeader'
  | 'BadSig'
  | 'DelegationSwapped'
  | 'RevokedCredential'
  | 'RevokedAgent'
  | 'RevokedHuman'
  | 'ConnectionIdentitySwitch'
  | 'BadPopGatewayMismatch'
  | 'Replay'
  | 'StoreUnavailable'
  | 'RedisRestartBlackout'
  | 'RedisReadOnly'
  | 'StaleFenceActive'
  | 'RaRollbackDetected'
  | 'UnknownRoute404'
  | 'ApprovalInvalid'
  | 'RiskClosed';

export type HttpAttackKind =
  | 'none'
  | 'cl_te_smuggle'
  | 'path_traversal'
  | 'slowloris';

export type CanaryEncoding =
  | 'none'
  | 'raw'
  | 'base64_blob'
  | 'hex'
  | 'url_encoded';

export type ApprovalState =
  | 'none'
  | 'valid'
  | 'wrong_action'
  | 'stale_taint';

export type TlsConnectionState =
  | 'tls13'
  | 'tls13_mtls_ok'
  | 'tls12_or_plain'
  | 'mtls_bad_ca'
  | 'slow_handshake';

export type NonceStatus =
  | 'fresh'
  | 'replayed'
  | 'store_down'
  | 'redis_restart_blackout'
  | 'redis_readonly';

export type RevocationAxis = 'none' | 'credential' | 'agent' | 'human';

export interface GateSimulationInput {
  tlsState: TlsConnectionState;
  httpAttack: HttpAttackKind;
  tokenValid: boolean;
  delegationTampered: boolean;
  gatewayMatchesPop: boolean;
  nonceStatus: NonceStatus;
  revocationAxis: RevocationAxis;
  connectionIdentitySwitched: boolean;
  raLogRollback: boolean;
  raHeartbeatAgeMs: number; // >= 300ms triggers stale fence
  routeKnown: boolean; // false -> 404 default-deny route table
  untrustedSeen: boolean;
  sensitiveSeen: boolean;
  riskMode: RiskMode;
  secondsSinceNarrowSignal: number; // Narrow decays after 300s; Quarantine/Closed never auto-decay
  effect: ActionEffect;
  approval: ApprovalState;
  canaryEncoding: CanaryEncoding;
  canarySecret: string;
  actionTarget: string;
}

export interface ActionReceiptPreview {
  domain: string;
  seq: number;
  prevHash: string;
  spiffeId: string;
  humanDelegator: string;
  decision: GateDecision;
  denyReason: DenyReason;
  modeAfter: RiskMode;
  taintFlags: string[];
  hmacTag: string;
  kmsKeyId: string;
}

export interface GateSimulationResult {
  decision: GateDecision;
  denyReason: DenyReason;
  effectiveModeBefore: RiskMode;
  effectiveModeAfter: RiskMode;
  narrowDecayed: boolean;
  staleFenceTriggered: boolean;
  lethalTrifectaActive: boolean;
  canaryDetected: boolean;
  canaryMatchedEncoding: CanaryEncoding;
  upstreamCalled: boolean;
  httpStatus: number;
  decisionSummary: string;
  traceSteps: Array<{
    stage: string;
    outcome: 'pass' | 'warn' | 'block' | 'sink';
    detail: string;
  }>;
  receipt: ActionReceiptPreview;
}

export type EvidenceClass = 'DEMONSTRATED' | 'INFERRED' | 'UNTESTED';

export interface BpfMapProfile {
  label: string;
  mode: 'prealloc' | 'noprealloc';
  maxEntries: number;
  filledEntries: number;
  memlockMb: number;
  lookupNetNs: number;
  notes: string;
}

export interface SearchItem {
  id: string;
  type: 'lesson' | 'step' | 'cheatsheet' | 'spec';
  title: string;
  subtitle: string;
  meta: string;
  targetMode: AppMode;
  lessonSlug?: string;
  stepNumber?: number;
  specTab?: string;
}
