import React from 'react';
import { BookOpen, Cpu } from 'lucide-react';
import type { ReadingMode } from '../types/aineb';

interface ReadingModeToggleProps {
  readingMode: ReadingMode;
  onChange: (mode: ReadingMode) => void;
  compact?: boolean;
}

export const ReadingModeToggle: React.FC<ReadingModeToggleProps> = ({
  readingMode,
  onChange,
  compact = false,
}) => {
  return (
    <div
      role="group"
      aria-label="Explanation depth"
      className="inline-flex items-center rounded-lg border border-[var(--line-strong)] bg-[var(--paper)] p-0.5 shrink-0"
    >
      <button
        type="button"
        aria-pressed={readingMode === 'easy'}
        onClick={() => onChange('easy')}
        className={`inline-flex items-center gap-1.5 rounded-md font-mono-tech font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
        } ${
          readingMode === 'easy'
            ? 'bg-[var(--green)] text-[var(--ink)] border border-[var(--ink)] shadow-[1px_1.5px_0_var(--drop)]'
            : 'text-[var(--muted)] hover:text-[var(--ink)] border border-transparent'
        }`}
      >
        <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Easy Mode</span>
      </button>
      <button
        type="button"
        aria-pressed={readingMode === 'technical'}
        onClick={() => onChange('technical')}
        className={`inline-flex items-center gap-1.5 rounded-md font-mono-tech font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
        } ${
          readingMode === 'technical'
            ? 'bg-[var(--violet)] text-[var(--ink)] border border-[var(--ink)] shadow-[1px_1.5px_0_var(--drop)]'
            : 'text-[var(--muted)] hover:text-[var(--ink)] border border-transparent'
        }`}
      >
        <Cpu className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Technical</span>
      </button>
    </div>
  );
};
