import { AlertCircle, CalendarClock, CheckCircle2, Clock } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  calculateStatutoryDeadline,
  CONFIRMED_DEADLINE_RULES,
  DeadlineRuleId,
  suggestDeadlineRuleForNode,
} from '../../services/appealDeadlines';
import { DocumentNode } from '../../types/graph';

interface AppealDeadlineCalculatorProps {
  node?: DocumentNode | null;
  compact?: boolean;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function AppealDeadlineCalculator({
  node,
  compact = false,
}: AppealDeadlineCalculatorProps) {
  const suggestedRuleId = useMemo(
    () => suggestDeadlineRuleForNode(node),
    [node]
  );

  const [ruleId, setRuleId] = useState<DeadlineRuleId>(suggestedRuleId);
  const [startDateIso, setStartDateIso] = useState<string>(() => getTodayIso());

  useEffect(() => {
    setRuleId(suggestedRuleId);
  }, [suggestedRuleId]);

  const result = useMemo(
    () => calculateStatutoryDeadline(startDateIso, ruleId),
    [startDateIso, ruleId]
  );

  const statusText = useMemo(() => {
    if (!result) return '';
    if (result.daysLeftFromToday < 0) {
      return `Срок истёк ${Math.abs(result.daysLeftFromToday)} дн. назад (возможно ходатайство о восстановлении при уважительных причинах)`;
    }
    if (result.daysLeftFromToday === 0) {
      return 'Последний день подачи жалобы — сегодня';
    }
    if (result.daysLeftFromToday <= 5) {
      return `Осталось ${result.daysLeftFromToday} календ. дн. — подавайте без отлагательств`;
    }
    return `В запасе ${result.daysLeftFromToday} календ. дн. от сегодняшней даты`;
  }, [result]);

  return (
    <section
      aria-label="Калькулятор сроков обжалования"
      className={`rounded-xl border border-stone-200 dark:border-white/10 bg-stone-50/80 dark:bg-[#0D1117] ${
        compact ? 'p-3.5 space-y-3' : 'p-5 space-y-4'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="text-xs font-semibold text-stone-900 dark:text-white inline-flex items-center gap-1.5">
            <CalendarClock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Калькулятор сроков обжалования</span>
          </h3>
          <p className="text-[11px] text-stone-500 dark:text-slate-400 leading-snug">
            Расчёт строго по подтверждённым срокам НПА КР.
          </p>
        </div>
      </div>

      <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
        <label className="space-y-1 block">
          <span className="text-[11px] font-medium text-stone-600 dark:text-slate-300 block">
            Дата вручения отказа / нарушения
          </span>
          <input
            type="date"
            value={startDateIso}
            onChange={(e) => setStartDateIso(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs font-mono-tabular rounded-md border border-stone-200 dark:border-white/12 bg-white dark:bg-[#151B23] text-stone-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
          />
        </label>

        <label className="space-y-1 block">
          <span className="text-[11px] font-medium text-stone-600 dark:text-slate-300 block">
            Применимая норма НПА
          </span>
          <select
            value={ruleId}
            onChange={(e) => setRuleId(e.target.value as DeadlineRuleId)}
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-stone-200 dark:border-white/12 bg-white dark:bg-[#151B23] text-stone-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
          >
            {CONFIRMED_DEADLINE_RULES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.shortLabel}
              </option>
            ))}
          </select>
        </label>
      </div>

      {result && (
        <div className="p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[11px] text-stone-500 dark:text-slate-400">
              Крайний день подачи:
            </span>
            <span className="text-sm font-semibold font-mono-tabular text-stone-950 dark:text-white">
              {result.dueDateFormatted}
            </span>
          </div>

          <div
            className={`flex items-start gap-1.5 text-xs font-medium ${
              result.status === 'expired'
                ? 'text-rose-700 dark:text-rose-400'
                : result.status === 'urgent'
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {result.status === 'expired' ? (
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            ) : result.status === 'urgent' ? (
              <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            )}
            <span>{statusText}</span>
          </div>

          <div className="pt-2 border-t border-stone-200/80 dark:border-white/10 space-y-1 text-[11px] text-stone-600 dark:text-slate-300 leading-relaxed">
            <div>
              <span className="font-medium text-stone-800 dark:text-slate-200">
                Основание ({result.rule.articleRef}):
              </span>{' '}
              {result.rule.summary}
            </div>
            <div className="text-stone-500 dark:text-slate-400">
              {result.rule.holidayNote}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
