import React from 'react';

/**
 * Renders inline `code` and **bold** spans cleanly across lesson guides,
 * cheatsheet cards, and evidence tables without leaving raw markdown backticks.
 */
export function renderInlineRichText(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="rounded border border-[var(--line-strong)] bg-[var(--sheet)] px-1 py-0.5 font-mono-tech text-[0.9em] text-[var(--ink)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[var(--ink)]">
          {renderInlineRichText(part.slice(2, -2))}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}
