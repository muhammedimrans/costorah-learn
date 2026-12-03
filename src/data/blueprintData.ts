export interface ReferenceModuleRecord {
  number: string;
  title: string;
  lessonCount: number;
  routes: string[];
}

export interface VisualTokenRecord {
  token: string;
  light: string;
  dark: string;
  usage: string;
}

export interface KeyframeRecord {
  name: string;
  behavior: string;
  trigger: string;
}

export interface PatternMappingRecord {
  referencePattern: string;
  referencePurpose: string;
  ainebEquivalent: string;
  copyExample: string;
}

export interface RoadmapItem {
  phase: 'P0 · Core Explainer' | 'P1 · Interactive FinOps' | 'P2 · Scale & Content';
  title: string;
  scope: string;
  acceptance: string;
}

export const REFERENCE_SITE_META = {
  url: 'https://designed-to-scale.vercel.app/',
  title: 'System Design (designed-to-scale)',
  routingModel: 'Hash SPA routing: #/<lesson-slug>/<step-number> (e.g. #/request-lifecycle/5)',
  totalModules: 9,
  totalLessons: 40,
  layoutModes: [
    'Desktop (>=1180px): 3-column fixed workbench — 252px Course Sidebar | Fluid Center Sheet (Stage + Timeline) | 340px Guide Rail',
    'Tablet (768–1179px): Collapsible slide-out drawer sidebar + 2-column Sheet & 340px Guide Rail',
    'Mobile Stack (<768px): Sticky 54px topbar + stacked vertical Stage + Guide + pinned bottom Back/Next bar',
  ],
  topbarStructure: [
    'Brand Home Link ("System Design")',
    '4 Mode Tabs: Learn (active), Practice (toast: coming soon), Design Lab (toast: coming soon), Cheatsheets (toast: coming soon)',
    'Global Command Search trigger ("Search lessons & concepts… Ctrl K")',
    'Language Switcher (EN dropdown, supports RTL direction mirroring) + Light/Dark Theme toggle',
  ],
  interactions: [
    'Step navigation via Bottom Numbered Timeline circles, Right-Rail Back/Next buttons, and Keyboard (← / →)',
    'Canvas Replay (R key) and Pause/Resume (Spacebar) controlling live packet dot & SVG animations',
    'Live top HUD metric cards flashing (chip-flash) when values change on step transitions',
    'Right-rail "What Changed" diff list highlighting newly added infrastructure nodes & latency deltas',
    'Bottom-right "You’ll Learn" checklist auto-ticking objectives as user reaches relevant steps',
    'Collapsible bottom-left "Progress 0 / 40" drawer showing per-module completion tallies',
  ],
};

export const REFERENCE_MODULES: ReferenceModuleRecord[] = [
  { number: '01', title: 'Foundations', lessonCount: 3, routes: ['#/request-lifecycle/1', '#/latency-throughput/1', '#/napkin-math/1'] },
  { number: '02', title: 'Scaling', lessonCount: 5, routes: ['#/vertical-horizontal/1', '#/load-balancing/1', '#/stateless/1', '#/caching/1', '#/cdn/1'] },
  { number: '03', title: 'Data & Storage', lessonCount: 11, routes: ['#/sql-nosql/1', '#/indexes/1', '#/storage-engines/1', '#/replication/1', '#/sharding/1', '#/consistent-hashing/1', '#/unique-ids/1', '#/cap/1', '#/consensus/1', '#/transactions/1', '#/files/1'] },
  { number: '04', title: 'Communication', lessonCount: 4, routes: ['#/apis/1', '#/queues/1', '#/pubsub/1', '#/realtime/1'] },
  { number: '05', title: 'Reliability', lessonCount: 4, routes: ['#/redundancy/1', '#/rate-limiting/1', '#/timeouts-retries/1', '#/observability/1'] },
  { number: '06', title: 'Architecture', lessonCount: 4, routes: ['#/microservices/1', '#/service-discovery/1', '#/sagas/1', '#/batch-stream/1'] },
  { number: '07', title: 'Security', lessonCount: 3, routes: ['#/authentication/1', '#/authorization/1', '#/encryption/1'] },
  { number: '08', title: 'Shipping', lessonCount: 2, routes: ['#/testing/1', '#/cicd/1'] },
  { number: '09', title: 'Whole Systems', lessonCount: 4, routes: ['#/hld-lld/1', '#/design-url-shortener/1', '#/design-news-feed/1', '#/design-chat/1'] },
];

