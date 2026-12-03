export interface CheatsheetCard {
  id: string;
  category: 'SDK & Ingest' | 'Economics' | 'Guardrails' | 'Security';
  title: string;
  summary: string;
  code?: string;
  bullets?: Array<{ label: string; detail: string }>;
  formula?: string;
}

export const CHEATSHEET_CARDS: CheatsheetCard[] = [
  {
    id: 'sdk-ts',
    category: 'SDK & Ingest',
    title: 'TypeScript SDK Wrapper (0 ms Inference Overhead)',
    summary:
      'Wrap any OpenAI, Anthropic, or Gemini client once. Metadata flushes asynchronously via the local ring buffer with fail-open safety.',
    code: `import { Costorah } from "@costorah/sdk";
import OpenAI from "openai";

const cost = new Costorah({ apiKey: process.env.COSTORAH_KEY });
const openai = cost.wrap(new OpenAI());

const res = await openai.chat.completions.create(
  { model: "gpt-4o", messages: [{ role: "user", content: "Summarize Q4." }] },
  { costorah: { project: "onboarding-summary", workspace: "growth" } }
);`,
  },
  {
    id: 'sdk-py',
    category: 'SDK & Ingest',
    title: 'Python SDK Wrapper for Anthropic & Multi-Provider Stacks',
    summary:
      'Same canonical attribution shape in Python services, notebooks, and agent workers.',
    code: `import os
from costorah import Costorah
from anthropic import Anthropic

cost = Costorah(api_key=os.environ["COSTORAH_KEY"])
client = cost.wrap(Anthropic())

client.messages.create(
    model="claude-3-5-sonnet",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Classify ticket intent"}],
    costorah={"project": "support-copilot", "env": "production"},
)`,
  },
  {
    id: 'normalized-formula',
    category: 'Economics',
    title: 'Canonical Token Economics Formula',
    summary:
      'AINEB normalizes heterogeneous provider counters into four price-weighted token buckets using effective-dated rate cards.',
    formula:
      'USD = ((Input - CachedRead) × R_in + CachedRead × R_cache + CacheWrite × R_write + Output × R_out) / 1,000,000',
    bullets: [
      { label: 'Effective-Dated Rate Cards', detail: 'Historical events retain the exact vendor pricing active when the call executed.' },
      { label: 'Cache Read Leverage', detail: 'Cached input reads cost 50%–90% less than uncached prompt tokens across frontier models.' },
      { label: 'Self-Hosted Amortization', detail: 'Ollama & local GPU endpoints map GPU-seconds to equivalent token-unit economics.' },
    ],
  },
  {
    id: 'provider-matrix',
    category: 'Economics',
    title: 'Multi-Provider Field Normalization Map',
    summary: 'How AINEB adapters reconcile vendor-specific token keys into CanonicalEventV1.',
    bullets: [
      { label: 'OpenAI / Azure', detail: 'prompt_tokens, completion_tokens, prompt_tokens_details.cached_tokens' },
      { label: 'Anthropic', detail: 'input_tokens, output_tokens, cache_read_input_tokens, cache_creation_input_tokens' },
      { label: 'Google Gemini', detail: 'promptTokenCount, candidatesTokenCount, cachedContentTokenCount' },
      { label: 'OpenRouter / Grok / Ollama', detail: 'native_tokens_prompt, native_tokens_completion, prompt_eval_count, eval_count' },
    ],
  },
  {
    id: 'guardrail-tiers',
    category: 'Guardrails',
    title: 'Budget Hierarchy & Progressive Alert Thresholds',
    summary: 'Attach budgets at four nested levels to prevent surprise month-end invoices.',
    bullets: [
      { label: 'Scope Hierarchy', detail: 'Organization → Workspace → Project → Provider / Model' },
      { label: '50% / 75% Soft Alerts', detail: 'Early pacing notifications sent to project owners and FinOps leads.' },
      { label: '90% / 100% Cap Alerts', detail: 'High-priority breach alerts plus optional CI/CD gate failure via CLI.' },
      { label: '3σ Velocity & Prompt Bloat', detail: 'Flags both hourly $/hr spikes and mean tokens/request regressions.' },
    ],
  },
  {
    id: 'security-checklist',
    category: 'Security',
    title: 'Enterprise Trust & Metadata-Only Boundary',
    summary: 'Exact data handling posture built into Costorah AINEB from day one.',
    bullets: [
      { label: 'Zero Prompt Retention', detail: 'Prompt and completion bodies are stripped locally before telemetry leaves your host.' },
      { label: 'Encrypted Provider Credentials', detail: 'Per-connection encryption at rest with live validation and write-only API semantics.' },
      { label: 'RBAC & Audit Trail', detail: 'Owner, Admin, Member, and Viewer roles with immutable logging on every sensitive change.' },
      { label: 'API-First Parity', detail: 'Single versioned REST API and auth plane backs the dashboard, SDKs, and CLI.' },
    ],
  },
];
