import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, FileCode2, Layers, Search, SlidersHorizontal, X } from 'lucide-react';
import type { SearchItem } from '../types/aineb';
import { filterSearchItems } from '../utils/ainebMath';

interface SearchModalProps {
  open: boolean;
  items: SearchItem[];
  onClose: () => void;
  onSelect: (item: SearchItem) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  items,
  onClose,
  onSelect,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => filterSearchItems(items, query), [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      onSelect(results[activeIndex]);
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search Costorah AINEB lessons and concepts"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[10vh] backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[640px] rounded-2xl border-[1.6px] border-[var(--ink)] bg-[var(--sheet)] shadow-[3px_5px_0_var(--drop)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--muted)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons, AINEB concepts, cheatsheets, or spec…"
            aria-label="Search lessons and concepts"
            className="flex-1 bg-transparent font-mono-tech text-sm text-[var(--ink)] placeholder:text-[var(--muted-2)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-10 text-center font-mono-tech text-xs text-[var(--muted)]">
              No matches found for “{query}”. Try “budget”, “normalize”, “SDK”, or “roadmap”.
            </div>
          ) : (
            <ul role="listbox" className="space-y-1">
              {results.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(item);
                        onClose();
                      }}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`flex w-full items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--green)] text-[var(--ink)] border border-[var(--ink)]'
                          : 'text-[var(--ink)] hover:bg-[var(--card-2)] border border-transparent'
                      }`}
                    >
                      <span className="flex items-start gap-2.5 min-w-0">
                        <span className="mt-0.5 shrink-0 text-[var(--ink-2)]">
                          {item.type === 'cheatsheet' ? (
                            <FileCode2 className="h-4 w-4" />
                          ) : item.type === 'spec' ? (
                            <Layers className="h-4 w-4" />
                          ) : item.targetMode === 'lab' ? (
                            <SlidersHorizontal className="h-4 w-4" />
                          ) : (
                            <BookOpen className="h-4 w-4" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-mono-tech text-xs font-bold truncate">
                            {item.title}
                          </span>
                          <span className="block text-xs text-[var(--muted)] truncate mt-0.5">
                            {item.subtitle}
                          </span>
                        </span>
                      </span>
                      <span className="font-mono-tech text-[10.5px] text-[var(--muted)] whitespace-nowrap shrink-0 mt-0.5">
                        {item.meta}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--line)] bg-[var(--paper-2)] px-4 py-2 font-mono-tech text-[11px] text-[var(--muted)]">
          <span>↑ ↓ navigate · Enter open</span>
          <span>Esc close</span>
        </div>
      </div>
    </div>
  );
};
