import React from 'react';
import type { LessonStep } from '../types/aineb';

interface StepTimelineProps {
  steps: LessonStep[];
  currentIndex: number;
  onSelectStep: (index: number) => void;
}

export const StepTimeline: React.FC<StepTimelineProps> = ({
  steps,
  currentIndex,
  onSelectStep,
}) => {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] px-4 py-3">
      <div className="flex items-center justify-between mb-3">
        <span className="font-mono-tech text-[11px] font-bold text-[var(--ink-2)]">
          In this lesson
        </span>
        <span className="font-mono-tech text-[11px] text-[var(--muted)]">
          Step {currentIndex + 1} of {steps.length}
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="flex items-start min-w-[360px]">
          {steps.map((step, idx) => {
            const isActive = idx === currentIndex;
            const isPast = idx < currentIndex;
            const hasRightConnector = idx < steps.length - 1;
            const rightConnectorFilled = idx < currentIndex;

            return (
              <React.Fragment key={step.number}>
                <button
                  type="button"
                  onClick={() => onSelectStep(idx)}
                  aria-current={isActive ? 'step' : undefined}
                  className="flex flex-col items-center gap-1.5 group cursor-pointer shrink-0 min-w-[58px]"
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full font-mono-tech text-xs font-bold transition-colors ${
                      isActive
                        ? 'bg-[var(--green)] text-[var(--ink)] border-[1.6px] border-[var(--ink)] shadow-[1px_2px_0_var(--drop)]'
                        : isPast
                          ? 'bg-[var(--sheet)] text-[var(--ink)] border-[1.5px] border-[var(--ink)]'
                          : 'bg-[var(--sheet)] text-[var(--muted)] border border-[var(--line-strong)] group-hover:border-[var(--ink)] group-hover:text-[var(--ink)]'
                    }`}
                  >
                    {step.number}
                  </span>
                  <span
                    className={`font-mono-tech text-[10.5px] leading-tight text-center whitespace-nowrap ${
                      isActive
                        ? 'font-bold text-[var(--ink)]'
                        : isPast
                          ? 'font-medium text-[var(--ink-2)]'
                          : 'text-[var(--muted)] group-hover:text-[var(--ink)]'
                    }`}
                  >
                    {step.shortLabel}
                  </span>
                </button>

                {hasRightConnector && (
                  <div
                    aria-hidden="true"
                    className={`mt-[13px] h-[2px] flex-1 min-w-[12px] transition-colors ${
                      rightConnectorFilled ? 'bg-[var(--ink)]' : 'bg-[var(--line)]'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
