import React, { useMemo, useState } from 'react';
import { RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  DEFAULT_PROVIDERS,
  formatCompactNumber,
  formatCurrency,
  simulateAinebEconomics,
} from '../utils/ainebMath';
import type { DiagramEdge, DiagramNode, HudMetric, ProviderConfig } from '../types/aineb';
import { IsometricStage } from './IsometricStage';

interface AinebLabViewProps {
  isDark: boolean;
}

export const AinebLabView: React.FC<AinebLabViewProps> = ({ isDark }) => {
  const [providers, setProviders] = useState<ProviderConfig[]>(DEFAULT_PROVIDERS);
  const [requestsPerMinute, setRequestsPerMinute] = useState(45);
  const [avgInputTokens, setAvgInputTokens] = useState(1400);
  const [avgOutputTokens, setAvgOutputTokens] = useState(420);
  const [cacheHitRate, setCacheHitRate] = useState(0.35);
  const [routingOptimization, setRoutingOptimization] = useState(true);
  const [monthlyBudgetUsd, setMonthlyBudgetUsd] = useState(25000);
  const [paused, setPaused] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  const result = useMemo(
    () =>
      simulateAinebEconomics({
        providers,
        requestsPerMinute,
        avgInputTokens,
        avgOutputTokens,
        cacheHitRate,
        routingOptimization,
        monthlyBudgetUsd,
      }),
    [
      providers,
      requestsPerMinute,
      avgInputTokens,
      avgOutputTokens,
      cacheHitRate,
      routingOptimization,
      monthlyBudgetUsd,
    ]
  );

  const toggleProvider = (id: string) => {
    setProviders((prev) =>
      prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
    );
  };

  const resetDefaults = () => {
    setProviders(DEFAULT_PROVIDERS);
    setRequestsPerMinute(45);
    setAvgInputTokens(1400);
    setAvgOutputTokens(420);
    setCacheHitRate(0.35);
    setRoutingOptimization(true);
    setMonthlyBudgetUsd(25000);
    setReplayKey((k) => k + 1);
  };

  const activeCount = providers.filter((p) => p.enabled).length;

  const metrics: HudMetric[] = [
    {
      id: 'spend',
      label: '30d Forecast',
      value: formatCurrency(result.normalizedMonthlySpendUsd),
      tone:
        result.guardrailStatus === 'breached'
          ? 'critical'
          : result.guardrailStatus === 'warning'
            ? 'warning'
            : 'positive',
    },
    {
      id: 'savings',
      label: 'AINEB Savings',
      value: formatCurrency(result.cacheSavingsUsd + result.routingSavingsUsd),
      tone: 'positive',
    },
    {
      id: 'tokens',
      label: 'Monthly Tokens',
      value: formatCompactNumber(result.monthlyTokens),
    },
    {
      id: 'band',
      label: 'Confidence',
      value: `± ${result.forecastConfidencePct}%`,
    },
    {
      id: 'latency',
      label: 'Avg Latency',
      value: result.weightedLatencyMs > 0 ? `${result.weightedLatencyMs} ms` : '—',
    },
  ];

  const nodes: DiagramNode[] = [
    {
      id: 'sdk',
      label: 'SDK Wrap',
      sublabel: `${requestsPerMinute} RPM`,
      kind: 'sdk',
      tone: 'sky',
      x: 125,
      y: 235,
      tag: `${activeCount} providers`,
    },
    {
      id: 'normalizer',
      label: 'Normalizer',
      sublabel: `${Math.round(cacheHitRate * 100)}% cache`,
      kind: 'normalizer',
      tone: 'violet',
      x: 340,
      y: 195,
      highlight: routingOptimization,
      tag: routingOptimization ? 'routing on' : 'raw mix',
    },
    {
      id: 'ledger',
      label: 'Economic Ledger',
      sublabel: formatCurrency(result.normalizedMonthlySpendUsd),
      kind: 'ledger',
      tone: 'green',
      x: 560,
      y: 135,
    },
    {
      id: 'guardrail',
      label: 'Guardrail',
      sublabel: `Cap ${formatCurrency(monthlyBudgetUsd)}`,
      kind: 'guardrail',
      tone:
        result.guardrailStatus === 'breached'
          ? 'rose'
          : result.guardrailStatus === 'warning'
            ? 'amber'
            : 'green',
      x: 560,
      y: 295,
      meter: {
        percent: Math.min(100, Math.round(result.budgetUtilizationPct)),
        label: `${result.budgetUtilizationPct}% budget`,
        status:
          result.guardrailStatus === 'breached'
            ? 'critical'
            : result.guardrailStatus === 'warning'
              ? 'warning'
              : 'nominal',
      },
      highlight: result.guardrailStatus !== 'nominal',
    },
  ];

  const edges: DiagramEdge[] = [
    {
      id: 'e1',
      from: 'sdk',
      to: 'normalizer',
      label: `${formatCompactNumber(result.monthlyRequests)} req/mo`,
      packet: activeCount > 0 ? 'telemetry' : undefined,
    },
    {
      id: 'e2',
      from: 'normalizer',
      to: 'ledger',
      label: 'CanonicalV1',
      packet: activeCount > 0 ? 'telemetry' : undefined,
    },
    {
      id: 'e3',
      from: 'normalizer',
      to: 'guardrail',
      label: `${result.budgetUtilizationPct}% cap`,
      packet: activeCount > 0 ? 'guardrail' : undefined,
    },
  ];

  const guardrailBannerClass =
    result.guardrailStatus === 'breached'
      ? 'bg-[var(--rose-tile)] border-[var(--rose-tile-line)] text-[var(--ink)]'
      : result.guardrailStatus === 'warning'
        ? 'bg-[var(--amber-tile)] border-[var(--amber-tile-line)] text-[var(--ink)]'
        : 'bg-[var(--green-tile)] border-[var(--green-tile-line)] text-[var(--ink)]';

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-4 lg:px-6 lg:py-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left/Center Live Isometric Stage + Breakdown */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="sheet-surface rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-mono-tech text-xs text-[var(--muted)]">
                  Interactive FinOps Simulator · Costorah AINEB Lab
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink)] mt-1 text-balance">
                  Simulate Multi-Provider AI Economics
                </h1>
                <p className="text-sm text-[var(--muted)] mt-1">
                  Toggle providers, tune token volume and caching, and watch AINEB normalize spend and evaluate budget guardrails live.
                </p>
              </div>
              <button
                type="button"
                onClick={resetDefaults}
                className="tactile-btn inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-elevated)] px-3 py-2 font-mono-tech text-xs font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset defaults</span>
              </button>
            </div>

            <IsometricStage
              metrics={metrics}
              nodes={nodes}
              edges={edges}
              legend={[
                { kind: 'telemetry', label: 'normalized usage' },
                { kind: 'guardrail', label: 'budget counter delta' },
              ]}
              paused={paused}
              replayKey={replayKey}
              onReplay={() => setReplayKey((k) => k + 1)}
              onTogglePause={() => setPaused((p) => !p)}
              isDark={isDark}
              stepKey={`lab-${activeCount}-${result.guardrailStatus}`}
            />

            {/* Normalized Provider Spend Table */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--line-soft)]">
                <h2 className="font-mono-tech text-xs font-bold text-[var(--ink)]">
                  Normalized 30-Day Spend by Provider
                </h2>
                <span className="font-mono-tech text-xs text-[var(--muted)]">
                  Raw: {formatCurrency(result.rawMonthlySpendUsd)} · Optimized:{' '}
                  <strong className="text-[var(--ink)]">
                    {formatCurrency(result.normalizedMonthlySpendUsd)}
                  </strong>
                </span>
              </div>

              {result.breakdown.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--muted)]">
                  Enable at least one provider on the right to simulate traffic through AINEB.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {result.breakdown.map((row) => {
                    const widthPct =
                      result.normalizedMonthlySpendUsd > 0
                        ? Math.max(
                            4,
                            Math.round(
                              (row.optimizedMonthlyUsd / result.normalizedMonthlySpendUsd) *
                                100
                            )
                          )
                        : 0;
                    return (
                      <div key={row.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs font-mono-tech">
                          <span className="text-[var(--ink)] font-semibold truncate">
                            {row.name}{' '}
                            <span className="text-[var(--muted)] font-normal">
                              · {row.model}
                            </span>
                          </span>
                          <span className="text-[var(--ink)] font-bold whitespace-nowrap">
                            {formatCurrency(row.optimizedMonthlyUsd)}{' '}
                            <span className="text-[var(--muted)] font-normal">
                              ({row.sharePercent}% traffic)
                            </span>
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[var(--line-soft)] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${widthPct}%`,
                              backgroundColor: row.color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Control Deck */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="guide-surface rounded-2xl p-4 sm:p-5 space-y-5">
            {/* Guardrail Live State Banner */}
            <div className={`rounded-xl border p-3.5 ${guardrailBannerClass}`}>
              <div className="flex items-start gap-2.5">
                {result.guardrailStatus === 'nominal' ? (
                  <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <div className="font-mono-tech text-xs font-bold">
                    {result.guardrailLabel}
                  </div>
                  <div className="font-mono-tech text-[11px] opacity-85 mt-0.5">
                    {result.budgetUtilizationPct}% of {formatCurrency(monthlyBudgetUsd)} monthly cap used
                  </div>
                </div>
              </div>
            </div>

            {/* Connected Providers Toggles */}
            <div>
              <div className="font-mono-tech text-xs font-bold text-[var(--ink)] mb-2">
                Connected Providers
              </div>
              <div className="space-y-1.5">
                {providers.map((p) => (
                  <label
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3 py-2 cursor-pointer hover:border-[var(--line-strong)] transition-colors"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={p.enabled}
                        onChange={() => toggleProvider(p.id)}
                        className="h-4 w-4 accent-[var(--ink)] cursor-pointer"
                      />
                      <span className="min-w-0">
                        <span className="block font-mono-tech text-xs font-semibold text-[var(--ink)] truncate">
                          {p.name}
                        </span>
                        <span className="block font-mono-tech text-[10.5px] text-[var(--muted)] truncate">
                          {p.model} · ${p.inputPer1M}/${p.outputPer1M} per 1M
                        </span>
                      </span>
                    </span>
                    <span className="font-mono-tech text-[11px] text-[var(--muted)] shrink-0">
                      {p.avgLatencyMs} ms
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-4 pt-2 border-t border-[var(--line-soft)]">
              <div>
                <div className="flex items-center justify-between font-mono-tech text-xs mb-1">
                  <label htmlFor="lab-rpm" className="text-[var(--ink-2)]">
                    Traffic Volume
                  </label>
                  <span className="font-bold text-[var(--ink)]">
                    {requestsPerMinute} RPM
                  </span>
                </div>
                <input
                  id="lab-rpm"
                  type="range"
                  min={5}
                  max={250}
                  step={5}
                  value={requestsPerMinute}
                  onChange={(e) => setRequestsPerMinute(Number(e.target.value))}
                  className="w-full accent-[var(--ink)] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between font-mono-tech text-xs mb-1">
                  <label htmlFor="lab-input-tok" className="text-[var(--ink-2)]">
                    Avg Input Tokens / Call
                  </label>
                  <span className="font-bold text-[var(--ink)]">
                    {avgInputTokens.toLocaleString()} tok
                  </span>
                </div>
                <input
                  id="lab-input-tok"
                  type="range"
                  min={200}
                  max={8000}
                  step={100}
                  value={avgInputTokens}
                  onChange={(e) => setAvgInputTokens(Number(e.target.value))}
                  className="w-full accent-[var(--ink)] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between font-mono-tech text-xs mb-1">
                  <label htmlFor="lab-output-tok" className="text-[var(--ink-2)]">
                    Avg Output Tokens / Call
                  </label>
                  <span className="font-bold text-[var(--ink)]">
                    {avgOutputTokens.toLocaleString()} tok
                  </span>
                </div>
                <input
                  id="lab-output-tok"
                  type="range"
                  min={50}
                  max={2500}
                  step={50}
                  value={avgOutputTokens}
                  onChange={(e) => setAvgOutputTokens(Number(e.target.value))}
                  className="w-full accent-[var(--ink)] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between font-mono-tech text-xs mb-1">
                  <label htmlFor="lab-cache" className="text-[var(--ink-2)]">
                    Prompt Cache Hit Rate
                  </label>
                  <span className="font-bold text-[var(--ink)]">
                    {Math.round(cacheHitRate * 100)}%
                  </span>
                </div>
                <input
                  id="lab-cache"
                  type="range"
                  min={0}
                  max={85}
                  step={5}
                  value={Math.round(cacheHitRate * 100)}
                  onChange={(e) => setCacheHitRate(Number(e.target.value) / 100)}
                  className="w-full accent-[var(--ink)] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between font-mono-tech text-xs mb-1">
                  <label htmlFor="lab-budget" className="text-[var(--ink-2)]">
                    Monthly Budget Ceiling
                  </label>
                  <span className="font-bold text-[var(--ink)]">
                    {formatCurrency(monthlyBudgetUsd)}
                  </span>
                </div>
                <input
                  id="lab-budget"
                  type="range"
                  min={2000}
                  max={100000}
                  step={1000}
                  value={monthlyBudgetUsd}
                  onChange={(e) => setMonthlyBudgetUsd(Number(e.target.value))}
                  className="w-full accent-[var(--ink)] cursor-pointer"
                />
              </div>

              <label className="flex items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3 py-2.5 cursor-pointer">
                <span className="font-mono-tech text-xs font-semibold text-[var(--ink)]">
                  Smart Tier Routing (-16% frontier spend)
                </span>
                <input
                  type="checkbox"
                  checked={routingOptimization}
                  onChange={(e) => setRoutingOptimization(e.target.checked)}
                  className="h-4 w-4 accent-[var(--ink)] cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
