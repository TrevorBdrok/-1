import { Moon, Search, Sun } from 'lucide-react';
import { ru } from '../i18n/ru';
import { GraphMode } from '../types/graph';

interface TopBarProps {
  activeMode: GraphMode;
  onSelectMode: (mode: GraphMode) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
}

const MODE_ORDER: GraphMode[] = [
  'documents',
  'legislation',
  'authorities',
  'procedures',
  'appeals',
];

export function TopBar({
  activeMode,
  onSelectMode,
  theme,
  onToggleTheme,
  onOpenSearch,
}: TopBarProps) {
  return (
    <header className="h-14 shrink-0 flex items-center justify-between gap-3 lg:gap-8 px-3 sm:px-6 border-b border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] transition-colors">
      {/* Zone 1: Brand wordmark (single line, no extra badges) */}
      <button
        type="button"
        onClick={() => onSelectMode('documents')}
        className="hidden sm:block text-base font-semibold tracking-tight text-stone-900 dark:text-[#E6EDF3] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500 rounded-sm"
      >
        {ru.appTitle}
      </button>

      {/* Zone 2: Concise single-line mode links */}
      <nav
        aria-label="Режимы карты"
        className="hidden lg:flex items-center gap-6 overflow-x-auto"
      >
        {MODE_ORDER.map((modeKey) => {
          const mode = ru.modes[modeKey];
          const isActive = activeMode === modeKey;
          return (
            <button
              key={modeKey}
              type="button"
              onClick={() => onSelectMode(modeKey)}
              className={`relative py-4 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-blue-500 ${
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
      </nav>

      {/* Compact mode switcher for small screens */}
      <select
        aria-label="Режим карты"
        value={activeMode}
        onChange={(e) => onSelectMode(e.target.value as GraphMode)}
        className="lg:hidden min-w-0 flex-1 max-w-[11rem] px-2 py-1.5 text-xs rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-800 dark:text-slate-200"
      >
        {MODE_ORDER.map((m) => (
          <option key={m} value={m}>
            {ru.modes[m].label}
          </option>
        ))}
      </select>

      {/* Zone 3: search + theme */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Поиск по атласу"
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-500 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Поиск</span>
          <kbd className="hidden md:inline px-1.5 py-0.5 rounded border border-stone-300 dark:border-white/15 text-[10px] font-mono-tabular text-stone-500 dark:text-slate-400">
            Ctrl K
          </kbd>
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
              <span className="hidden sm:inline">{ru.ui.lightTheme}</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-slate-600" />
              <span className="hidden sm:inline">{ru.ui.darkTheme}</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
