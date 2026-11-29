import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { ru } from '../../i18n/ru';
import { detectQuerySynonymHint } from '../../services/searchSynonyms';
import {
  ImplementationState,
  Source,
  VerificationStatus,
} from '../../types/graph';

export function getPlainVerificationDescription(
  status: VerificationStatus
): string {
  if (status === 'CONFIRMED') {
    return 'Проверено до точной статьи действующего закона или ПКМ КР.';
  }
  if (status === 'PARTIALLY_CONFIRMED') {
    return 'Основной закон подтверждён, но тариф, подзаконный бланк или отдельный подпункт уточняйте при обращении.';
  }
  return 'Требует проверки: прямая ссылка на статью действующего акта ещё не подтверждена.';
}

export function VerificationMeta({
  status,
  showText = true,
  plain = false,
}: {
  status: VerificationStatus;
  showText?: boolean;
  plain?: boolean;
}) {
  const Icon =
    status === 'CONFIRMED'
      ? CheckCircle2
      : status === 'PARTIALLY_CONFIRMED'
      ? AlertTriangle
      : HelpCircle;

  const colorClass =
    status === 'CONFIRMED'
      ? 'text-emerald-600 dark:text-emerald-400'
      : status === 'PARTIALLY_CONFIRMED'
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-slate-500 dark:text-slate-400';

  const label = plain
    ? status === 'CONFIRMED'
      ? 'Проверено до статьи НПА'
      : status === 'PARTIALLY_CONFIRMED'
      ? 'База верна, детали уточнить'
      : 'Требует проверки'
    : ru.verification[status].label;

  return (
    <span
      title={getPlainVerificationDescription(status)}
      className="inline-flex items-center gap-1 whitespace-nowrap"
    >
      <Icon className={`w-3.5 h-3.5 shrink-0 ${colorClass}`} />
      {showText && (
        <span className="text-stone-600 dark:text-slate-300">{label}</span>
      )}
    </span>
  );
}

export function LegalStatusLabel({
  status,
}: {
  status: Source['legal_status'];
}) {
  const colorClass =
    status === 'Действующий'
      ? 'text-emerald-700 dark:text-emerald-400'
      : status === 'Переходный период'
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-rose-700 dark:text-rose-400';

  return (
    <span className={`font-medium whitespace-nowrap ${colorClass}`}>
      {status}
    </span>
  );
}

export function CautionNotice({
  status,
  showConfirmed = false,
}: {
  status: VerificationStatus;
  showConfirmed?: boolean;
}) {
  if (status === 'CONFIRMED' && !showConfirmed) return null;

  const Icon =
    status === 'CONFIRMED'
      ? CheckCircle2
      : status === 'UNVERIFIED'
      ? HelpCircle
      : AlertTriangle;
  const colorClass =
    status === 'CONFIRMED'
      ? 'text-emerald-600 dark:text-emerald-400'
      : status === 'UNVERIFIED'
      ? 'text-slate-500 dark:text-slate-400'
      : 'text-amber-600 dark:text-amber-400';

  return (
    <div className="p-3.5 rounded-lg border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-xs leading-relaxed text-stone-700 dark:text-slate-300 flex items-start gap-2.5">
      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${colorClass}`} />
      <div className="space-y-0.5">
        <div className="font-medium text-stone-900 dark:text-white">
          {status === 'CONFIRMED'
            ? 'Проверено до статьи действующего НПА КР'
            : status === 'PARTIALLY_CONFIRMED'
            ? 'Базовая норма подтверждена; отдельные детали уточните при подаче'
            : 'Предварительная карточка: норма требует сверки'}
        </div>
        <div className="text-[11px] text-stone-600 dark:text-slate-400">
          {getPlainVerificationDescription(status)}
        </div>
      </div>
    </div>
  );
}

export function SynonymMatchHint({ query }: { query: string }) {
  const hint = detectQuerySynonymHint(query);
  if (!hint) return null;
  return (
    <div className="flex items-start gap-1.5 text-[11px] text-blue-700 dark:text-blue-300 leading-snug pt-0.5">
      <Sparkles className="w-3 h-3 mt-0.5 shrink-0" />
      <span>Учтён синоним: {hint}</span>
    </div>
  );
}

export function SourceListBlock({
  sources,
  emptyText = 'Источники ещё не привязаны.',
  onSelectSource,
}: {
  sources: Source[];
  emptyText?: string;
  onSelectSource?: (sourceId: string) => void;
}) {
  if (sources.length === 0) {
    return (
      <p className="text-xs text-stone-500 dark:text-slate-400">{emptyText}</p>
    );
  }

  return (
    <div className="space-y-2.5">
      {sources.map((src) => (
        <article
          key={src.id}
          className="p-3.5 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] space-y-2"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400 font-mono-tabular">
            <span>
              {src.document_number}
              {src.document_date ? ` · ${src.document_date}` : ''}
            </span>
            <LegalStatusLabel status={src.legal_status} />
          </div>

          <h4 className="text-sm font-medium text-stone-900 dark:text-white leading-snug">
            {src.title}
          </h4>

          <div className="text-xs text-stone-600 dark:text-slate-300 space-y-1">
            <div>
              <span className="font-medium text-stone-800 dark:text-slate-200">
                Норма:
              </span>{' '}
              {src.article}
            </div>
            <div>
              <span className="font-medium text-stone-800 dark:text-slate-200">
                Содержание:
              </span>{' '}
              {src.paragraph}
            </div>
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-4">
            <a
              href={src.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              <span>{ru.ui.openSource}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            {onSelectSource && (
              <button
                type="button"
                onClick={() => onSelectSource(src.id)}
                className="text-xs font-medium text-stone-600 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white hover:underline cursor-pointer"
              >
                Карточка акта
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

export const IMPLEMENTATION_STATE_LABELS: Record<ImplementationState, string> = {
  'полностью реализован': 'Полностью реализован',
  'частично реализован': 'Частично реализован',
  'ожидает подзаконного акта': 'Ожидает подзаконного акта',
  'переходный период': 'Переходный период',
  'не требуется': 'Не требуется',
};
