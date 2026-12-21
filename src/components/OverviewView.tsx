import React, { useMemo, useState } from 'react';
import { ArrowRight, FlaskConical, ShieldCheck } from 'lucide-react';
import type { CourseModule, ReadingMode } from '../types/aineb';
import {
  OVERVIEW_COPY,
  OVERVIEW_HOW_STEPS,
  OVERVIEW_THREATS,
  OVERVIEW_USE_CASES,
  getOverviewStageData,
} from '../data/overviewData';
import { EASY_MODULE_SUMMARIES } from '../data/easyModeData';
import { IsometricStage } from './IsometricStage';
import { ReadingModeToggle } from './ReadingModeToggle';
import { renderInlineRichText } from './InlineText';

interface OverviewViewProps {
  modules: CourseModule[];
  readingMode: ReadingMode;
  onChangeReadingMode: (mode: ReadingMode) => void;
  onStartLesson: (slug: string) => void;
  onOpenLab: () => void;
  onOpenConsole: () => void;
  onOpenEvidence: () => void;
  isDark: boolean;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  modules,
  readingMode,
  onChangeReadingMode,
  onStartLesson,
  onOpenLab,
  onOpenConsole,
  onOpenEvidence,
  isDark,
}) => {
  const [paused, setPaused] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  const copy = OVERVIEW_COPY[readingMode];
  const stageData = useMemo(() => getOverviewStageData(readingMode), [readingMode]);
  const firstLessonSlug = modules[0]?.lessons[0]?.slug ?? 'why-containment-beats-detection';

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-5 lg:px-6 lg:py-6">
      <div className="sheet-surface rounded-2xl p-5 sm:p-7 space-y-10">
        {/* SECTION 1: Hero + Reading Mode Switcher + Live Big-Picture Isometric Stage */}
        <section aria-labelledby="overview-hero-heading">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--line)]">
            <div className="font-mono-tech text-xs text-[var(--muted)]">
              {copy.kicker}
            </div>
            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <span className="font-mono-tech text-[11px] text-[var(--muted)] hidden md:inline">
                Reading level:
              </span>
              <ReadingModeToggle
                readingMode={readingMode}
                onChange={(m) => {
                  onChangeReadingMode(m);
                  setReplayKey((k) => k + 1);
                }}
              />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 xl:grid-cols-[0.95fr_1.05fr] gap-6 items-stretch">
            {/* Left Editorial Intro */}
            <div className="flex flex-col justify-between gap-5">
              <div>
                <h1
                  id="overview-hero-heading"
                  className="font-display text-3xl sm:text-[38px] font-extrabold tracking-tight text-[var(--ink)] leading-[1.12] text-balance"
                >
                  {copy.headline}
                </h1>
                <p className="mt-4 text-[15px] leading-relaxed text-[var(--ink-2)] max-w-2xl">
                  {renderInlineRichText(copy.lead)}
                </p>

                {/* Mental Model / Analogy Note */}
                <div
                  className={`mt-5 rounded-xl border p-4 ${
                    readingMode === 'easy'
                      ? 'bg-[var(--green-tile)] border-[var(--green-tile-line)]'
                      : 'bg-[var(--violet-tile)] border-[var(--violet-tile-line)]'
                  }`}
                >
                  <div className="font-mono-tech text-[11.5px] font-bold text-[var(--ink)]">
                    {copy.analogyTitle}
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-2)]">
                    {renderInlineRichText(copy.analogyBody)}
                  </p>
                </div>
              </div>

              {/* Primary + Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onStartLesson(firstLessonSlug)}
                  className="tactile-btn inline-flex items-center gap-2 rounded-lg bg-[var(--green)] px-4 py-2.5 font-mono-tech text-xs font-bold text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{copy.ctaPrimary}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onOpenLab}
                  className="tactile-btn inline-flex items-center gap-2 rounded-lg bg-[var(--surface-elevated)] px-4 py-2.5 font-mono-tech text-xs font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.ctaSecondary}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenConsole}
                  className="font-mono-tech text-xs font-semibold text-[var(--ink)] hover:underline underline-offset-4 px-1 py-1.5 whitespace-nowrap cursor-pointer"
                >
                  See real Console UI
                </button>
                <span aria-hidden="true" className="text-[var(--muted)] text-xs">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onOpenEvidence}
                  className="font-mono-tech text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] underline underline-offset-4 px-1 py-1.5 whitespace-nowrap cursor-pointer"
                >
                  Inspect Phases 7–33 & v2 evidence
                </button>
              </div>
            </div>

            {/* Right Live Isometric Big-Picture Diagram */}
            <div className="flex flex-col min-w-0">
              <IsometricStage
                metrics={stageData.metrics}
                nodes={stageData.nodes}
                edges={stageData.edges}
                legend={stageData.legend}
                paused={paused}
                replayKey={replayKey}
                onReplay={() => setReplayKey((k) => k + 1)}
                onTogglePause={() => setPaused((p) => !p)}
                isDark={isDark}
                stepKey={`overview-${readingMode}`}
              />
            </div>
          </div>
        </section>

        {/* SECTION 2: What We Are Building & Why We Are Building It */}
        <section
          aria-label="What and why"
          className="pt-8 border-t border-[var(--line)] grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-5">
            <div className="font-mono-tech text-[11px] font-semibold text-[var(--muted)]">
              01 · The Mission
            </div>
            <h2 className="font-display text-xl font-bold text-[var(--ink)] mt-1">
              {copy.whatTitle}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-2)]">
              {renderInlineRichText(copy.whatBody)}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-5">
            <div className="font-mono-tech text-[11px] font-semibold text-[var(--muted)]">
              02 · The Problem We Solve
            </div>
            <h2 className="font-display text-xl font-bold text-[var(--ink)] mt-1">
              {copy.whyTitle}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-2)]">
              {renderInlineRichText(copy.whyBody)}
            </p>
          </div>
        </section>

        {/* SECTION 3: What Security Threats It Protects Against */}
        <section aria-labelledby="overview-threats-heading" className="pt-8 border-t border-[var(--line)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="font-mono-tech text-[11px] font-semibold text-[var(--muted)]">
                03 · Security Coverage
              </div>
              <h2
                id="overview-threats-heading"
                className="font-display text-2xl font-bold text-[var(--ink)] mt-1 text-balance"
              >
                What Costorah AINEB protects against
              </h2>
            </div>
            <span className="font-mono-tech text-xs text-[var(--muted)]">
              6 threat classes · Phases 1–33 + Costorah v2 Projects
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {OVERVIEW_THREATS.map((threat) => (
              <div
                key={threat.id}
                className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <h3 className="font-display text-base font-bold text-[var(--ink)]">
                    {threat.title}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-2)]">
                    {renderInlineRichText(
                      readingMode === 'easy' ? threat.easySummary : threat.techSummary
                    )}
                  </p>
                </div>
                <div className="pt-2.5 border-t border-[var(--line-soft)] flex items-start gap-1.5 font-mono-tech text-[11.5px] font-semibold text-[var(--green-3)]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{threat.defense}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 4: Where It Can Be Used & How It Works Step-by-Step */}
        <section
          aria-label="Where and how to use Costorah AINEB"
          className="pt-8 border-t border-[var(--line)] grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-8"
        >
          {/* Where it can be used */}
          <div>
            <div className="font-mono-tech text-[11px] font-semibold text-[var(--muted)]">
              04 · Real-World Deployments
            </div>
            <h2 className="font-display text-2xl font-bold text-[var(--ink)] mt-1">
              Where it can be used
            </h2>
            <p className="mt-1.5 text-sm text-[var(--muted)]">
              Anywhere an AI agent reads outside content while holding access to internal data or external tools.
            </p>

            <div className="mt-4 space-y-3">
              {OVERVIEW_USE_CASES.map((uc) => (
                <div
                  key={uc.id}
                  className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-[15px] font-bold text-[var(--ink)]">
                      {uc.sector}
                    </h3>
                    <span className="font-mono-tech text-[11px] text-[var(--muted)]">
                      {uc.exampleRule}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-2)]">
                    {renderInlineRichText(
                      readingMode === 'easy' ? uc.easyDescription : uc.techDescription
                    )}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* How it is used */}
          <div>
            <div className="font-mono-tech text-[11px] font-semibold text-[var(--muted)]">
              05 · Practical Rollout
            </div>
            <h2 className="font-display text-2xl font-bold text-[var(--ink)] mt-1">
              How it is used in 4 steps
            </h2>
            <p className="mt-1.5 text-sm text-[var(--muted)]">
              How a team puts Costorah AINEB in front of an AI agent from day one.
            </p>

            <ol className="mt-4 space-y-3">
              {OVERVIEW_HOW_STEPS.map((step) => (
                <li
                  key={step.number}
                  className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4 flex items-start gap-3.5"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--ink)] bg-[var(--green)] font-mono-tech text-xs font-bold text-[var(--ink)]">
                    {step.number}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-[15px] font-bold text-[var(--ink)]">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--ink-2)]">
                      {renderInlineRichText(
                        readingMode === 'easy' ? step.easyDetail : step.techDetail
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* SECTION 5: Interactive Course Roadmap (01 -> 06) */}
        <section aria-labelledby="overview-path-heading" className="pt-8 border-t border-[var(--line)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="font-mono-tech text-[11px] font-semibold text-[var(--muted)]">
                06 · Step-by-Step Interactive Guide
              </div>
              <h2
                id="overview-path-heading"
                className="font-display text-2xl font-bold text-[var(--ink)] mt-1"
              >
                Explore the 01–10 architecture modules
              </h2>
            </div>
            <span className="font-mono-tech text-xs text-[var(--muted)]">
              {modules.length} modules · {modules.reduce((acc, m) => acc + m.lessons.length, 0)} interactive lessons · Easy &amp; Technical modes
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modules.map((mod) => {
              const summary = EASY_MODULE_SUMMARIES[mod.id];
              const firstLesson = mod.lessons[0];
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => firstLesson && onStartLesson(firstLesson.slug)}
                  className="text-left rounded-xl border border-[var(--line-strong)] bg-[var(--surface-elevated)] p-4 hover:border-[var(--ink)] transition-all flex flex-col justify-between gap-3 cursor-pointer group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono-tech text-xs">
                      <span className="font-bold text-[var(--ink)]">
                        {mod.number}. {mod.title}
                      </span>
                      <span className="text-[var(--muted)] shrink-0">
                        {mod.lessons.length} lessons
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-[var(--ink-2)]">
                      {readingMode === 'easy'
                        ? summary?.easyBlurb
                        : summary?.techBlurb}
                    </p>
                  </div>
                  <div className="pt-2.5 border-t border-[var(--line-soft)] flex items-center justify-between font-mono-tech text-xs font-semibold text-[var(--ink)]">
                    <span className="truncate pr-2">
                      Start: {firstLesson?.title}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
