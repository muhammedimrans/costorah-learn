import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Expand,
  FlaskConical,
  Image as ImageIcon,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import type { ReadingMode } from '../types/aineb';
import {
  CONSOLE_UI_SCREENS,
  getConsoleImageUrl,
  type ConsoleScreenItem,
} from '../data/consoleUiData';
import { ReadingModeToggle } from './ReadingModeToggle';

interface ConsoleUiViewProps {
  readingMode: ReadingMode;
  onChangeReadingMode: (mode: ReadingMode) => void;
  onOpenLesson: (slug: string) => void;
  onOpenLab: () => void;
  isDark: boolean;
}

const PRIMARY_TABS: Array<{ id: string; label: string; screenId: string }> = [
  { id: 'overview', label: 'Overview', screenId: 'overview-light' },
  { id: 'live', label: 'Live Feed', screenId: 'live-feed' },
  { id: 'agents', label: 'Agents', screenId: 'agents-fleet' },
  { id: 'hosts', label: 'Hosts', screenId: 'hosts-confinement' },
  { id: 'approvals', label: 'Approvals', screenId: 'approvals-inbox' },
  { id: 'signin', label: 'Sign-In', screenId: 'console-sign-in' },
];

export const ConsoleUiView: React.FC<ConsoleUiViewProps> = ({
  readingMode,
  onChangeReadingMode,
  onOpenLesson,
  onOpenLab,
  isDark,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number>(() => (isDark ? 1 : 0));
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeScreen: ConsoleScreenItem =
    CONSOLE_UI_SCREENS[selectedIndex] ?? CONSOLE_UI_SCREENS[0];
  const isOverviewActive =
    activeScreen.id === 'overview-light' || activeScreen.id === 'overview-dark';

  const markImageFailed = useCallback((id: string) => {
    setFailedImages((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  const stepSelected = useCallback((delta: number) => {
    setSelectedIndex((idx) => (idx + delta + CONSOLE_UI_SCREENS.length) % CONSOLE_UI_SCREENS.length);
  }, []);

  // Keyboard navigation inside fullscreen lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setLightboxIndex((idx) =>
          idx === null ? null : (idx + 1) % CONSOLE_UI_SCREENS.length
        );
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setLightboxIndex((idx) =>
          idx === null
            ? null
            : (idx - 1 + CONSOLE_UI_SCREENS.length) % CONSOLE_UI_SCREENS.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex]);

  const selectByScreenId = (screenId: string) => {
    const idx = CONSOLE_UI_SCREENS.findIndex((s) => s.id === screenId);
    if (idx >= 0) setSelectedIndex(idx);
  };

  const renderScreenImage = (
    screen: ConsoleScreenItem,
    className: string
  ) => {
    if (failedImages[screen.id]) {
      return (
        <div
          className={`flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 bg-[var(--card-2)] p-6 text-center ${className}`}
        >
          <ImageIcon className="h-7 w-7 text-[var(--muted)]" aria-hidden="true" />
          <div className="font-display text-sm font-bold text-[var(--ink)]">
            {screen.title}
          </div>
          <div className="font-mono-tech text-xs text-[var(--muted)]">
            Preview image unavailable
          </div>
        </div>
      );
    }
    return (
      <img
        src={getConsoleImageUrl(screen.filename)}
        alt={screen.alt}
        referrerPolicy="no-referrer"
        onError={() => markImageFailed(screen.id)}
        className={`block w-full h-auto ${className}`}
      />
    );
  };

  const lightboxScreen =
    lightboxIndex !== null ? CONSOLE_UI_SCREENS[lightboxIndex] : null;

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-5 lg:px-6 lg:py-6">
      <div className="sheet-surface rounded-2xl p-5 sm:p-7 space-y-10">
        {/* Header Bar */}
        <section aria-labelledby="console-ui-heading">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
            <div>
              <div className="font-mono-tech text-xs text-[var(--muted)]">
                Real Product Preview · Redesigned 14-Screen AINEB Console · 7 Captured Live Screens · Light &amp; Dark
              </div>
              <h1
                id="console-ui-heading"
                className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink)] mt-1 text-balance"
              >
                Inside the Costorah AINEB Console UI
              </h1>
              <p className="text-sm text-[var(--muted)] mt-1.5 max-w-3xl leading-relaxed">
                {readingMode === 'easy'
                  ? 'See what the real Costorah AINEB web dashboard looks like when running on a live gateway — watch agent decisions in real time, spot unconfined tools on laptops, pause misbehaving agents in one click, and approve money-moving requests. Phase 21 expanded this UI to 14 full screens including Traffic, Map, Audit log, Grants, Releases, and Attacks.'
                  : 'Actual captured screens from the live AINEB Console wired to the /v1/ Management API (gw-trial) — covering SSE Live feeds, SPIFFE fleet taint posture, aineb-hostd / aineb-discover confinement, Ed25519 step-up approvals, and Light/Dark themes. Phase 21–22 expanded the Console to 14 screens (adding Traffic/Grafana, Topology Map, Audit log CSV/JSON export, Grants, Releases, and Attacks) with live Google OIDC SSO.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto shrink-0">
              <ReadingModeToggle
                readingMode={readingMode}
                onChange={onChangeReadingMode}
                compact
              />
            </div>
          </div>

          {/* Interactive Screen Switcher + Light/Dark Overview Toggle */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Console UI screens"
              className="flex flex-wrap items-center gap-1.5"
            >
              {PRIMARY_TABS.map((tab) => {
                const isActive =
                  tab.id === 'overview'
                    ? isOverviewActive
                    : activeScreen.id === tab.screenId;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      if (tab.id === 'overview') {
                        selectByScreenId(isDark ? 'overview-dark' : 'overview-light');
                      } else {
                        selectByScreenId(tab.screenId);
                      }
                    }}
                    className={`rounded-lg px-3.5 py-2 font-mono-tech text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[var(--green)] text-[var(--ink)] border-[1.4px] border-[var(--ink)] shadow-[1.5px_2px_0_var(--drop)]'
                        : 'bg-[var(--surface-elevated)] text-[var(--ink-2)] border border-[var(--line-strong)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {isOverviewActive && (
                <div
                  role="group"
                  aria-label="Console theme preview"
                  className="inline-flex items-center rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={activeScreen.id === 'overview-light'}
                    onClick={() => selectByScreenId('overview-light')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-mono-tech text-[11.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      activeScreen.id === 'overview-light'
                        ? 'bg-[var(--green)] text-[var(--ink)] border border-[var(--ink)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)] border border-transparent'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Light UI</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={activeScreen.id === 'overview-dark'}
                    onClick={() => selectByScreenId('overview-dark')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-mono-tech text-[11.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      activeScreen.id === 'overview-dark'
                        ? 'bg-[var(--violet)] text-[var(--ink)] border border-[var(--ink)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)] border border-transparent'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Dark UI</span>
                  </button>
                </div>
              )}

              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => stepSelected(-1)}
                  aria-label="Previous screen"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 font-mono-tech text-xs font-semibold tabular-nums text-[var(--muted)]">
                  {selectedIndex + 1} / {CONSOLE_UI_SCREENS.length}
                </span>
                <button
                  type="button"
                  onClick={() => stepSelected(1)}
                  aria-label="Next screen"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Featured Spotlight: High-Res Console Screenshot + Context Rail */}
          <div className="mt-5 grid grid-cols-1 xl:grid-cols-[1.42fr_0.78fr] gap-6 items-start">
            {/* Framed Real Screenshot */}
            <div className="rounded-xl border border-[var(--line-strong)] bg-[var(--surface-elevated)] overflow-hidden shadow-[0_2px_10px_rgba(24,25,29,0.05)]">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--paper)] px-4 py-2.5">
                <div className="flex items-center gap-2 font-mono-tech text-[11.5px] text-[var(--muted)] min-w-0">
                  <span className="font-semibold text-[var(--ink)] whitespace-nowrap">
                    {activeScreen.index}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">
                    AINEB Console / {activeScreen.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(selectedIndex)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-1 font-mono-tech text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Expand className="h-3 w-3" aria-hidden="true" />
                  <span>Full size</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setLightboxIndex(selectedIndex)}
                aria-label={`Open ${activeScreen.title} fullscreen`}
                className="group relative block w-full text-left cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
              >
                {renderScreenImage(activeScreen, 'transition-opacity duration-200')}
                <span className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-[var(--ink)] bg-[var(--paper)]/95 px-2.5 py-1 font-mono-tech text-[11px] font-semibold text-[var(--ink)] opacity-0 group-hover:opacity-100 transition-opacity">
                  Click to zoom
                </span>
              </button>
            </div>

            {/* Right Editorial Walkthrough Panel */}
            <aside className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-5 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center gap-2 font-mono-tech text-[11.5px] text-[var(--muted)]">
                  <span>Screen {activeScreen.index} of 07</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeScreen.section}</span>
                  <span aria-hidden="true">·</span>
                  <span>{readingMode === 'easy' ? 'Easy Mode' : 'Technical'}</span>
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink)] mt-2 text-balance">
                  {activeScreen.title}
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-[var(--ink-2)]">
                  {readingMode === 'easy'
                    ? activeScreen.easySummary
                    : activeScreen.technicalSummary}
                </p>

                <div className="mt-5 pt-4 border-t border-[var(--line)]">
                  <div className="font-mono-tech text-[11px] font-semibold text-[var(--muted)]">
                    What you are looking at
                  </div>
                  <ul className="mt-2.5 space-y-2.5">
                    {(readingMode === 'easy'
                      ? activeScreen.highlightsEasy
                      : activeScreen.highlightsTechnical
                    ).map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 text-[13.5px] leading-snug text-[var(--ink-2)]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[var(--ink)] shrink-0"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--line)] flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenLesson(activeScreen.relatedLessonSlug)}
                  className="tactile-btn inline-flex items-center justify-between gap-2 rounded-lg bg-[var(--green)] px-3.5 py-2.5 font-mono-tech text-xs font-bold text-[var(--ink)] cursor-pointer"
                >
                  <span className="truncate">{activeScreen.relatedLessonLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onOpenLab}
                  className="tactile-btn inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--sheet)] px-3.5 py-2 font-mono-tech text-xs font-semibold text-[var(--ink)] cursor-pointer"
                >
                  <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Simulate this in AINEB Lab</span>
                </button>
              </div>
            </aside>
          </div>
        </section>

        {/* All 7 Real Screens Gallery */}
        <section
          aria-labelledby="console-gallery-heading"
          className="pt-8 border-t border-[var(--line)]"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="font-mono-tech text-[11px] font-semibold text-[var(--muted)]">
                Complete Visual Tour · 7 Captured Screens
              </div>
              <h2
                id="console-gallery-heading"
                className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink)] mt-1"
              >
                Every screen of the AINEB Console
              </h2>
            </div>
            <div className="font-mono-tech text-xs text-[var(--muted)]">
              Click any screen to focus or inspect at full resolution
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
            {CONSOLE_UI_SCREENS.map((screen, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <article
                  key={screen.id}
                  className={`rounded-xl border transition-all overflow-hidden flex flex-col bg-[var(--surface-elevated)] ${
                    isSelected
                      ? 'border-[var(--ink)] shadow-[2px_3px_0_var(--drop)]'
                      : 'border-[var(--line)] hover:border-[var(--line-strong)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`Zoom into ${screen.title}`}
                    className="group relative block w-full overflow-hidden border-b border-[var(--line)] bg-[var(--paper)] cursor-zoom-in"
                  >
                    {renderScreenImage(
                      screen,
                      'transition-transform duration-300 group-hover:scale-[1.01]'
                    )}
                  </button>

                  <div className="p-4 flex flex-col justify-between gap-3 flex-1">
                    <div>
                      <div className="flex items-center justify-between gap-2 font-mono-tech text-[11px] text-[var(--muted)]">
                        <span>
                          {screen.index} · {screen.section}
                        </span>
                        {screen.themeVariant && (
                          <span>
                            {screen.themeVariant === 'dark' ? 'Dark theme' : 'Light theme'}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-base font-bold text-[var(--ink)] mt-1">
                        {screen.title}
                      </h3>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ink-2)]">
                        {readingMode === 'easy'
                          ? screen.easySummary
                          : screen.technicalSummary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--line-soft)]">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedIndex(idx);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="font-mono-tech text-[11.5px] font-semibold text-[var(--ink)] hover:underline underline-offset-4 cursor-pointer"
                      >
                        {isSelected ? 'Viewing in spotlight' : 'Inspect details'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        className="inline-flex items-center gap-1 font-mono-tech text-[11.5px] font-semibold text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                      >
                        <Expand className="h-3 w-3" aria-hidden="true" />
                        <span>Full size</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Unobstructed Fullscreen Lightbox Modal */}
      {lightboxScreen && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxScreen.title}
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[1380px] rounded-2xl border border-[var(--line-strong)] bg-[var(--sheet)] overflow-hidden shadow-2xl flex flex-col max-h-[94vh]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--paper)] px-4 py-3">
              <div className="min-w-0">
                <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                  Screen {lightboxIndex + 1} of {CONSOLE_UI_SCREENS.length} · {lightboxScreen.section}
                </div>
                <div className="font-display text-base font-bold text-[var(--ink)] truncate">
                  {lightboxScreen.title}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex(
                      (lightboxIndex - 1 + CONSOLE_UI_SCREENS.length) %
                        CONSOLE_UI_SCREENS.length
                    )
                  }
                  aria-label="Previous screenshot"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex + 1) % CONSOLE_UI_SCREENS.length)
                  }
                  aria-label="Next screenshot"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  aria-label="Close fullscreen preview"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--ink)] bg-[var(--green)] text-[var(--ink)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-auto bg-[var(--paper)] p-3 sm:p-4 flex items-center justify-center">
              {renderScreenImage(
                lightboxScreen,
                'max-h-[78vh] w-auto max-w-full rounded-lg border border-[var(--line)]'
              )}
            </div>

            <div className="border-t border-[var(--line)] bg-[var(--paper)] px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--ink-2)]">
              <p className="leading-snug">
                {readingMode === 'easy'
                  ? lightboxScreen.easySummary
                  : lightboxScreen.technicalSummary}
              </p>
              <span className="font-mono-tech text-[11px] text-[var(--muted)] whitespace-nowrap shrink-0">
                ← → navigate · Esc close
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
