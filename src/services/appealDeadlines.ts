import { DocumentNode } from '../types/graph';

export type DeadlineRuleId =
  | 'law-210-admin'
  | 'apk-13-court'
  | 'nk-167-tax'
  | 'consumer-90-refund'
  | 'ombudsman-203';

export interface DeadlineRule {
  id: DeadlineRuleId;
  shortLabel: string;
  lawTitle: string;
  articleRef: string;
  amount: number;
  unit: 'working_days' | 'calendar_days' | 'months' | 'years';
  summary: string;
  holidayNote: string;
}

/**
 * Strictly confirmed statutory appeal/claim deadlines verified in the knowledge base.
 * Never invents unconfirmed procedural deadlines.
 */
export const CONFIRMED_DEADLINE_RULES: DeadlineRule[] = [
  {
    id: 'law-210-admin',
    shortLabel: 'Адм. жалоба (Закон № 210)',
    lawTitle: 'Закон КР от 31.07.2015 № 210 «Об основах административной деятельности и административных процедурах»',
    articleRef: 'Гл. 10 (ст. 61–62 Закона № 210)',
    amount: 30,
    unit: 'working_days',
    summary: '30 рабочих дней со дня вручения/получения административного акта (жалоба в вышестоящий орган или сам орган по закону).',
    holidayNote: 'Срок рассчитан по 5-дневной рабочей неделе (пн–пт). Официальные нерабочие праздничные дни КР по ТК КР не включаются и сдвигают дату вперёд.',
  },
  {
    id: 'apk-13-court',
    shortLabel: 'Иск в адм. суд (АПК № 13)',
    lawTitle: 'Административно-процессуальный кодекс КР от 25.01.2017 № 13',
    articleRef: 'АПК КР № 13',
    amount: 3,
    unit: 'months',
    summary: '3 месяца со дня, когда лицо узнало о нарушении права (после прохождения обязательного досудебного порядка — со дня решения по жалобе).',
    holidayNote: 'Если последний день срока приходится на нерабочий день, днём окончания срока считается следующий за ним рабочий день.',
  },
  {
    id: 'nk-167-tax',
    shortLabel: 'Налоговый спор (ст. 167 НК)',
    lawTitle: 'Налоговый кодекс КР от 18.01.2022 № 3',
    articleRef: 'ст. 167 НК КР',
    amount: 30,
    unit: 'calendar_days',
    summary: '30 календарных дней со дня вручения решения налогового органа для подачи жалобы в уполномоченный налоговый орган (ГНС).',
    holidayNote: 'При выпадении последнего дня на выходной или праздничный день окончание переносится на ближайший рабочий день.',
  },
  {
    id: 'consumer-90-refund',
    shortLabel: 'Возврат денег потребителю (ст. 21)',
    lawTitle: 'Закон КР от 10.12.1997 № 90 «О защите прав потребителей»',
    articleRef: 'ст. 19–22 Закона № 90-1997',
    amount: 10,
    unit: 'calendar_days',
    summary: '10 календарных дней на удовлетворение требования о возврате уплаченной суммы (замена товара — 7 дней, доп. проверка — 20 дней; неустойка 1%/день).',
    holidayNote: 'Срок исчисляется в календарных днях со дня предъявления письменного требования продавцу (изготовителю).',
  },
  {
    id: 'ombudsman-203',
    shortLabel: 'Жалоба Акыйкатчы (КЗ № 203)',
    lawTitle: 'Конституционный закон КР от 22.09.2025 № 203 «Об Акыйкатчы (Омбудсмене) КР»',
    articleRef: 'ст. 15 КЗ № 203-2025',
    amount: 1,
    unit: 'years',
    summary: '1 год со дня нарушения прав и свобод или со дня, когда заявителю стало о них известно.',
    holidayNote: 'Исчисляется календарным годом; при уважительных причинах пропуска возможен учёт обстоятельств при обращении.',
  },
];

export function suggestDeadlineRuleForNode(node?: DocumentNode | null): DeadlineRuleId {
  if (!node) return 'law-210-admin';
  const id = node.id.toLowerCase();
  const basis = `${node.legal_basis} ${node.refusal_and_appeal?.legal_basis ?? ''} ${node.refusal_and_appeal?.appeal_procedure ?? ''}`.toLowerCase();

  if (id.includes('consumer') || basis.includes('закон кр № 90') || basis.includes('№ 90')) {
    return 'consumer-90-refund';
  }
  if (id.includes('tax') || basis.includes('ст. 167 нк') || basis.includes('налоговый кодекс')) {
    return 'nk-167-tax';
  }
  if (id.includes('ombudsman') || basis.includes('203')) {
    return 'ombudsman-203';
  }
  if (basis.includes('апк') && !basis.includes('210')) {
    return 'apk-13-court';
  }
  return 'law-210-admin';
}

export interface DeadlineCalculationResult {
  rule: DeadlineRule;
  startDateIso: string;
  dueDateIso: string;
  dueDateFormatted: string;
  daysLeftFromToday: number;
  status: 'active' | 'urgent' | 'expired';
}

function addWorkingDays(start: Date, workingDays: number): Date {
  const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  let remaining = workingDays;
  while (remaining > 0) {
    cur.setDate(cur.getDate() + 1);
    const day = cur.getDay();
    if (day !== 0 && day !== 6) {
      remaining -= 1;
    }
  }
  return cur;
}

function adjustWeekendForward(date: Date): Date {
  const cur = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  while (cur.getDay() === 0 || cur.getDay() === 6) {
    cur.setDate(cur.getDate() + 1);
  }
  return cur;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function calculateStatutoryDeadline(
  startDateIso: string,
  ruleId: DeadlineRuleId,
  referenceToday: Date = new Date()
): DeadlineCalculationResult | null {
  if (!startDateIso) return null;
  const parts = startDateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;

  const start = new Date(parts[0], parts[1] - 1, parts[2]);
  if (Number.isNaN(start.getTime())) return null;

  const rule =
    CONFIRMED_DEADLINE_RULES.find((r) => r.id === ruleId) ??
    CONFIRMED_DEADLINE_RULES[0];

  let due: Date;
  if (rule.unit === 'working_days') {
    due = addWorkingDays(start, rule.amount);
  } else if (rule.unit === 'calendar_days') {
    due = new Date(start.getFullYear(), start.getMonth(), start.getDate() + rule.amount);
    due = adjustWeekendForward(due);
  } else if (rule.unit === 'months') {
    due = new Date(start.getFullYear(), start.getMonth() + rule.amount, start.getDate());
    due = adjustWeekendForward(due);
  } else {
    due = new Date(start.getFullYear() + rule.amount, start.getMonth(), start.getDate());
    due = adjustWeekendForward(due);
  }

  const todayMidnight = new Date(
    referenceToday.getFullYear(),
    referenceToday.getMonth(),
    referenceToday.getDate()
  );
  const diffMs = due.getTime() - todayMidnight.getTime();
  const daysLeftFromToday = Math.round(diffMs / (1000 * 60 * 60 * 24));

  const status: DeadlineCalculationResult['status'] =
    daysLeftFromToday < 0
      ? 'expired'
      : daysLeftFromToday <= 5
      ? 'urgent'
      : 'active';

  const dueDateFormatted = due.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return {
    rule,
    startDateIso,
    dueDateIso: toIsoDate(due),
    dueDateFormatted,
    daysLeftFromToday,
    status,
  };
}