export const VISUAL_TOKENS: VisualTokenRecord[] = [
  { token: '--paper', light: '#f4ebe0', dark: '#211e1a', usage: 'Outer drafting-board canvas background' },
  { token: '--sheet', light: '#f9f2e8', dark: '#28241f', usage: 'Primary elevated lesson sheet surface' },
  { token: '--stage-bg', light: '#faf3e9', dark: '#292520', usage: 'Isometric diagram canvas with 30° diamond grid' },
  { token: '--ink', light: '#1d1b18', dark: '#efe6d6', usage: 'Primary ink text, crisp diagram strokes, button borders' },
  { token: '--line', light: '#ddd3c5', dark: '#38322a', usage: 'Structural 1.25px container hairlines' },
  { token: '--green', light: '#cfe3b2', dark: '#3f4c2b', usage: 'Active sidebar item, primary Next button, positive callouts' },
  { token: '--green-3', light: '#5fae57', dark: '#7fc278', usage: 'Response/telemetry packets, checked objectives, HUD pulse' },
  { token: '--violet', light: '#e7ddf5', dark: '#44335c', usage: 'Key Idea callouts, Normalizer & Vault isometric nodes' },
  { token: '--orange', light: '#fcdcbd', dark: '#5a4531', usage: 'Provider & Guardrail accent fills, elevated warning tones' },
  { token: '--rust', light: '#c55c2e', dark: '#e38257', usage: 'Inference request packets, anomaly highlights' },
];

export const EXTRACTED_KEYFRAMES: KeyframeRecord[] = [
  { name: 'value-in', behavior: 'opacity 0 → 1 + translateY(4px → 0) in 240ms', trigger: 'HUD metric values & dynamic badges on step change' },
  { name: 'chip-flash', behavior: 'Green halo ring expands 0→10px with subtle -2px lift', trigger: 'HUD telemetry chip updates when a step mutates a metric' },
  { name: 'guide-in', behavior: 'opacity 0 → 1 + translateX(8px → 0) in 220ms', trigger: 'Right-rail step explanation transition' },
  { name: 'dash-flow', behavior: 'Continuous stroke-dashoffset travel along isometric connectors', trigger: 'Active inference, telemetry, and guardrail paths' },
  { name: 'fx-pop', behavior: 'scale(0.8 → 1.9) + opacity fade', trigger: 'Node arrival pulse & packet completion bursts' },
];

export const PATTERN_MAPPINGS: PatternMappingRecord[] = [
  {
    referencePattern: '01. Foundations → How a Request Travels',
    referencePurpose: 'Traces browser → DNS → Web Server → DB with ms latency HUD',
    ainebEquivalent: '01. AINEB Foundations → How an AI Request Flows Through AINEB',
    copyExample: 'Follow one LLM call hop by hop — from SDK wrapper to normalized cost ledger and budget check.',
  },
  {
    referencePattern: 'Top HUD Metric Chips (DNS, Connect, Total)',
    referencePurpose: 'Live step-by-step latency accumulation in ms',
    ainebEquivalent: 'Live AINEB Economic HUD (Ingest Overhead, Tokens, Call Cost, Budget State)',
    copyExample: 'Ingest Overhead: 0 ms · Tokens Parsed: 18,240 · Call Cost: $0.0842 · Budget State: 68% Nominal',
  },
  {
    referencePattern: 'Isometric Nodes (Laptop, DNS, Web Server, DB)',
    referencePurpose: 'Color-coded extruded 3D blocks with CPU gauge bars & floating pills',
    ainebEquivalent: 'AINEB Isometric Components (App, SDK Wrap, Ingest Edge, Normalizer, Ledger, Guardrail, Vault)',
    copyExample: 'AINEB Normalizer (canonical_event_v1) + Guardrail Engine (68% budget gauge)',
  },
  {
    referencePattern: 'Disabled "Design Lab" & "Cheatsheets" tabs',
    referencePurpose: 'Stubbed with "coming soon" toast on the reference site',
    ainebEquivalent: 'Fully functional AINEB Lab FinOps Simulator + Copyable Cheatsheets + Blueprint Spec',
    copyExample: 'Interactive multi-provider workload simulator computing real USD spend, cache savings, and 30d CI.',
  },
  {
    referencePattern: 'Right Guide Rail ("Key Idea" + "What Changed" + "You’ll Learn")',
    referencePurpose: 'Incremental mental-model building without walls of text',
    ainebEquivalent: 'Stepwise FinOps narrative with inline SDK snippets, architecture diffs & auto-checking objectives',
    copyExample: 'Added AINEB Normalization Engine · Resolved gpt-4o rate card → $0.0842 USD',
  },
];

