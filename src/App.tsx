import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, Moon, Search, Sun } from 'lucide-react';
import {
  ALL_LESSONS,
  COURSE_MODULES,
  findLessonBySlug,
  getNextLesson,
} from './data/courseData';
import { CHEATSHEET_CARDS } from './data/cheatsheetsData';
import { EASY_LESSONS } from './data/easyModeData';
import type { AppMode, ReadingMode, SearchItem } from './types/aineb';
import { calculateCourseProgress } from './utils/ainebMath';
import { CourseSidebar } from './components/CourseSidebar';
import { IsometricStage } from './components/IsometricStage';
import { StepTimeline } from './components/StepTimeline';
import { GuideRail } from './components/GuideRail';
import { OverviewView } from './components/OverviewView';
import { AinebLabView } from './components/AinebLabView';
import { ConsoleUiView } from './components/ConsoleUiView';
import { CheatsheetsView } from './components/CheatsheetsView';
import { BlueprintSpecView, type BlueprintTab } from './components/BlueprintSpecView';
import { ReadingModeToggle } from './components/ReadingModeToggle';
import { SearchModal } from './components/SearchModal';
import { renderInlineRichText } from './components/InlineText';
import { CONSOLE_UI_SCREENS } from './data/consoleUiData';

const STORAGE_PROGRESS_KEY = 'costorah-aineb-completed-v1';
const STORAGE_THEME_KEY = 'costorah-aineb-theme-v1';
const STORAGE_READING_MODE_KEY = 'costorah-aineb-reading-mode-v1';

function parseHashRoute(): { initialMode: AppMode; slug: string; stepIndex: number } {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw || raw === 'overview') {
    return { initialMode: 'overview', slug: ALL_LESSONS[0].slug, stepIndex: 0 };
  }
  if (raw === 'console-ui') {
    return { initialMode: 'console', slug: ALL_LESSONS[0].slug, stepIndex: 0 };
  }
  const [slugPart, stepPart] = raw.split('/');
  const lesson = findLessonBySlug(slugPart);
  const parsedStep = Number.parseInt(stepPart ?? '1', 10);
  const stepIndex = Number.isFinite(parsedStep)
    ? Math.max(0, Math.min(lesson.steps.length - 1, parsedStep - 1))
    : 0;
  return { initialMode: 'learn', slug: lesson.slug, stepIndex };
}

