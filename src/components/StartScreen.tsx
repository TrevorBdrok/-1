import { ArrowRight, Map as MapIcon, X } from 'lucide-react';
import { LIFE_SITUATIONS } from '../services/searchSynonyms';
import { tr, type Lang } from '../i18n/chrome';

const SEEN_KEY = 'kg-atlas-start-seen';

export function readStartSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    /* storage unavailable: the screen will show again next time */
  }
}

interface StartScreenProps {
  onPickSituation: (goalId: string, autoOpenAppeal?: boolean) => void;
  onOpenMap: () => void;
  lang?: Lang;
}

/** First screen: "What do you need?" — each card opens the step-by-step route for that situation. */
export function StartScreen({ onPickSituation, onOpenMap, lang = 'ru' }: StartScreenProps) {
  const t = tr(lang);
  const close = () => {
    markSeen();
    onOpenMap();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-[#F7F5F0] dark:bg-[#0D1117] px-4 py-8 sm:py-12">
      <div className="w-full max-w-2xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold text-stone-950 dark:text-white">{t.startTitle}</h1>
            <p className="text-sm leading-relaxed text-stone-600 dark:text-slate-300">
              {t.startLead}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Закрыть и открыть карту"
            className="p-2 rounded-lg text-stone-500 hover:text-stone-900 dark:text-slate-400 dark:hover:text-white hover:bg-white dark:hover:bg-white/5 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2">
          {LIFE_SITUATIONS.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => {
                  markSeen();
                  onPickSituation(s.goalId, s.autoOpenAppeal);
                }}
                className="group w-full min-h-[56px] text-left p-4 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer"
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0 space-y-1">
                    <span className="block text-sm font-semibold text-stone-900 dark:text-white leading-snug">
                      {s.title}
                    </span>
                    <span className="block text-xs leading-relaxed text-stone-500 dark:text-slate-400">
                      {s.subtitle}
                    </span>
                  </span>
                  <ArrowRight className="w-4 h-4 mt-0.5 shrink-0 text-stone-400 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                </span>
              </button>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={close}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-white/15 text-sm font-medium text-stone-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/5 cursor-pointer"
        >
          <MapIcon className="w-4 h-4" />
          <span>{t.openMap}</span>
        </button>
      </div>
    </div>
  );
}
