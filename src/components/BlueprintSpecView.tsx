import React, { useState } from 'react';
import { Check, Copy, Download, Play } from 'lucide-react';
import {
  EXTRACTED_KEYFRAMES,
  IMPLEMENTATION_STACK,
  PATTERN_MAPPINGS,
  PRIORITIZED_ROADMAP,
  REFERENCE_MODULES,
  REFERENCE_SITE_META,
  VISUAL_TOKENS,
  generateBlueprintMarkdown,
} from '../data/blueprintData';
import { COURSE_MODULES } from '../data/courseData';

export type BlueprintTab = 'crawl' | 'visual' | 'mapping' | 'roadmap';

interface BlueprintSpecViewProps {
  initialTab?: BlueprintTab;
}

export const BlueprintSpecView: React.FC<BlueprintSpecViewProps> = ({
  initialTab = 'crawl',
}) => {
  const [activeTab, setActiveTab] = useState<BlueprintTab>(initialTab);
  const [copiedSpec, setCopiedSpec] = useState(false);
  const [animPreviewTick, setAnimPreviewTick] = useState(0);

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(generateBlueprintMarkdown());
    } catch {
      // Fallback gracefully
    }
    setCopiedSpec(true);
    window.setTimeout(() => setCopiedSpec(false), 1800);
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([generateBlueprintMarkdown()], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'costorah-aineb-blueprint-spec.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ id: BlueprintTab; label: string }> = [
    { id: 'crawl', label: '01. Reference Crawl' },
    { id: 'visual', label: '02. Visual System' },
    { id: 'mapping', label: '03. AINEB Sitemap & Copy' },
    { id: 'roadmap', label: '04. Spec & Roadmap' },
  ];

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-5 lg:px-6 lg:py-6">
      <div className="sheet-surface rounded-2xl p-5 sm:p-6">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
          <div>
            <div className="font-mono-tech text-xs text-[var(--muted)]">
              Deep Research Audit · Reference: designed-to-scale.vercel.app
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink)] mt-1 text-balance">
              Costorah AINEB Build-Ready Blueprint
            </h1>
            <p className="text-sm text-[var(--muted)] mt-1 max-w-3xl">
              Every crawled route, interaction pattern, CSS token, keyframe animation, AINEB content mapping, and phased roadmap extracted directly from the reference site.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="tactile-btn inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-elevated)] px-3.5 py-2 font-mono-tech text-xs font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedSpec ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--green-3)]" />
                  <span>Copied Spec</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Markdown</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="tactile-btn inline-flex items-center gap-1.5 rounded-lg bg-[var(--green)] px-3.5 py-2 font-mono-tech text-xs font-bold text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export .md</span>
            </button>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Blueprint specification sections"
          className="mt-5 flex flex-wrap items-center gap-2 border-b border-[var(--line-soft)] pb-4"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3.5 py-2 font-mono-tech text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--green)] text-[var(--ink)] border-[1.4px] border-[var(--ink)] shadow-[1.5px_2px_0_var(--drop)]'
                    : 'bg-[var(--surface-elevated)] text-[var(--muted)] border border-[var(--line)] hover:text-[var(--ink)] hover:border-[var(--line-strong)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: Reference Crawl */}
        {activeTab === 'crawl' && (
          <div className="mt-6 space-y-6 animate-value-in">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                  Reference Architecture
                </div>
                <div className="font-mono-tech text-lg font-bold text-[var(--ink)] mt-1">
                  9 Modules · 40 Lessons
                </div>
                <p className="text-xs text-[var(--ink-2)] mt-1.5 leading-relaxed">
                  {REFERENCE_SITE_META.routingModel}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                  Topbar Modes Audited
                </div>
                <div className="font-mono-tech text-lg font-bold text-[var(--ink)] mt-1">
                  1 Live · 3 Stubbed
                </div>
                <p className="text-xs text-[var(--ink-2)] mt-1.5 leading-relaxed">
                  Learn is fully interactive; Practice, Design Lab, and Cheatsheets trigger a coming-soon toast on the reference site (upgraded to live tools here).
                </p>
              </div>
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                  Responsive Shell Modes
                </div>
                <div className="font-mono-tech text-lg font-bold text-[var(--ink)] mt-1">
                  desktop · tablet · stack
                </div>
                <p className="text-xs text-[var(--ink-2)] mt-1.5 leading-relaxed">
                  Adapts via root data-layout attribute from 3-column workbench to drawer + stacked mobile guide with bottom fixed controls.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                  Documented Interactions & Controls
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-[var(--ink-2)]">
                  {REFERENCE_SITE_META.interactions.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="font-mono-tech text-xs font-bold text-[var(--muted)] mt-0.5">
                        0{i + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                  All Crawled Modules & Routes (40 Lessons)
                </h2>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left border-collapse font-mono-tech text-xs">
                    <thead>
                      <tr className="border-b border-[var(--line)] text-[var(--muted)]">
                        <th className="py-2 pr-3">Module</th>
                        <th className="py-2 pr-3">Count</th>
                        <th className="py-2">Sample Hash Routes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line-soft)]">
                      {REFERENCE_MODULES.map((m) => (
                        <tr key={m.number}>
                          <td className="py-2 pr-3 font-semibold text-[var(--ink)] whitespace-nowrap">
                            {m.number}. {m.title}
                          </td>
                          <td className="py-2 pr-3 text-[var(--muted)]">
                            {m.lessonCount}
                          </td>
                          <td className="py-2 text-[var(--ink-2)]">
                            {m.routes.slice(0, 3).join(', ')}
                            {m.routes.length > 3 ? ` (+${m.routes.length - 3})` : ''}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Visual System */}
        {activeTab === 'visual' && (
          <div className="mt-6 space-y-6 animate-value-in">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                Extracted Light & Dark Palette Tokens
              </h2>
              <p className="text-sm text-[var(--muted)] mt-1">
                Warm drafting-paper light polarity paired with espresso dark polarity, inked borders, and 1.5px 2.5px hard offset pop-shadows.
              </p>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {VISUAL_TOKENS.map((t) => (
                  <div
                    key={t.token}
                    className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-3"
                  >
                    <div className="flex items-center gap-2 mb-2.5">
                      <span
                        className="h-8 flex-1 rounded-md border border-[var(--ink)]/30"
                        style={{ backgroundColor: t.light }}
                        title={`Light: ${t.light}`}
                      />
                      <span
                        className="h-8 flex-1 rounded-md border border-[var(--ink)]/30"
                        style={{ backgroundColor: t.dark }}
                        title={`Dark: ${t.dark}`}
                      />
                    </div>
                    <div className="font-mono-tech text-xs font-bold text-[var(--ink)]">
                      {t.token}
                    </div>
                    <div className="font-mono-tech text-[10.5px] text-[var(--muted)] mt-0.5">
                      {t.light} / {t.dark}
                    </div>
                    <p className="text-xs text-[var(--ink-2)] mt-1.5 leading-snug">
                      {t.usage}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                    Extracted Keyframe Animations
                  </h2>
                  <button
                    type="button"
                    onClick={() => setAnimPreviewTick((n) => n + 1)}
                    className="tactile-btn inline-flex items-center gap-1.5 rounded-lg bg-[var(--sheet)] px-2.5 py-1 font-mono-tech text-xs font-semibold text-[var(--ink)] cursor-pointer"
                  >
                    <Play className="h-3 w-3" />
                    <span>Trigger preview</span>
                  </button>
                </div>
                <div className="mt-3 space-y-2.5">
                  {EXTRACTED_KEYFRAMES.map((kf) => (
                    <div
                      key={`${kf.name}-${animPreviewTick}`}
                      className={`rounded-lg border border-[var(--line)] bg-[var(--sheet)] p-3 ${
                        kf.name === 'chip-flash' && animPreviewTick > 0
                          ? 'animate-chip-flash'
                          : kf.name === 'value-in' && animPreviewTick > 0
                            ? 'animate-value-in'
                            : kf.name === 'guide-in' && animPreviewTick > 0
                              ? 'animate-guide-in'
                              : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono-tech text-xs">
                        <span className="font-bold text-[var(--ink)]">
                          @keyframes {kf.name}
                        </span>
                        <span className="text-[var(--muted)]">{kf.trigger}</span>
                      </div>
                      <p className="text-xs text-[var(--ink-2)] mt-1">{kf.behavior}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4 space-y-4">
                <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                  Typography & Elevation Geometry
                </h2>
                <div className="space-y-3">
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--sheet)] p-3.5">
                    <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                      Display Headings · Bricolage Grotesque 700–800
                    </div>
                    <div className="font-display text-2xl font-extrabold text-[var(--ink)] mt-1">
                      How an AI Request Flows Through AINEB
                    </div>
                  </div>
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--sheet)] p-3.5">
                    <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                      Body Prose · Plus Jakarta Sans 400–600 (14–16px, 1.6 lh)
                    </div>
                    <p className="text-sm text-[var(--ink-2)] mt-1 leading-relaxed">
                      Every AI request is both a network call and an economic event. Costorah AINEB normalizes vendor token dialects in real time without adding inference latency.
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--sheet)] p-3.5">
                    <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                      Telemetry, Code & Diagrams · JetBrains Mono (tabular-nums)
                    </div>
                    <div className="font-mono-tech text-sm font-bold text-[var(--ink)] mt-1">
                      INGEST: 0 ms · TOKENS: 18,240 · COST: $0.0842 · CI: ±4.1%
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: AINEB Mapping & Sitemap */}
        {activeTab === 'mapping' && (
          <div className="mt-6 space-y-6 animate-value-in">
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4 overflow-x-auto">
              <h2 className="font-display text-lg font-bold text-[var(--ink)] mb-3">
                Reference Pattern → Costorah AINEB Translation Matrix
              </h2>
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] font-mono-tech text-xs text-[var(--muted)]">
                    <th className="py-2.5 pr-4">Reference Pattern</th>
                    <th className="py-2.5 pr-4">AINEB Equivalent</th>
                    <th className="py-2.5">Drafted Copy / HUD Mapping</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)]">
                  {PATTERN_MAPPINGS.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-3 pr-4 align-top">
                        <div className="font-semibold text-[var(--ink)]">
                          {row.referencePattern}
                        </div>
                        <div className="text-xs text-[var(--muted)] mt-0.5">
                          {row.referencePurpose}
                        </div>
                      </td>
                      <td className="py-3 pr-4 align-top font-medium text-[var(--ink)]">
                        {row.ainebEquivalent}
                      </td>
                      <td className="py-3 align-top font-mono-tech text-xs text-[var(--ink-2)]">
                        {row.copyExample}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
              <h2 className="font-display text-lg font-bold text-[var(--ink)] mb-3">
                Costorah AINEB Sitemap & Drafted Curriculum Copy
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {COURSE_MODULES.map((mod) => (
                  <div
                    key={mod.id}
                    className="rounded-lg border border-[var(--line)] bg-[var(--sheet)] p-3.5"
                  >
                    <div className="font-mono-tech text-xs font-bold text-[var(--ink)]">
                      {mod.number}. {mod.title}
                    </div>
                    <ul className="mt-2.5 space-y-2">
                      {mod.lessons.map((l) => (
                        <li key={l.slug} className="text-xs">
                          <div className="font-semibold text-[var(--ink)]">
                            {l.title}
                          </div>
                          <div className="font-mono-tech text-[10.5px] text-[var(--muted)]">
                            #/{l.slug}/1 · {l.steps.length} steps · {l.level}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Build Spec & Roadmap */}
        {activeTab === 'roadmap' && (
          <div className="mt-6 space-y-6 animate-value-in">
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
              <h2 className="font-display text-lg font-bold text-[var(--ink)] mb-3">
                Implementation Stack & Architecture Spec
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {IMPLEMENTATION_STACK.map((item) => (
                  <div
                    key={item.layer}
                    className="rounded-lg border border-[var(--line)] bg-[var(--sheet)] p-3.5"
                  >
                    <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                      {item.layer}
                    </div>
                    <div className="font-mono-tech text-sm font-bold text-[var(--ink)] mt-1">
                      {item.choice}
                    </div>
                    <p className="text-xs text-[var(--ink-2)] mt-1.5 leading-relaxed">
                      {item.rationale}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink)] mb-3">
                Prioritized Delivery Roadmap
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {PRIORITIZED_ROADMAP.map((item) => (
                  <div
                    key={item.phase}
                    className="rounded-xl border border-[var(--line-strong)] bg-[var(--surface-elevated)] p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="font-mono-tech text-xs font-bold text-[var(--rust)]">
                        {item.phase}
                      </div>
                      <h3 className="font-display text-base font-bold text-[var(--ink)] mt-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[var(--ink-2)] mt-2 leading-relaxed">
                        {item.scope}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[var(--line-soft)] font-mono-tech text-[11px] text-[var(--muted)]">
                      <strong className="text-[var(--ink)]">Done when:</strong>{' '}
                      {item.acceptance}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
