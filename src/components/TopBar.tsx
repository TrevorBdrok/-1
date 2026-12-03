import { useState } from 'react';
import { ListChecks, Moon, Search, Sun } from 'lucide-react';
import { ru } from '../i18n/ru';
import { GraphMode } from '../types/graph';

interface TopBarProps {
  activeMode: GraphMode;
  onSelectMode: (mode: GraphMode) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onOpenStart: () => void;
}

export const MODE_ORDER: GraphMode[] = [
  'documents',
  'roadmap',
  'legislation',
  'authorities',
  'procedures',
  'appeals',
];

/** Main sections stay in the bar; the rest live under "Ещё". */
export const PRIMARY_MODES: GraphMode[] = ['documents', 'roadmap'];
export const MORE_MODES: GraphMode[] = MODE_ORDER.filter((m) => !PRIMARY_MODES.includes(m));

export function TopBar({
  activeMode,
  onSelectMode,
  theme,
  onToggleTheme,
  onOpenSearch,
  onOpenStart,
}: TopBarProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  return (
    <header className="no-print h-14 shrink-0 flex items-center justify-between gap-4 xl:gap-8 px-4 xl:px-6 border-b border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] transition-colors">
      {/* Zone 1: Brand wordmark (single line, no extra badges) */}
      <button
        type="button"
        onClick={() => onSelectMode('documents')}
        className="text-sm xl:text-base font-semibold tracking-tight text-stone-900 dark:text-[#E6EDF3] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500 rounded-sm"
      >
        {ru.appTitle}
      </button>

      {/* Zone 2: Concise single-line mode links */}
      <nav
        aria-label="Режимы карты"
        className="hidden lg:flex items-center gap-4 xl:gap-6 overflow-x-auto"
      >
        {PRIMARY_MODES.map((modeKey) => {
          const mode = ru.modes[modeKey];
          const isActive = activeMode === modeKey;
          return (
            <button
              key={modeKey}
              type="button"
              onClick={() => onSelectMode(modeKey)}
              className={`relative py-4 text-[13px] xl:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-blue-500 ${
                isActive
                  ? 'text-stone-950 dark:text-white'
                  : mode.status === 'active'
                  ? 'text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white'
                  : 'text-stone-400 dark:text-slate-500 hover:text-stone-700 dark:hover:text-slate-300'
              }`}
            >
              {mode.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400"
                />
              )}
            </button>
          );
        })}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className={`relative py-4 text-[13px] xl:text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
              MORE_MODES.includes(activeMode)
                ? 'text-stone-950 dark:text-white'
                : 'text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            Ещё
            {MORE_MODES.includes(activeMode) && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400"
              />
            )}
          </button>
          {moreOpen && (
            <div className="absolute left-0 top-full z-50 mt-1 min-w-[220px] rounded-lg border border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] shadow-lg p-1">
              {MORE_MODES.map((modeKey) => (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => {
                    onSelectMode(modeKey);
                    setMoreOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm cursor-pointer ${
                    activeMode === modeKey
                      ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                      : 'text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/5'
                  }`}
                >
                  {ru.modes[modeKey].label}
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* Zone 3: start screen, search button and theme toggle */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenStart}
          aria-label="Что вам нужно? Выбрать жизненную ситуацию"
          title="Что вам нужно?"
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ListChecks className="w-3.5 h-3.5 sm:hidden" />
          <span className="hidden sm:inline">Что вам нужно?</span>
        </button>
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Поиск по атласу"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/5 cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Поиск</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? ru.ui.lightTheme : ru.ui.darkTheme}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span>{ru.ui.lightTheme}</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-slate-600" />
              <span>{ru.ui.darkTheme}</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
