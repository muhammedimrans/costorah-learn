import type {
  CourseModule,
  LabSimulationInput,
  LabSimulationResult,
  ProviderConfig,
  ProviderSpendBreakdown,
  SearchItem,
} from '../types/aineb';

export const MINUTES_PER_MONTH = 43_200; // 30 days * 24h * 60m

export const DEFAULT_PROVIDERS: ProviderConfig[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    model: 'gpt-4o',
    inputPer1M: 2.5,
    cachedInputPer1M: 1.25,
    outputPer1M: 10.0,
    avgLatencyMs: 620,
    shareWeight: 42,
    enabled: true,
    color: '#2f8a43',
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    model: 'claude-3.5-sonnet',
    inputPer1M: 3.0,
    cachedInputPer1M: 0.3,
    outputPer1M: 15.0,
    avgLatencyMs: 740,
    shareWeight: 28,
    enabled: true,
    color: '#c55c2e',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    model: 'gemini-2.5-pro',
    inputPer1M: 1.25,
    cachedInputPer1M: 0.31,
    outputPer1M: 10.0,
    avgLatencyMs: 540,
    shareWeight: 18,
    enabled: true,
    color: '#2f86ce',
  },
  {
    id: 'azure',
    name: 'Azure OpenAI',
    model: 'gpt-4o-mini',
    inputPer1M: 0.15,
    cachedInputPer1M: 0.075,
    outputPer1M: 0.6,
    avgLatencyMs: 390,
    shareWeight: 8,
    enabled: true,
    color: '#7c63d0',
  },
  {
    id: 'ollama',
    name: 'Ollama Self-Hosted',
    model: 'llama-3.3-70b',
    inputPer1M: 0.08,
    cachedInputPer1M: 0.04,
    outputPer1M: 0.12,
    avgLatencyMs: 280,
    shareWeight: 4,
    enabled: true,
    color: '#6f6961',
  },
];

/**
 * Computes normalized multi-provider AI spend, cache savings, routing savings,
 * budget utilization, and guardrail state for the Costorah AINEB Lab.
 */
