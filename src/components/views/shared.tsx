import { ArrowLeft, Search, X } from 'lucide-react';
import { ReactNode } from 'react';

/** "2025-07-17" → "17.07.2025"; anything else is returned untouched. */
export function fmtDate(value: string | undefined | null): string {
  if (!value) return '';
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : value;
}

export function ViewFrame({
  title,
  subtitle,
  toolbar,
  children,
}: {
  title: string;
  subtitle: string;
  toolbar?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="flex-1 min-h-0 flex flex-col bg-[#F7F5F0] dark:bg-[#0D1117]">
      <div className="shrink-0 px-4 sm:px-8 pt-6 pb-4 border-b border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] space-y-4">
        <div className="space-y-1 max-w-4xl">
          <h1 className="text-xl font-semibold text-stone-950 dark:text-white">{title}</h1>
          <p className="text-sm leading-relaxed text-stone-600 dark:text-slate-300">{subtitle}</p>
        </div>
        {toolbar}
      </div>
      <div className="flex-1 min-h-0">{children}</div>
    </main>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative w-full sm:w-80">
      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 dark:text-slate-500 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full pl-9 pr-8 py-2 text-sm rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 transition-colors"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Очистить поиск"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export function Pill({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
        active
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
          : 'border-stone-200 dark:border-white/12 text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/5'
      }`}
    >
      <span>{children}</span>
      {count !== undefined && (
        <span className="font-mono-tabular text-[11px] opacity-70">{count}</span>
      )}
    </button>
  );
}

const STATUS_TONES = {
  green: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/12',
  amber: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/12',
  rose: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/12',
  slate: 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/8',
  sky: 'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-500/12',
};

export function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: keyof typeof STATUS_TONES;
}) {
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium whitespace-nowrap ${STATUS_TONES[tone]}`}
    >
      {label}
    </span>
  );
}

export function legalTone(status: string): keyof typeof STATUS_TONES {
  if (status === 'Действующий' || status === 'Действующая редакция') return 'green';
  if (status === 'Переходный период' || status === 'Отложенное вступление') return 'sky';
  if (status === 'Утратил силу' || status === 'Утратила силу') return 'rose';
  if (status === 'Приостановлена') return 'amber';
  return 'slate';
}

/** List on the left, details on the right; on narrow screens the detail replaces the list. */
export function MasterDetail({
  list,
  detail,
  hasSelection,
  onBack,
  emptyDetail,
}: {
  list: ReactNode;
  detail: ReactNode;
  hasSelection: boolean;
  onBack: () => void;
  emptyDetail: ReactNode;
}) {
  return (
    <div className="h-full flex min-h-0">
      <div
        className={`${
          hasSelection ? 'hidden lg:block' : 'block'
        } w-full lg:w-[26rem] xl:w-[30rem] shrink-0 overflow-y-auto custom-scrollbar border-r border-stone-200 dark:border-white/10`}
      >
        {list}
      </div>
      <div
        className={`${
          hasSelection ? 'block' : 'hidden lg:flex'
        } flex-1 min-w-0 overflow-y-auto custom-scrollbar bg-white dark:bg-[#151B23]`}
      >
        {hasSelection ? (
          <div className="max-w-3xl mx-auto p-5 sm:p-8 space-y-5">
            <button
              type="button"
              onClick={onBack}
              className="lg:hidden inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>К списку</span>
            </button>
            {detail}
          </div>
        ) : (
          <div className="m-auto p-8 text-center max-w-sm">{emptyDetail}</div>
        )}
      </div>
    </div>
  );
}