export const IMPLEMENTATION_STACK = [
  { layer: 'Framework & Bundler', choice: 'React 19 + TypeScript + Vite 8', rationale: 'Sub-second dev reloads, strict typing for diagram topologies & pricing schemas.' },
  { layer: 'Styling & Theme System', choice: 'Tailwind CSS v4 + Semantic CSS Variables', rationale: 'Exact drafting-paper light/dark polarity via :root and [data-theme="dark"] without brittle overrides.' },
  { layer: 'Isometric Diagram Engine', choice: 'Declarative SVG Isometric Renderer + SMIL/CSS Motion', rationale: 'Razor-sharp strokes at any DPR, zero WebGL overhead, pause/replay support, accessible labels.' },
  { layer: 'Typography Stack', choice: 'Bricolage Grotesque + Plus Jakarta Sans + JetBrains Mono', rationale: 'Editorial legibility paired with technical drafting precision and tabular HUD numerals.' },
  { layer: 'State & Persistence', choice: 'Hash URL Sync (#/slug/step) + localStorage Progress + Pure Math Module', rationale: 'Deep-linkable steps, deterministic node:test unit verification, instant offline-safe responsiveness.' },
];

export const PRIORITIZED_ROADMAP: RoadmapItem[] = [
  {
    phase: 'P0 · Core Explainer',
    title: '3-Column Interactive AINEB Workbench & Isometric Engine',
    scope: '5 core AINEB modules (9 lessons), animated SVG isometric canvas, live HUD chips, step scrubber, keyboard navigation (← → R Space), Ctrl+K search, light/dark themes.',
    acceptance: 'Every lesson step animates cleanly, updates HUD metrics, checks off objectives, and persists completion across reloads.',
  },
  {
    phase: 'P1 · Interactive FinOps',
    title: 'AINEB Live Economics Lab & Copyable Cheatsheets',
    scope: 'Multi-provider RPM/token/cache/budget simulator with live guardrail status, 30-day confidence band math, and copyable TS/Python SDK cheatsheets.',
    acceptance: 'Unit-tested pricing engine drives real-time isometric diagram state and budget threshold alerts with zero dead controls.',
  },
  {
    phase: 'P2 · Scale & Content',
    title: 'Real Workspace Connectors, Quiz Practice & Localization',
    scope: 'Connect live Costorah API read-only demo workspace, add interactive scenario quizzes ("Practice" mode), and expand localization + RTL layout mirroring.',
    acceptance: 'Users can test real JSON usage payloads against CanonicalEventV1 validator and export custom architecture playbooks.',
  },
];

export function generateBlueprintMarkdown(): string {
  return `# Costorah AINEB Interactive Explainer — Build Specification

## 1. Reference Site Audit (${REFERENCE_SITE_META.url})
- **Routing**: ${REFERENCE_SITE_META.routingModel}
- **Curriculum Structure**: ${REFERENCE_SITE_META.totalModules} modules, ${REFERENCE_SITE_META.totalLessons} lessons
- **Responsive Breakpoints**:
${REFERENCE_SITE_META.layoutModes.map((m) => `  - ${m}`).join('\n')}

## 2. Extracted Visual System Tokens
| Token | Light | Dark | Role |
| --- | --- | --- | --- |
${VISUAL_TOKENS.map((t) => `| \`${t.token}\` | \`${t.light}\` | \`${t.dark}\` | ${t.usage} |`).join('\n')}

## 3. Reference-to-AINEB Pattern Mapping
${PATTERN_MAPPINGS.map((p) => `- **${p.referencePattern}** → **${p.ainebEquivalent}**: ${p.copyExample}`).join('\n')}

## 4. Implementation Stack
${IMPLEMENTATION_STACK.map((s) => `- **${s.layer}**: ${s.choice} — ${s.rationale}`).join('\n')}

## 5. Prioritized Roadmap
${PRIORITIZED_ROADMAP.map((r) => `### ${r.phase}: ${r.title}\n- Scope: ${r.scope}\n- Acceptance: ${r.acceptance}`).join('\n\n')}
`;
}