export function simulateAinebEconomics(input: LabSimulationInput): LabSimulationResult {
  const active = input.providers.filter((p) => p.enabled);
  const clampedRpm = Math.max(0, input.requestsPerMinute);
  const clampedInputTokens = Math.max(0, input.avgInputTokens);
  const clampedOutputTokens = Math.max(0, input.avgOutputTokens);
  const clampedCache = Math.min(0.9, Math.max(0, input.cacheHitRate));
  const clampedBudget = Math.max(100, input.monthlyBudgetUsd);

  if (active.length === 0 || clampedRpm === 0) {
    return {
      monthlyRequests: 0,
      monthlyTokens: 0,
      rawMonthlySpendUsd: 0,
      normalizedMonthlySpendUsd: 0,
      cacheSavingsUsd: 0,
      routingSavingsUsd: 0,
      forecastConfidencePct: 2.5,
      budgetUtilizationPct: 0,
      guardrailStatus: 'nominal',
      guardrailLabel: 'Nominal · Idle',
      weightedLatencyMs: 0,
      breakdown: [],
    };
  }

  const totalWeight = active.reduce((sum, p) => sum + p.shareWeight, 0);
  const monthlyRequests = Math.round(clampedRpm * MINUTES_PER_MONTH);
  const tokensPerRequest = clampedInputTokens + clampedOutputTokens;
  const monthlyTokens = monthlyRequests * tokensPerRequest;

  let rawTotal = 0;
  let afterCacheTotal = 0;
  let finalTotal = 0;
  let weightedLatency = 0;

  // Smart routing shifts 22% of expensive frontier traffic to lower-cost tiers
  const routingFactor = input.routingOptimization ? 0.84 : 1.0;

  const breakdown: ProviderSpendBreakdown[] = active.map((provider) => {
    const share = provider.shareWeight / totalWeight;
    const provRequests = Math.round(monthlyRequests * share);
    const inputTokensM = (provRequests * clampedInputTokens) / 1_000_000;
    const outputTokensM = (provRequests * clampedOutputTokens) / 1_000_000;

    const rawCost =
      inputTokensM * provider.inputPer1M + outputTokensM * provider.outputPer1M;

    const cachedCost =
      inputTokensM * (1 - clampedCache) * provider.inputPer1M +
      inputTokensM * clampedCache * provider.cachedInputPer1M +
      outputTokensM * provider.outputPer1M;

    // Routing optimization applies mainly to high-cost frontier providers
    const providerRoutingFactor =
      input.routingOptimization && provider.outputPer1M >= 8 ? routingFactor : 1.0;
    const optimizedCost = cachedCost * providerRoutingFactor;

    rawTotal += rawCost;
    afterCacheTotal += cachedCost;
    finalTotal += optimizedCost;
    weightedLatency += provider.avgLatencyMs * share;

    return {
      id: provider.id,
      name: provider.name,
      model: provider.model,
      monthlyRequests: provRequests,
      monthlyTokens: provRequests * tokensPerRequest,
      rawMonthlyUsd: round2(rawCost),
      optimizedMonthlyUsd: round2(optimizedCost),
      sharePercent: Math.round(share * 100),
      avgLatencyMs: provider.avgLatencyMs,
      color: provider.color,
    };
  });

  const cacheSavingsUsd = round2(Math.max(0, rawTotal - afterCacheTotal));
  const routingSavingsUsd = round2(Math.max(0, afterCacheTotal - finalTotal));
  const budgetUtilizationPct = round1((finalTotal / clampedBudget) * 100);

  let guardrailStatus: 'nominal' | 'warning' | 'breached' = 'nominal';
  let guardrailLabel = 'Nominal · Within Budget';
  if (budgetUtilizationPct >= 100) {
    guardrailStatus = 'breached';
    guardrailLabel = 'Breached · Hard Cap Alert';
  } else if (budgetUtilizationPct >= 75) {
    guardrailStatus = 'warning';
    guardrailLabel = 'Elevated · 75% Soft Alert';
  }

  // Higher cache stability tightens forecast confidence band (±%)
  const forecastConfidencePct = round1(Math.max(2.4, 5.8 - clampedCache * 2.8));

  return {
    monthlyRequests,
    monthlyTokens,
    rawMonthlySpendUsd: round2(rawTotal),
    normalizedMonthlySpendUsd: round2(finalTotal),
    cacheSavingsUsd,
    routingSavingsUsd,
    forecastConfidencePct,
    budgetUtilizationPct,
    guardrailStatus,
    guardrailLabel,
    weightedLatencyMs: Math.round(weightedLatency),
    breakdown: breakdown.sort((a, b) => b.optimizedMonthlyUsd - a.optimizedMonthlyUsd),
  };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function formatCurrency(usd: number): string {
  if (usd >= 1000) {
    return `$${Math.round(usd).toLocaleString('en-US')}`;
  }
  return `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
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

export function calculateCourseProgress(
  modules: CourseModule[],
  completedSlugs: string[]
): CourseProgressSummary {
  const completedSet = new Set(completedSlugs);
  let totalCount = 0;
  let completedCount = 0;

  const perModule = modules.map((mod) => {
    const total = mod.lessons.length;
    const completed = mod.lessons.filter((l) => completedSet.has(l.slug)).length;
    totalCount += total;
    completedCount += completed;
    return {
      moduleId: mod.id,
      title: mod.title,
      completed,
      total,
    };
  });

  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  return { completedCount, totalCount, percent, perModule };
}

export function filterSearchItems(items: SearchItem[], query: string): SearchItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return items.slice(0, 12);

  const tokens = normalized.split(/\s+/).filter(Boolean);
  return items
    .map((item) => {
      const haystack = `${item.title} ${item.subtitle} ${item.meta}`.toLowerCase();
      let score = 0;
      for (const t of tokens) {
        if (item.title.toLowerCase().includes(t)) score += 4;
        else if (haystack.includes(t)) score += 2;
        else return { item, score: 0 };
      }
      if (item.type === 'lesson') score += 1;
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 16)
    .map((entry) => entry.item);
}
