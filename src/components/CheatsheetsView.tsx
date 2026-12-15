import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { CHEATSHEET_CARDS, type CheatsheetCard } from '../data/cheatsheetsData';
import { renderInlineRichText } from './InlineText';

const CATEGORIES: Array<'All' | CheatsheetCard['category']> = [
  'All',
  'v2 Projects (M1)',
  'Phase 20–22 Cloud & Integrations',
  'Phase 12–19 Platform',
  'Phase 10–11 Gateway',
  'Token & PoP',
  'eBPF Kernel',
  'Taint & Risk',
  'Receipts & Envoy',
];

export const CheatsheetsView: React.FC = () => {
  const [category, setCategory] = useState<'All' | CheatsheetCard['category']>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleCards =
    category === 'All'
      ? CHEATSHEET_CARDS
      : CHEATSHEET_CARDS.filter((c) => c.category === category);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard API may be unavailable in restricted contexts; still confirm action cleanly
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 1800);
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-5 lg:px-6 lg:py-6">
      <div className="sheet-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
          <div>
            <div className="font-mono-tech text-xs text-[var(--muted)]">
              Field Reference · Costorah AINEB (Phases 7–22 + v2 Projects M1 Verified)
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink)] mt-1 text-balance">
              v2 Projects, Cloud HA, Integrations, MCP &amp; Kernel Cheatsheets
            </h1>
            <p className="text-sm text-[var(--muted)] mt-1 max-w-2xl">
              {renderInlineRichText(
                'Copy-ready Costorah v2 `aineb-projects` (`M1`), Phases 20–22 GCP WAN/ILB, Envoy 1.31, OPA AuthZEN, GKE Tetragon, Kernel C6 & Prompt Guard 2 configs alongside PQ TLS/Raft/WAF/MCP/Console, Redis 7, token/PoP, eBPF, and receipt references.'
              )}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter cheatsheets by category"
            className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--paper)] p-1"
          >
            {CATEGORIES.map((cat) => {
              const active = cat === category;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`rounded-lg px-3 py-1.5 font-mono-tech text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--green)] text-[var(--ink)] border border-[var(--ink)] shadow-[1px_1.5px_0_var(--drop)]'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleCards.map((card) => (
            <article
              key={card.id}
              className="rounded-xl border border-[var(--line-strong)] bg-[var(--surface-elevated)] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-mono-tech text-[var(--muted)]">
                  <span>{card.category}</span>
                  {(card.code || card.formula) && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(card.id, card.code ?? card.formula ?? '')
                      }
                      aria-label={`Copy ${card.title}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedId === card.id ? (
                        <>
                          <Check className="h-3 w-3 text-[var(--green-3)]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <h2 className="font-display text-lg font-bold text-[var(--ink)] mt-2 text-balance">
                  {renderInlineRichText(card.title)}
                </h2>
                <p className="text-sm text-[var(--ink-2)] mt-1.5 leading-relaxed">
                  {renderInlineRichText(card.summary)}
                </p>

                {card.formula && (
                  <div className="mt-3.5 rounded-lg border border-[var(--line-strong)] bg-[var(--violet-tile)] px-3.5 py-2.5 font-mono-tech text-xs text-[var(--ink)] overflow-x-auto">
                    {card.formula}
                  </div>
                )}

                {card.code && (
                  <pre className="mt-3.5 overflow-x-auto rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] p-3.5 font-mono-tech text-[11.5px] leading-relaxed text-[var(--ink)]">
                    <code>{card.code}</code>
                  </pre>
                )}

                {card.bullets && (
                  <ul className="mt-4 space-y-2.5 border-t border-[var(--line-soft)] pt-3.5">
                    {card.bullets.map((b, idx) => (
                      <li key={idx} className="text-[13px] leading-relaxed">
                        <span className="font-mono-tech text-xs font-bold text-[var(--ink)]">
                          {renderInlineRichText(b.label)}
                        </span>
                        <span className="text-[var(--muted)]"> — </span>
                        <span className="text-[var(--ink-2)]">
                          {renderInlineRichText(b.detail)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
