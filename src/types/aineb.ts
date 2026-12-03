export type AppMode = 'learn' | 'lab' | 'cheatsheets' | 'blueprint';

export type NodeKind =
  | 'laptop'
  | 'sdk'
  | 'gateway'
  | 'normalizer'
  | 'ledger'
  | 'guardrail'
  | 'provider'
  | 'forecast'
  | 'vault'
  | 'dashboard';

export type NodeTone = 'neutral' | 'amber' | 'sky' | 'violet' | 'green' | 'rose';

export interface DiagramNode {
  id: string;
  label: string;
  sublabel?: string;
  kind: NodeKind;
  tone: NodeTone;
  x: number; // SVG 0..760 coordinate space
  y: number; // SVG 0..420 coordinate space
  tag?: string;
  meter?: {
    percent: number;
    label: string;
    status: 'nominal' | 'warning' | 'critical';
  };
  dimmed?: boolean;
  highlight?: boolean;
}

export type PacketKind = 'inference' | 'telemetry' | 'guardrail';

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
  level: 'Beginner' | 'Intermediate' | 'Architecture';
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

export interface ProviderConfig {
  id: string;
  name: string;
  model: string;
  inputPer1M: number; // USD
  cachedInputPer1M: number; // USD
  outputPer1M: number; // USD
  avgLatencyMs: number;
  shareWeight: number;
  enabled: boolean;
  color: string;
}

export interface LabSimulationInput {
  providers: ProviderConfig[];
  requestsPerMinute: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  cacheHitRate: number; // 0..0.9
  routingOptimization: boolean;
  monthlyBudgetUsd: number;
}

export interface ProviderSpendBreakdown {
  id: string;
  name: string;
  model: string;
  monthlyRequests: number;
  monthlyTokens: number;
  rawMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  sharePercent: number;
  avgLatencyMs: number;
  color: string;
}

export interface LabSimulationResult {
  monthlyRequests: number;
  monthlyTokens: number;
  rawMonthlySpendUsd: number;
  normalizedMonthlySpendUsd: number;
  cacheSavingsUsd: number;
  routingSavingsUsd: number;
  forecastConfidencePct: number;
  budgetUtilizationPct: number;
  guardrailStatus: 'nominal' | 'warning' | 'breached';
  guardrailLabel: string;
  weightedLatencyMs: number;
  breakdown: ProviderSpendBreakdown[];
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