export default function App() {
  const initialRoute = useMemo(() => parseHashRoute(), []);
  const [mode, setMode] = useState<AppMode>(initialRoute.initialMode);
  const [activeSlug, setActiveSlug] = useState<string>(initialRoute.slug);
  const [stepIndex, setStepIndex] = useState<number>(initialRoute.stepIndex);
  const [paused, setPaused] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [blueprintTab, setBlueprintTab] = useState<BlueprintTab>('evidence');
  const [readingMode, setReadingMode] = useState<ReadingMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_READING_MODE_KEY);
      if (saved === 'easy' || saved === 'technical') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'easy';
  });

  const [completedSlugs, setCompletedSlugs] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PROGRESS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage access errors
    }
    return [];
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  // Sync light/dark theme cleanly on documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  // Persist completed lessons
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(completedSlugs));
    } catch {
      // Ignore
    }
  }, [completedSlugs]);

  const activeLesson = useMemo(() => findLessonBySlug(activeSlug), [activeSlug]);
  const safeStepIndex = Math.min(stepIndex, activeLesson.steps.length - 1);
  const activeStep = activeLesson.steps[safeStepIndex];
  const nextLesson = useMemo(() => getNextLesson(activeLesson.slug), [activeLesson.slug]);

  const progress = useMemo(
    () => calculateCourseProgress(COURSE_MODULES, completedSlugs),
    [completedSlugs]
  );

  // Persist Easy / Technical reading mode
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_READING_MODE_KEY, readingMode);
    } catch {
      // Ignore
    }
  }, [readingMode]);

  // Sync live hashchange navigation (deep links & browser back/forward)
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setMode(parsed.initialMode);
      setActiveSlug(parsed.slug);
      setStepIndex(parsed.stepIndex);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Sync hash URL for deep linking (#/overview or #/<slug>/<step>)
  useEffect(() => {
    if (mode === 'overview') {
      if (window.location.hash && window.location.hash !== '#/overview') {
        window.history.replaceState(null, '', '#/overview');
      }
      document.title = 'Overview · Costorah AINEB';
    } else if (mode === 'learn') {
      const targetHash = `#/${activeLesson.slug}/${safeStepIndex + 1}`;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, '', targetHash);
      }
      document.title = `${activeLesson.title} · Costorah AINEB`;
    } else if (mode === 'lab') {
      document.title = 'AINEB Lab · Costorah AINEB';
    } else if (mode === 'console') {
      if (window.location.hash !== '#/console-ui') {
        window.history.replaceState(null, '', '#/console-ui');
      }
      document.title = 'Console UI · Costorah AINEB';
    } else if (mode === 'cheatsheets') {
      document.title = 'Cheatsheets · Costorah AINEB';
    } else {
      document.title = 'Evidence & Spec · Costorah AINEB';
    }
  }, [mode, activeLesson, safeStepIndex]);

  // Mark lesson complete automatically when reaching its final step
  useEffect(() => {
    if (mode === 'learn' && safeStepIndex === activeLesson.steps.length - 1) {
      setCompletedSlugs((prev) =>
        prev.includes(activeLesson.slug) ? prev : [...prev, activeLesson.slug]
      );
    }
  }, [mode, safeStepIndex, activeLesson]);

  const handleSelectLesson = useCallback((slug: string, targetStepIdx = 0) => {
    setMode('learn');
    setActiveSlug(slug);
    setStepIndex(targetStepIdx);
    setPaused(false);
    setReplayKey((k) => k + 1);
  }, []);

  const handlePrevStep = useCallback(() => {
    if (safeStepIndex > 0) {
      setStepIndex(safeStepIndex - 1);
      setReplayKey((k) => k + 1);
    }
  }, [safeStepIndex]);

  const handleNextStep = useCallback(() => {
    if (safeStepIndex < activeLesson.steps.length - 1) {
      setStepIndex(safeStepIndex + 1);
      setReplayKey((k) => k + 1);
    } else {
      setCompletedSlugs((prev) =>
        prev.includes(activeLesson.slug) ? prev : [...prev, activeLesson.slug]
      );
      if (nextLesson) {
        handleSelectLesson(nextLesson.slug, 0);
      }
    }
  }, [safeStepIndex, activeLesson, nextLesson, handleSelectLesson]);

  // Global keyboard shortcuts matching reference site (← → step, R replay, Space pause, Ctrl/Cmd+K search)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }

      if (searchOpen || mode !== 'learn') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextStep();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevStep();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setReplayKey((k) => k + 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, mode, handleNextStep, handlePrevStep]);

  // Build unified Search Index
  const searchItems: SearchItem[] = useMemo(() => {
    const items: SearchItem[] = [];
    for (const lesson of ALL_LESSONS) {
      items.push({
        id: `lesson-${lesson.slug}`,
        type: 'lesson',
        title: lesson.title,
        subtitle: lesson.subtitle,
        meta: `${lesson.moduleNumber}. ${lesson.moduleTitle}`,
        targetMode: 'learn',
        lessonSlug: lesson.slug,
        stepNumber: 1,
      });
      for (const s of lesson.steps) {
        items.push({
          id: `step-${lesson.slug}-${s.number}`,
          type: 'step',
          title: `${lesson.title} — ${s.heading}`,
          subtitle: s.paragraphs[0],
          meta: `Step ${s.number}/${lesson.steps.length}`,
          targetMode: 'learn',
          lessonSlug: lesson.slug,
          stepNumber: s.number,
        });
      }
    }
    for (const card of CHEATSHEET_CARDS) {
      items.push({
        id: `cheat-${card.id}`,
        type: 'cheatsheet',
        title: card.title,
        subtitle: card.summary,
        meta: `Cheatsheet · ${card.category}`,
        targetMode: 'cheatsheets',
      });
    }
    items.unshift({
      id: 'project-overview',
      type: 'spec',
      title: 'Project Introduction & Overview (Easy & Technical Modes)',
      subtitle: 'What Costorah AINEB does, why it exists, what security threats it stops, and where/how to use it',
      meta: 'Start Here · Overview',
      targetMode: 'overview',
    });
    items.push(
      {
        id: 'lab-sim',
        type: 'spec',
        title: 'AINEB Security Gate & Containment Simulator (Phases 7–22 + v2 Projects)',
        subtitle: 'Interactive OpenSSL 3.5 PQ TLS, Costorah v2 project isolation (NoProject, DNS rebinding SSRF, cross-project approver), Envoy 1.31, OPA AuthZEN, Prompt Guard 2, Coraza WAF, MCP pinning, Blocks, Watch-Only & Redis 7 lab',
        meta: 'AINEB Lab',
        targetMode: 'lab',
      },
      {
        id: 'console-ui-gallery',
        type: 'spec',
        title: 'AINEB Agent Console UI Preview (Phone-Ready 14 Screens + 9 v2 Project Screens)',
        subtitle: 'See 7 real live Console captures (Light & Dark, taken before 18 December), PR #24–27 Cloudflare Tunnel & mobile fixes, the 9 Costorah v2 project-scoped Console screens, and notes on passkey approvals, phone alerts and the SSO-first sign-in page',
        meta: 'Console UI',
        targetMode: 'console',
      },
      ...CONSOLE_UI_SCREENS.map((screen) => ({
        id: `console-screen-${screen.id}`,
        type: 'spec' as const,
        title: `Console UI — ${screen.title}`,
        subtitle: screen.easySummary,
        meta: `Console UI · ${screen.section}`,
        targetMode: 'console' as const,
      })),
      {
        id: 'spec-evidence',
        type: 'spec',
        title: 'Verified Evidence Matrix & IMP-01–06 Verdicts (Phases 7–33 + v2 M1–M7)',
        subtitle: 'Phase 33 audit (111/111), passkeys (44/44), live Entra (13/13), 6 h soak, Costorah v2 M1–M7 (GCP lab 54/54), multi-zone GCP 4,315 req/s ILB, 56/56 Raft+FROST, 26/26 WAN, Kernel C6, GKE Tetragon, OpenSSL 3.5 PQ, Google+SPIRE, OPA, Envoy, Prompt Guard 2 & 380/382 mutations',
        meta: 'Evidence & Spec',
        targetMode: 'blueprint',
        specTab: 'evidence',
      },
      {
        id: 'spec-bivalve',
        type: 'spec',
        title: 'Bivalve vs. Costorah AINEB Comparison & Sitemap (11 Modules)',
        subtitle: 'Probabilistic content detection vs. deterministic L7 + MCP + Kernel C6 + GKE Tetragon + v2 Projects isolation',
        meta: 'Evidence & Spec',
        targetMode: 'blueprint',
        specTab: 'mapping',
      },
      {
        id: 'spec-roadmap',
        type: 'spec',
        title: 'Costorah v2: Projects (M1–M7) & Prioritized P0–P2 Roadmap',
        subtitle: 'v2 M1–M7 merged to main (GCP lab 54/54), 6 open design questions, Taint/IFC, Biscuit, OPA AuthZEN, MCP pinning, Signed Releases, PQ ML-KEM/ML-DSA & WebAuthn',
        meta: 'Evidence & Spec',
        targetMode: 'blueprint',
        specTab: 'roadmap',
      }
    );
    return items;
  }, []);

  const handleSelectSearchItem = (item: SearchItem) => {
    if (item.targetMode === 'learn' && item.lessonSlug) {
      handleSelectLesson(item.lessonSlug, (item.stepNumber ?? 1) - 1);
    } else if (item.targetMode === 'blueprint') {
      if (item.specTab) setBlueprintTab(item.specTab as BlueprintTab);
      setMode('blueprint');
    } else {
      setMode(item.targetMode);
    }
  };

  const navItems: Array<{ id: AppMode; label: string; mobileLabel: string }> = [
    { id: 'overview', label: 'Overview', mobileLabel: 'Overview' },
    { id: 'learn', label: 'Learn', mobileLabel: 'Learn' },
    { id: 'lab', label: 'AINEB Lab', mobileLabel: 'Lab' },
    { id: 'console', label: 'Console UI', mobileLabel: 'UI' },
    { id: 'cheatsheets', label: 'Cheatsheets', mobileLabel: 'Sheets' },
    { id: 'blueprint', label: 'Evidence & Spec', mobileLabel: 'Spec' },
  ];

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 flex h-[56px] shrink-0 items-center justify-between gap-4 sm:gap-8 border-b border-[var(--line)] bg-[var(--paper)] px-4 lg:px-5">
        {/* Zone 1: Single-line Brand Mark (+ mobile sidebar trigger on small viewports) */}
        <div className="flex items-center gap-2.5 shrink-0">
          {mode === 'learn' && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open course navigation"
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] text-[var(--ink)] cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}
          <a
            href="#/overview"
            onClick={(e) => {
              e.preventDefault();
              setMode('overview');
            }}
            className="inline-flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-[var(--ink)] whitespace-nowrap shrink-0"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M12 2.5L21 7.5L12 12.5L3 7.5L12 2.5Z"
                fill="var(--green)"
                stroke="var(--ink)"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <path
                d="M3 7.5V16.5L12 21.5V12.5L3 7.5Z"
                fill="var(--violet)"
                stroke="var(--ink)"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <path
                d="M21 7.5V16.5L12 21.5V12.5L21 7.5Z"
                fill="var(--orange)"
                stroke="var(--ink)"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
            </svg>
            <span>Costorah AINEB</span>
          </a>
        </div>

        {/* Zone 2: 4 Clean Single-Line Navigation Links (desktop/tablet) */}
        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-1.5 lg:gap-2"
        >
          {navItems.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setMode(item.id)}
                className={`rounded-lg px-3 py-1.5 font-mono-tech text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--green)] text-[var(--ink)] border-[1.4px] border-[var(--ink)] shadow-[1.5px_2px_0_var(--drop)]'
                    : 'text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--card-2)] border border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Utility Action (Search + compact theme toggle) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search lessons and concepts"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-3 py-1.5 font-mono-tech text-xs text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">Search concepts…</span>
            <kbd className="hidden sm:inline rounded border border-[var(--line-strong)] bg-[var(--paper)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink-2)]">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Full-Width Section Switcher (< md) so all 5 tabs stay crisp at 390px */}
      <nav
        aria-label="Primary sections mobile"
        className="md:hidden flex items-center justify-between gap-1 border-b border-[var(--line)] bg-[var(--paper)] px-2.5 py-2"
      >
        {navItems.map((item) => {
          const active = mode === item.id;
          return (
            <button
              key={`mobile-${item.id}`}
              type="button"
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              onClick={() => setMode(item.id)}
              className={`flex-1 rounded-lg px-1.5 py-1.5 font-mono-tech text-[11px] font-semibold text-center transition-all whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[var(--green)] text-[var(--ink)] border-[1.4px] border-[var(--ink)] shadow-[1px_1.5px_0_var(--drop)]'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)] border border-transparent'
              }`}
            >
              {item.mobileLabel}
            </button>
          );
        })}
      </nav>

      {/* Main Content Workspace */}
      {mode === 'learn' ? (
        <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden">
          <CourseSidebar
            modules={COURSE_MODULES}
            activeLessonSlug={activeLesson.slug}
            completedSlugs={completedSlugs}
            progress={progress}
            onSelectLesson={(slug) => handleSelectLesson(slug, 0)}
            onOpenOverview={() => setMode('overview')}
            mobileOpen={mobileNavOpen}
            onCloseMobile={() => setMobileNavOpen(false)}
          />

          <main className="flex-1 flex flex-col lg:flex-row gap-3.5 p-3.5 lg:overflow-hidden min-w-0">
            {/* Center Lesson Sheet (Header + Isometric Stage + Step Timeline) */}
            <section
              aria-label="Interactive lesson stage"
              className="sheet-surface flex-1 min-w-0 rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5 lg:overflow-y-auto"
            >
              {/* Lesson Header with clean unboxed metadata + Easy/Technical Switcher */}
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11.5px] text-[var(--muted)]">
                  <span>
                    {activeLesson.moduleNumber}. {activeLesson.moduleTitle} / Lesson{' '}
                    {activeLesson.lessonIndexInModule} of {activeLesson.totalInModule}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-2">
                      <span>{activeLesson.durationMin} min</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeLesson.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeLesson.steps.length} steps</span>
                    </div>
                    <ReadingModeToggle
                      readingMode={readingMode}
                      onChange={setReadingMode}
                      compact
                    />
                  </div>
                </div>

                <h1 className="font-display text-2xl sm:text-[28px] font-extrabold tracking-tight text-[var(--ink)] leading-tight text-balance">
                  {activeLesson.title}
                </h1>
                <p className="text-[13.5px] text-[var(--muted)] leading-snug">
                  {renderInlineRichText(
                    readingMode === 'easy' && EASY_LESSONS[activeLesson.slug]?.subtitle
                      ? EASY_LESSONS[activeLesson.slug].subtitle
                      : activeLesson.subtitle
                  )}
                </p>
              </div>

              <IsometricStage
                metrics={activeStep.metrics}
                nodes={activeStep.nodes}
                edges={activeStep.edges}
                legend={activeStep.legend}
                paused={paused}
                replayKey={replayKey}
                onReplay={() => setReplayKey((k) => k + 1)}
                onTogglePause={() => setPaused((p) => !p)}
                isDark={isDark}
                stepKey={`${activeLesson.slug}-${activeStep.number}`}
              />

              <StepTimeline
                steps={activeLesson.steps}
                currentIndex={safeStepIndex}
                onSelectStep={(idx) => {
                  setStepIndex(idx);
                  setReplayKey((k) => k + 1);
                }}
              />
            </section>

            {/* Right Guide Rail */}
            <GuideRail
              lesson={activeLesson}
              step={activeStep}
              stepIndex={safeStepIndex}
              totalSteps={activeLesson.steps.length}
              readingMode={readingMode}
              nextLessonTitle={nextLesson?.title}
              onPrev={handlePrevStep}
              onNext={handleNextStep}
            />
          </main>
        </div>
      ) : (
        <main className="flex-1 overflow-y-auto">
          {mode === 'overview' && (
            <OverviewView
              modules={COURSE_MODULES}
              readingMode={readingMode}
              onChangeReadingMode={setReadingMode}
              onStartLesson={(slug) => handleSelectLesson(slug, 0)}
              onOpenLab={() => setMode('lab')}
              onOpenConsole={() => setMode('console')}
              onOpenEvidence={() => {
                setBlueprintTab('evidence');
                setMode('blueprint');
              }}
              isDark={isDark}
            />
          )}
          {mode === 'lab' && (
            <AinebLabView
              isDark={isDark}
              readingMode={readingMode}
              onChangeReadingMode={setReadingMode}
            />
          )}
          {mode === 'console' && (
            <ConsoleUiView
              readingMode={readingMode}
              onChangeReadingMode={setReadingMode}
              onOpenLesson={(slug) => handleSelectLesson(slug, 0)}
              onOpenLab={() => setMode('lab')}
              isDark={isDark}
            />
          )}
          {mode === 'cheatsheets' && <CheatsheetsView />}
          {mode === 'blueprint' && (
            <BlueprintSpecView key={blueprintTab} initialTab={blueprintTab} />
          )}
        </main>
      )}

      {/* Command Palette Search Modal */}
      <SearchModal
        open={searchOpen}
        items={searchItems}
        onClose={() => setSearchOpen(false)}
        onSelect={handleSelectSearchItem}
      />
    </div>
  );
}
