import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  FileText,
  Folder,
  X,
} from 'lucide-react';
import type { CourseModule } from '../types/aineb';
import type { CourseProgressSummary } from '../utils/ainebMath';

interface CourseSidebarProps {
  modules: CourseModule[];
  activeLessonSlug: string;
  completedSlugs: string[];
  progress: CourseProgressSummary;
  onSelectLesson: (slug: string) => void;
  onOpenOverview: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const CourseSidebar: React.FC<CourseSidebarProps> = ({
  modules,
  activeLessonSlug,
  completedSlugs,
  progress,
  onSelectLesson,
  onOpenOverview,
  mobileOpen,
  onCloseMobile,
}) => {
  const [openModules, setOpenModules] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(modules.map((m) => [m.id, true]))
  );
  const [progressExpanded, setProgressExpanded] = useState(false);

  const completedSet = new Set(completedSlugs);

  const toggleModule = (id: string) => {
    setOpenModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const sidebarBody = (
    <div className="flex h-full flex-col bg-[var(--paper)] text-[var(--ink)]">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2.5 border-b border-[var(--line)]">
        <div className="flex items-center gap-2">
          <Folder className="h-4 w-4 text-[var(--ink)]" aria-hidden="true" />
          <span className="font-mono-tech text-xs font-bold tracking-tight">
            AINEB Course
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono-tech text-[11px] text-[var(--muted)]">
            {progress.totalCount} lessons
          </span>
          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close course navigation"
              className="lg:hidden rounded-md p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Module Tree */}
      <nav
        aria-label="Course curriculum"
        className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-1.5"
      >
        <button
          type="button"
          onClick={() => {
            onOpenOverview();
            onCloseMobile();
          }}
          className="mb-2 flex w-full items-center gap-2 rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2.5 py-2 text-left font-mono-tech text-[12px] font-semibold text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
        >
          <Compass className="h-3.5 w-3.5 shrink-0 text-[var(--green-3)]" aria-hidden="true" />
          <span className="truncate">00. Project Introduction</span>
        </button>

        {modules.map((mod) => {
          const isOpen = openModules[mod.id] ?? false;
          const modCompleted = mod.lessons.filter((l) =>
            completedSet.has(l.slug)
          ).length;

          return (
            <div key={mod.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleModule(mod.id)}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-[var(--ink)] hover:bg-[var(--card-2)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                  )}
                  <Folder
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: mod.accentColor, fill: mod.accentColor }}
                    aria-hidden="true"
                  />
                  <span className="truncate font-mono-tech text-[12px]">
                    {mod.number}. {mod.title}
                  </span>
                </span>
                <span className="font-mono-tech text-[11px] text-[var(--muted)] shrink-0">
                  {modCompleted}/{mod.lessons.length}
                </span>
              </button>

              {isOpen && (
                <ul className="mt-1 ml-3.5 border-l border-[var(--line)] pl-2.5 space-y-1">
                  {mod.lessons.map((lesson) => {
                    const isActive = lesson.slug === activeLessonSlug;
                    const isDone = completedSet.has(lesson.slug);
                    return (
                      <li key={lesson.slug}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectLesson(lesson.slug);
                            onCloseMobile();
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[var(--green)] font-semibold text-[var(--ink)] border-[1.3px] border-[var(--ink)] shadow-[1.5px_2px_0_var(--drop)]'
                              : 'text-[var(--ink-2)] hover:bg-[var(--card-2)]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {isDone ? (
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-[var(--green-3)]"
                                aria-label="Completed"
                              />
                            ) : (
                              <FileText
                                className="h-3.5 w-3.5 shrink-0 opacity-70"
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate font-mono-tech">
                              {lesson.title}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Progress Drawer + Theme Toggle */}
      <div className="border-t border-[var(--line)] bg-[var(--paper-2)] p-3 space-y-2">
        {progressExpanded && (
          <div className="rounded-lg border border-[var(--line)] bg-[var(--sheet)] p-2.5 space-y-1.5 mb-2 animate-value-in">
            <div className="flex items-center justify-between font-mono-tech text-[11px] font-semibold text-[var(--muted)] pb-1 border-b border-[var(--line-soft)]">
              <span>Module breakdown</span>
              <span>{progress.percent}%</span>
            </div>
            {progress.perModule.map((m) => (
              <div
                key={m.moduleId}
                className="flex items-center justify-between font-mono-tech text-[11px]"
              >
                <span className="truncate text-[var(--ink-2)] pr-2">{m.title}</span>
                <span className="text-[var(--muted)] shrink-0">
                  {m.completed}/{m.total}
                </span>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          aria-expanded={progressExpanded}
          onClick={() => setProgressExpanded((v) => !v)}
          className="flex w-full items-center justify-between rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-3 py-2 font-mono-tech text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
        >
          <span>Progress</span>
          <span className="flex items-center gap-1.5 text-[var(--muted)]">
            <span>
              {progress.completedCount} / {progress.totalCount}
            </span>
            {progressExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        aria-label="Course Sidebar"
        className="hidden lg:block w-[268px] shrink-0 border-r border-[var(--line)] h-full"
      >
        {sidebarBody}
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile Course Navigation"
            className="relative z-50 w-[280px] max-w-[85vw] h-full border-r-[1.5px] border-[var(--ink)] shadow-2xl"
          >
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
};
