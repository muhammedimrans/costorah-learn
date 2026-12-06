import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Code2,
  Lightbulb,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { Lesson, LessonStep, ReadingMode } from '../types/aineb';
import { EASY_LESSONS } from '../data/easyModeData';
import { renderInlineRichText } from './InlineText';

interface GuideRailProps {
  lesson: Lesson;
  step: LessonStep;
  stepIndex: number;
  totalSteps: number;
  readingMode: ReadingMode;
  nextLessonTitle?: string;
  onPrev: () => void;
  onNext: () => void;
}

export const GuideRail: React.FC<GuideRailProps> = ({
  lesson,
  step,
  stepIndex,
  totalSteps,
  readingMode,
  nextLessonTitle,
  onPrev,
  onNext,
}) => {
  const [showCodeInEasy, setShowCodeInEasy] = useState(false);

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;
  const nextStep = !isLast ? lesson.steps[stepIndex + 1] : null;
  const unlockedSet = new Set(step.unlockedObjectiveIndices);

  const easyLesson = EASY_LESSONS[lesson.slug];
  const easyStep = easyLesson?.steps[step.number];
  const useEasy = readingMode === 'easy' && Boolean(easyStep);

  const displayHeading = useEasy && easyStep ? easyStep.heading : step.heading;
  const displayParagraphs =
    useEasy && easyStep ? easyStep.paragraphs : step.paragraphs;
  const displayChanges =
    useEasy && easyStep ? easyStep.changes : step.changes;
  const displayObjectives =
    useEasy && easyLesson ? easyLesson.objectives : lesson.objectives;

  const calloutStyle =
    step.callout?.kind === 'good-to-know'
      ? 'bg-[var(--green-tile)] border-[var(--green-tile-line)]'
      : step.callout?.kind === 'warning'
        ? 'bg-[var(--amber-tile)] border-[var(--amber-tile-line)]'
        : step.callout?.kind === 'trade-off'
          ? 'bg-[var(--sky-tile)] border-[var(--sky-tile-line)]'
          : 'bg-[var(--violet-tile)] border-[var(--violet-tile-line)]';

  return (
    <aside
      aria-label="Lesson Step Guide"
      className="w-full lg:w-[348px] shrink-0 flex flex-col gap-3 h-full overflow-y-auto pb-2"
    >
      {/* Top Narrative Card */}
      <div className="guide-surface rounded-xl p-4 flex flex-col justify-between flex-1">
        <div
          key={`${lesson.slug}-${step.number}-${readingMode}`}
          className="animate-guide-in"
        >
          {/* Step Index + Stage Label (clean unboxed text metadata) */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--line-soft)]">
            <span className="font-mono-tech text-[11px] font-bold text-[var(--muted)]">
              Step {stepIndex + 1} / {totalSteps}
            </span>
            <span className="font-mono-tech text-[11px] font-semibold text-[var(--ink-2)]">
              {useEasy ? 'Easy Mode' : step.stageTag}
            </span>
          </div>

          <h2 className="font-display text-[19px] font-bold leading-snug text-[var(--ink)] mt-3.5 text-balance">
            {displayHeading}
          </h2>

          {/* Real-World Analogy Box (Easy Mode) */}
          {useEasy && easyStep && (
            <div className="mt-3.5 rounded-xl border border-[var(--green-tile-line)] bg-[var(--green-tile)] p-3.5">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--ink)]/25 bg-[var(--sheet)]/80 text-[var(--ink)]">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="font-mono-tech text-[11px] font-bold text-[var(--ink)]">
                    {easyStep.analogyTitle}
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink-2)]">
                    {renderInlineRichText(easyStep.analogy)}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-3 space-y-2.5 text-[14px] leading-relaxed text-[var(--ink-2)]">
            {displayParagraphs.map((p, idx) => (
              <p key={idx}>{renderInlineRichText(p)}</p>
            ))}
          </div>

          {/* Plain-English Takeaway (Easy Mode) */}
          {useEasy && easyStep && (
            <div className="mt-3.5 rounded-xl border border-[var(--violet-tile-line)] bg-[var(--violet-tile)] p-3">
              <div className="font-mono-tech text-[11px] font-bold text-[var(--ink)]">
                In one sentence
              </div>
              <p className="mt-1 text-[13px] leading-snug text-[var(--ink-2)]">
                {renderInlineRichText(easyStep.takeaway)}
              </p>
            </div>
          )}

          {/* Code Snippet: always visible in Technical Mode, optional expandable peek in Easy Mode */}
          {step.codeSnippet && !useEasy && (
            <pre className="mt-3.5 overflow-x-auto rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] p-3 font-mono-tech text-[11.5px] leading-relaxed text-[var(--ink)]">
              <code>{step.codeSnippet}</code>
            </pre>
          )}

          {step.codeSnippet && useEasy && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => setShowCodeInEasy((v) => !v)}
                aria-expanded={showCodeInEasy}
                className="inline-flex items-center gap-1.5 font-mono-tech text-[11.5px] font-semibold text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {showCodeInEasy
                    ? 'Hide technical code'
                    : 'Peek at technical code'}
                </span>
              </button>
              {showCodeInEasy && (
                <pre className="mt-2 overflow-x-auto rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] p-3 font-mono-tech text-[11px] leading-relaxed text-[var(--ink)]">
                  <code>{step.codeSnippet}</code>
                </pre>
              )}
            </div>
          )}

          {/* Tinted Key Idea / Good to Know Callout (Technical Mode) */}
          {!useEasy && step.callout && (
            <div className={`mt-4 rounded-xl border p-3.5 ${calloutStyle}`}>
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--ink)]/25 bg-[var(--sheet)]/75 text-[var(--ink)]">
                  {step.callout.kind === 'warning' ? (
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : step.callout.kind === 'good-to-know' ? (
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="font-mono-tech text-[11px] font-bold text-[var(--ink)]">
                    {step.callout.title}
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink-2)]">
                    {renderInlineRichText(step.callout.body)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* What Changed Diff List */}
          {displayChanges && displayChanges.length > 0 && (
            <div className="mt-4 pt-3 border-t border-[var(--line-soft)]">
              <div className="font-mono-tech text-[11px] font-bold text-[var(--muted)] mb-2">
                What changed
              </div>
              <ul className="space-y-1.5">
                {displayChanges.map((change, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 font-mono-tech text-[12px] text-[var(--ink-2)]"
                  >
                    <Plus
                      className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[var(--green-3)]"
                      aria-hidden="true"
                    />
                    <span>{renderInlineRichText(change)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Navigation Buttons + Keyboard Hint */}
        <div className="mt-5 pt-3 border-t border-[var(--line-soft)]">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onPrev}
              disabled={isFirst}
              className="tactile-btn inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--surface-elevated)] px-3.5 py-2.5 font-mono-tech text-xs font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={onNext}
              className="tactile-btn flex-1 inline-flex items-center justify-between gap-2 rounded-lg bg-[var(--green)] px-4 py-2.5 font-mono-tech text-xs font-bold text-[var(--ink)] whitespace-nowrap cursor-pointer min-w-0"
            >
              <span className="truncate">
                {nextStep
                  ? `Next: ${nextStep.shortLabel}`
                  : nextLessonTitle
                    ? `Next lesson: ${nextLessonTitle}`
                    : 'Complete course'}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-2.5 hidden sm:flex items-center justify-center gap-2 font-mono-tech text-[11px] text-[var(--muted)]">
            <span>← → step</span>
            <span aria-hidden="true">·</span>
            <span>R replay</span>
            <span aria-hidden="true">·</span>
            <span>Space pause</span>
          </div>
        </div>
      </div>

      {/* Bottom You'll Learn Checklist Card */}
      <div className="guide-surface rounded-xl p-4">
        <div className="font-mono-tech text-[11px] font-bold text-[var(--ink-2)] mb-2.5">
          You’ll learn
        </div>
        <ul className="space-y-2">
          {displayObjectives.map((obj, idx) => {
            const checked = unlockedSet.has(idx);
            return (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-[12.5px] leading-snug text-[var(--ink-2)]"
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                    checked
                      ? 'bg-[var(--green)] border-[var(--ink)] text-[var(--ink)]'
                      : 'bg-[var(--sheet)] border-[var(--line-strong)]'
                  }`}
                >
                  {checked && <Check className="h-3 w-3 stroke-[2.6]" />}
                </span>
                <span className={checked ? 'text-[var(--ink)]' : 'text-[var(--muted)]'}>
                  {renderInlineRichText(obj)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
};
