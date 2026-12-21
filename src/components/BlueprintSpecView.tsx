import React, { useState } from 'react';
import { AlertTriangle, Check, Copy, Download, Play } from 'lucide-react';
import {
  BIVALVE_COMPARISON,
  EXTRACTED_KEYFRAMES,
  HONESTY_RULES,
  IMP_VERDICTS,
  NOT_PROVEN_ITEMS,
  PRIORITIZED_ROADMAP,
  V2_MILESTONES,
  V2_OPEN_QUESTIONS,
  VERIFIED_EVIDENCE_SUITES,
  VISUAL_TOKENS,
  generateBlueprintMarkdown,
} from '../data/blueprintData';
import { COURSE_MODULES } from '../data/courseData';
import { renderInlineRichText } from './InlineText';

export type BlueprintTab = 'evidence' | 'visual' | 'mapping' | 'roadmap';

interface BlueprintSpecViewProps {
  initialTab?: BlueprintTab;
}

export const BlueprintSpecView: React.FC<BlueprintSpecViewProps> = ({
  initialTab = 'evidence',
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
    a.download = 'costorah-aineb-evidence-and-spec.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ id: BlueprintTab; label: string }> = [
    { id: 'evidence', label: '01. Verified Evidence (Phases 7–33 + v2)' },
    { id: 'mapping', label: '02. Bivalve vs. AINEB & Sitemap' },
    { id: 'roadmap', label: '03. v2 Projects (M1–M7) & P0–P2 Roadmap' },
    { id: 'visual', label: '04. Drafting-Paper System' },
  ];

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-5 lg:px-6 lg:py-6">
      <div className="sheet-surface rounded-2xl p-5 sm:p-6">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
          <div>
            <div className="font-mono-tech text-xs text-[var(--muted)]">
              Engineering Audit · Repo: muhammedimrans/Costorah_AINEB (Phases 1–33 + v2 M1–M7 · main aaf4776, 21 Dec 2026)
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink)] mt-1 text-balance">
              Costorah AINEB Evidence Matrix &amp; Architecture Spec
            </h1>
            <p className="text-sm text-[var(--muted)] mt-1 max-w-3xl">
              {renderInlineRichText(
                'Every verified Phases 7–33 measurement plus **Costorah v2: Projects** (M1–M7 merged to `main` by PR #30, Google Cloud lab 54/54), real multi-zone GCP VMs (4,315 req/s ILB, 56/56 Raft+FROST, 26/26 WAN), Kernel C6, GKE Tetragon 1.8.0, OpenSSL 3.5.10 PQ, Google+SPIRE, OPA AuthZEN, Envoy 1.31.0, Meta Llama Prompt Guard 2, Cloudflare-Tunnel & phone-ready Console, and remaining open items.'
              )}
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
          aria-label="Evidence and specification sections"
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

        {/* TAB 1: Verified Evidence (Phases 7-19) + Not Proven */}
        {activeTab === 'evidence' && (
          <div className="mt-6 space-y-6 animate-value-in">
            {/* Headline KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                  Phase 22 Multi-Zone GCP HA
                </div>
                <div className="font-mono-tech text-xl font-bold text-[var(--ink)] mt-1">
                  4,315 req/s · 10 ms
                </div>
                <p className="text-xs text-[var(--ink-2)] mt-1">
                  2-GW GCP ILB (0.005% drain), 3-zone Raft+FROST 56/56 (6.3 s sysrq crash), US↔Mumbai WAN 26/26.
                </p>
              </div>
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                  Kernel C6, GKE &amp; OpenSSL PQ
                </div>
                <div className="font-mono-tech text-xl font-bold text-[var(--ink)] mt-1">
                  21/21 · 14/14 · 18/18
                </div>
                <p className="text-xs text-[var(--ink-2)] mt-1">
                  Dual-stack eBPF C5/C6 bypasses blocked, GKE 1.36 Tetragon SIGKILL (0 overhead), OpenSSL 3.5.10 PQ TLS.
                </p>
              </div>
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                  Live Integrations &amp; Console
                </div>
                <div className="font-mono-tech text-xl font-bold text-[var(--ink)] mt-1">
                  14 · 13 · 9 · 8
                </div>
                <p className="text-xs text-[var(--ink-2)] mt-1">
                  OPA v1.23.2 (14), Envoy 1.31 (13), Llama PG2 (9, 0% FP), Google+SPIRE (8) &amp; 14-screen Console.
                </p>
              </div>
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                  Core Mutations &amp; Fuzz Proof
                </div>
                <div className="font-mono-tech text-xl font-bold text-[var(--green-3)] mt-1">
                  380 / 382 · 2.4M
                </div>
                <p className="text-xs text-[var(--ink-2)] mt-1">
                  376/378 reproduce.sh + 4/4 kernel mutants killed, 12×200k fuzz (0 panics), 21/21 signed releases.
                </p>
              </div>
            </div>

            {/* IMP-01 to IMP-06 Evidence-Based Verdicts */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4 overflow-x-auto">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                    Improvement Plan Rewritten With Evidence (IMP-01 to IMP-06)
                  </h2>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    Replaces unverified &ldquo;Lab Regression Test: PASS&rdquo; badges with what was actually built and measured on Linux 6.18.
                  </p>
                </div>
                <span className="font-mono-tech text-[11px] text-[var(--muted)] shrink-0">
                  Linux 6.12/6.18 · Multi-Zone GCP &amp; GKE
                </span>
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--line)] font-mono-tech text-[var(--muted)]">
                    <th className="py-2.5 pr-3">ID</th>
                    <th className="py-2.5 pr-3">Original Plan Claim</th>
                    <th className="py-2.5 pr-3">Verdict</th>
                    <th className="py-2.5">Measured Evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)]">
                  {IMP_VERDICTS.map((imp) => (
                    <tr key={imp.id}>
                      <td className="py-3 pr-3 align-top font-mono-tech font-bold text-[var(--ink)] whitespace-nowrap">
                        {imp.id}
                      </td>
                      <td className="py-3 pr-3 align-top text-[var(--ink-2)] leading-relaxed">
                        {imp.claim}
                      </td>
                      <td className="py-3 pr-3 align-top whitespace-nowrap">
                        <span
                          className={`font-mono-tech text-[11px] font-bold ${
                            imp.verdictTone === 'positive'
                              ? 'text-[var(--green-3)]'
                              : imp.verdictTone === 'warning'
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-[var(--ink)]'
                          }`}
                        >
                          {imp.verdict}
                        </span>
                      </td>
                      <td className="py-3 align-top text-[var(--ink)] leading-relaxed">
                        {imp.evidence}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* 3 Rules to Keep It Honest */}
              <div className="mt-4 pt-4 border-t border-[var(--line-soft)] grid grid-cols-1 md:grid-cols-3 gap-3">
                {HONESTY_RULES.map((rule) => (
                  <div
                    key={rule.number}
                    className="rounded-lg border border-[var(--line)] bg-[var(--sheet)] p-3"
                  >
                    <div className="font-mono-tech text-[11px] font-bold text-[var(--ink)]">
                      Rule {rule.number} · {rule.title}
                    </div>
                    <p className="text-xs text-[var(--ink-2)] mt-1 leading-snug">
                      {rule.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Verified Suites Table */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4 overflow-x-auto">
              <h2 className="font-display text-lg font-bold text-[var(--ink)] mb-3">
                Measured Engineering Suites &amp; Evidence Classes
              </h2>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--line)] font-mono-tech text-[var(--muted)]">
                    <th className="py-2.5 pr-3">Phase</th>
                    <th className="py-2.5 pr-3">Artifact</th>
                    <th className="py-2.5 pr-3">Class</th>
                    <th className="py-2.5 pr-3">Verified Numbers</th>
                    <th className="py-2.5">Scope / Caveat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)]">
                  {VERIFIED_EVIDENCE_SUITES.map((row) => (
                    <tr key={row.artifact}>
                      <td className="py-3 pr-3 align-top font-mono-tech font-bold text-[var(--ink)] whitespace-nowrap">
                        {row.phase}
                      </td>
                      <td className="py-3 pr-3 align-top font-mono-tech text-[var(--ink)]">
                        {row.artifact}
                        <div className="font-sans text-[11.5px] text-[var(--muted)] mt-0.5">
                          {renderInlineRichText(row.scope)}
                        </div>
                      </td>
                      <td className="py-3 pr-3 align-top whitespace-nowrap">
                        <span
                          className={`font-mono-tech text-[11px] font-bold ${
                            row.evidenceClass === 'DEMONSTRATED'
                              ? 'text-[var(--green-3)]'
                              : row.evidenceClass === 'INFERRED'
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-[var(--rust)]'
                          }`}
                        >
                          {row.evidenceClass}
                        </span>
                      </td>
                      <td className="py-3 pr-3 align-top text-[var(--ink)] leading-relaxed">
                        {renderInlineRichText(row.verifiedNumbers)}
                      </td>
                      <td className="py-3 align-top text-[var(--ink-2)] leading-relaxed">
                        {renderInlineRichText(row.caveat)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Honest Limitations: What Is NOT Proven */}
            <div className="rounded-xl border border-[var(--rust)]/50 bg-[var(--rose-soft)] p-5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 text-[var(--rust)] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                    Remaining Open Items (As of 21 December 2026, After Phases 22–33)
                  </h2>
                  <p className="text-xs text-[var(--ink-2)] mt-1">
                    {renderInlineRichText(
                      'Phase 22 verified multi-zone GCP, US↔Mumbai WAN, Redis failover, GCP ILB, dual-stack C6, OpenSSL 3.5 PQ, GKE Tetragon, Google OIDC + SPIRE, OPA AuthZEN, Envoy 1.31, and Prompt Guard 2; Phases 23–33 added live Entra ID, passkey approvals, revocation on change, Redis TLS, streaming, KMS support (stand-ins) and an internal security audit. The items below are still open.'
                    )}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                {NOT_PROVEN_ITEMS.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] p-3.5"
                  >
                    <div className="font-mono-tech text-xs font-bold text-[var(--rust)]">
                      {item.id} · {renderInlineRichText(item.area)}
                    </div>
                    <p className="text-xs text-[var(--ink-2)] mt-1 leading-relaxed">
                      {renderInlineRichText(item.gap)}
                    </p>
                    <div className="mt-2 pt-2 border-t border-[var(--line-soft)] font-mono-tech text-[11px] text-[var(--ink)]">
                      <span className="text-[var(--muted)]">Next:</span>{' '}
                      {renderInlineRichText(item.nextStep)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Bivalve vs. AINEB & Curriculum Sitemap */}
        {activeTab === 'mapping' && (
          <div className="mt-6 space-y-6 animate-value-in">
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4 overflow-x-auto">
              <h2 className="font-display text-lg font-bold text-[var(--ink)] mb-3">
                Bivalve (&ldquo;What the Agent Reads&rdquo;) vs. Costorah AINEB (&ldquo;Where the Agent Can Go&rdquo;)
              </h2>
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] font-mono-tech text-xs text-[var(--muted)]">
                    <th className="py-2.5 pr-4">Dimension</th>
                    <th className="py-2.5 pr-4">Bivalve (Content Classifier)</th>
                    <th className="py-2.5">Costorah AINEB (Deterministic Containment)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)]">
                  {BIVALVE_COMPARISON.map((row) => (
                    <tr key={row.dimension}>
                      <td className="py-3 pr-4 align-top font-semibold text-[var(--ink)] whitespace-nowrap">
                        {row.dimension}
                      </td>
                      <td className="py-3 pr-4 align-top text-xs text-[var(--muted)] leading-relaxed">
                        {renderInlineRichText(row.bivalve)}
                      </td>
                      <td className="py-3 align-top text-xs text-[var(--ink)] leading-relaxed">
                        {renderInlineRichText(row.aineb)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
              <h2 className="font-display text-lg font-bold text-[var(--ink)] mb-3">
                Costorah AINEB Interactive Curriculum Sitemap ({COURSE_MODULES.length} Modules · {COURSE_MODULES.reduce((acc, m) => acc + m.lessons.length, 0)} Lessons)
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

        {/* TAB 3: Costorah v2 Projects (M1–M7) & P0-P2 Roadmap */}
        {activeTab === 'roadmap' && (
          <div className="mt-6 space-y-6 animate-value-in">
            {/* Costorah v2: Projects Milestones (M1–M7) */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4 overflow-x-auto">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-3">
                <div>
                  <div className="font-mono-tech text-[11px] font-semibold text-[var(--muted)]">
                    Shipped Feature · Merged to main (PR #30, 12 Dec) · Design: docs/design/v2-projects.md
                  </div>
                  <h2 className="font-display text-lg font-bold text-[var(--ink)] mt-0.5">
                    Costorah v2: Projects Milestones (M1–M7 Done · Google Cloud Lab 54/54)
                  </h2>
                </div>
                <span className="font-mono-tech text-[11px] font-bold text-[var(--green-3)] shrink-0">
                  M1–M7 DONE · on main
                </span>
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--line)] font-mono-tech text-[var(--muted)]">
                    <th className="py-2.5 pr-3">Milestone</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 pr-3">Engineering Scope</th>
                    <th className="py-2.5">Done When</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)]">
                  {V2_MILESTONES.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 pr-3 align-top font-mono-tech font-bold text-[var(--ink)] whitespace-nowrap">
                        {m.id}
                      </td>
                      <td className="py-3 pr-3 align-top whitespace-nowrap">
                        <span
                          className={`font-mono-tech text-[11px] font-bold ${
                            m.status === 'DONE'
                              ? 'text-[var(--green-3)]'
                              : 'text-[var(--muted)]'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="py-3 pr-3 align-top text-[var(--ink)] leading-relaxed">
                        {renderInlineRichText(m.scope)}
                      </td>
                      <td className="py-3 align-top text-[var(--ink-2)] leading-relaxed">
                        {renderInlineRichText(m.doneWhen)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* 6 Open Design Questions for Khan */}
              <div className="mt-4 pt-4 border-t border-[var(--line-soft)]">
                <div className="font-mono-tech text-[11px] font-bold text-[var(--ink)] mb-2.5">
                  Costorah v2 Open Questions (Using Design Defaults Until Decided)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {V2_OPEN_QUESTIONS.map((q) => (
                    <div
                      key={q.number}
                      className="rounded-lg border border-[var(--line)] bg-[var(--sheet)] p-3"
                    >
                      <div className="font-mono-tech text-[11px] font-bold text-[var(--ink)]">
                        {q.number} · {q.topic}
                      </div>
                      <p className="text-xs text-[var(--ink-2)] mt-1 leading-snug">
                        {renderInlineRichText(q.question)}
                      </p>
                      <div className="mt-1.5 font-mono-tech text-[10.5px] text-[var(--muted)]">
                        Default: {renderInlineRichText(q.currentDefault)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4 overflow-x-auto">
              <h2 className="font-display text-lg font-bold text-[var(--ink)] mb-3">
                Prioritized Features Beyond Bivalve (P0 / P1 / P2)
              </h2>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--line)] font-mono-tech text-[var(--muted)]">
                    <th className="py-2.5 pr-3">Priority</th>
                    <th className="py-2.5 pr-3">Feature</th>
                    <th className="py-2.5 pr-3">Why It Beats Bivalve</th>
                    <th className="py-2.5 pr-3">Effort</th>
                    <th className="py-2.5">Current Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)]">
                  {PRIORITIZED_ROADMAP.map((item) => (
                    <tr key={item.priority}>
                      <td className="py-3 pr-3 align-top font-mono-tech font-bold text-[var(--rust)] whitespace-nowrap">
                        {item.priority}
                      </td>
                      <td className="py-3 pr-3 align-top font-semibold text-[var(--ink)]">
                        {item.feature}
                      </td>
                      <td className="py-3 pr-3 align-top text-[var(--ink-2)] leading-relaxed">
                        {item.whyItBeatsBivalve}
                      </td>
                      <td className="py-3 pr-3 align-top font-mono-tech text-[var(--muted)] whitespace-nowrap">
                        {item.effort}
                      </td>
                      <td className="py-3 align-top font-mono-tech text-[var(--ink)]">
                        {item.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                <h3 className="font-display text-base font-bold text-[var(--ink)]">
                  Explicit Threat Model Coverage
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--ink-2)] leading-relaxed">
                  <li>• Confused-deputy &amp; lethal-trifecta exfiltration over permitted APIs (P0-1 Taint/IFC)</li>
                  <li>• Token delegation swap T14 &amp; cross-gateway PoP replay T16 (Phase 7/7b)</li>
                  <li>• Envoy silent fail-open &amp; missing `clear_route_cache` (Phase 6B `direct_response: 403`)</li>
                  <li>• UDP / QUIC / IPv6 / pre-confinement inherited socket kernel bypasses (Phase 9 C4)</li>
                  <li>• MCP tool rug-pulls &amp; TOCTOU approvals (P1-6 pinning + taint-bound approvals)</li>
                  <li>• Threat-feed poisoning &amp; LLM-judge injection (P2-11 OPRF/PSI k-of-n, no LLM in hot path)</li>
                </ul>
              </div>
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                <h3 className="font-display text-base font-bold text-[var(--ink)]">
                  Target Production Evaluation Plan
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--ink-2)] leading-relaxed">
                  <li>• <strong>Benchmark</strong>: AgentDojo indirect prompt-injection &amp; exfiltration suite</li>
                  <li>• <strong>Attack Success Rate (ASR)</strong>: Measured with classifiers OFF (pure containment baseline) vs. ON</li>
                  <li>• <strong>False-Positive Rate (FPR)</strong>: Step-up interruption rate on benign enterprise MCP workflows</li>
                  <li>• <strong>p99 Gateway Latency</strong>: End-to-end Envoy `ext_authz` + `ext_proc` + Redis NX + eBPF overhead</li>
                  <li>• <strong>Regression Gate</strong>: Full mutation suite extended to the unified Rust + `aya` binary</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Visual System (Preserved from designed-to-scale.vercel.app reference) */}
        {activeTab === 'visual' && (
          <div className="mt-6 space-y-6 animate-value-in">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                Warm Drafting-Paper Visual System (Reference: designed-to-scale.vercel.app)
              </h2>
              <p className="text-sm text-[var(--muted)] mt-1">
                Light drafting-paper &amp; dark espresso polarity, inked borders, tactile offset pop-shadows, and CSS offset-path isometric pipelines.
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
                        style={{ backgroundColor: t.light.split(' / ')[0] }}
                        title={`Light: ${t.light}`}
                      />
                      <span
                        className="h-8 flex-1 rounded-md border border-[var(--ink)]/30"
                        style={{ backgroundColor: t.dark.split(' / ')[0] }}
                        title={`Dark: ${t.dark}`}
                      />
                    </div>
                    <div className="font-mono-tech text-xs font-bold text-[var(--ink)]">
                      {t.token}
                    </div>
                    <div className="font-mono-tech text-[10.5px] text-[var(--muted)] mt-0.5">
                      {t.light}
                    </div>
                    <p className="text-xs text-[var(--ink-2)] mt-1.5 leading-snug">
                      {t.usage}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                  Keyframe Motion Primitives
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
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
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
          </div>
        )}
      </div>
    </div>
  );
};
