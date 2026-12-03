import { Info } from 'lucide-react';
import { useState } from 'react';
import { documents } from '../services/knowledgeBase';
import { tr, type Lang } from '../i18n/chrome';

export type Audience = 'citizens' | 'lawyers' | 'state' | 'researchers';

const KEY = 'kg-atlas-audience';

const AUDIENCES: Array<{ id: Audience; label: string; status: 'active' | 'soon' | 'later' }> = [
  { id: 'citizens', label: 'Граждане', status: 'active' },
  { id: 'lawyers', label: 'Юристы', status: 'soon' },
  { id: 'state', label: 'Госорганы', status: 'soon' },
  { id: 'researchers', label: 'Исследователи', status: 'later' },
];

const NOTE: Record<Audience, string> = {
  citizens: '',
  lawyers: 'Открыто «Законодательство»: реестр актов, редакции и отмены. Отдельный режим юриста в работе.',
  state: 'Открыты «Учреждения»: органы и их полномочия. Отдельный режим госоргана в работе.',
  researchers: 'Режим для исследователей будет позже: нужна выгрузка данных. Пока открыт режим граждан.',
};

export function readAudience(): Audience {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'lawyers' || v === 'state' || v === 'researchers' ? v : 'citizens';
  } catch {
    return 'citizens';
  }
}

/** Latest verification date in the base: shown so people know how fresh the data is. */
function dataAsOf(): string {
  const dates = documents.map((d) => d.last_verified).filter(Boolean).sort();
  const last = dates[dates.length - 1];
  if (!last) return '';
  const m = last.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : last;
}

export function AudienceBar({
  audience,
  onChange,
  lang = 'ru',
}: {
  audience: Audience;
  onChange: (a: Audience) => void;
  lang?: Lang;
}) {
  const t = tr(lang);
  const labelOf: Record<Audience, string> = { citizens: t.citizens, lawyers: t.lawyers, state: t.state, researchers: t.researchers };
  const [hint, setHint] = useState<string>('');

  const pick = (a: Audience) => {
    try {
      localStorage.setItem(KEY, a);
    } catch {
      /* ignore */
    }
    onChange(a);
    setHint(NOTE[a]);
  };

  return (
    <div className="shrink-0 border-b border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#10151C]">
      <div className="flex items-center gap-2 px-3 sm:px-6 py-2 overflow-x-auto custom-scrollbar">
        <span className="text-[11px] text-stone-500 dark:text-slate-400 shrink-0">{t.audience}</span>
        {AUDIENCES.map((a) => {
          const active = audience === a.id;
          return (
            <button
              key={a.id}
              type="button"
              aria-pressed={active}
              onClick={() => pick(a.id)}
              className={`shrink-0 min-h-11 sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full border transition-colors cursor-pointer ${
                active
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-stone-200 dark:border-white/12 text-stone-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/5'
              }`}
            >
              <span>{labelOf[a.id]}</span>
              {a.status !== 'active' && (
                <span className={`text-[10px] ${active ? 'text-blue-100' : 'text-stone-400 dark:text-slate-500'}`}>
                  {a.status === 'soon' ? t.soon : t.later}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {audience === 'citizens' && (
        <div className="flex items-start gap-2 px-3 sm:px-6 pb-2 text-[11px] leading-relaxed text-stone-600 dark:text-slate-300">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-stone-400" />
          <span>
            {/* phones: one line; wider screens: the full note */}
            <span className="sm:hidden">
              Справочник, не юридическая консультация. Данные сверены по {dataAsOf() || 'последней проверке'}.
            </span>
            <span className="hidden sm:inline">
              Справочник, а не юридическая консультация. Сроки, пошлины и перечень документов уточняйте в
              ведомстве или на{' '}
              <a
                href="https://cbd.minjust.gov.kg"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-blue-600 dark:hover:text-blue-400"
              >
                cbd.minjust.gov.kg
              </a>
              . Данные сверены по {dataAsOf() || 'последней проверке'}.
            </span>
          </span>
        </div>
      )}

      {hint && audience !== 'citizens' && (
        <div className="px-3 sm:px-6 pb-2 text-[11px] text-amber-700 dark:text-amber-300">{hint}</div>
      )}
      {hint && audience === 'citizens' && (
        <div className="px-3 sm:px-6 pb-2 text-[11px] text-stone-500 dark:text-slate-400">Вы в режиме граждан.</div>
      )}
    </div>
  );
}
