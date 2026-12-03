/** Freshness of a verification date (YYYY-MM-DD). Returns null when the date is missing or invalid. */
export type Freshness = 'recent' | 'stale';

export function freshnessOf(date: string | undefined, now: Date = new Date()): Freshness | null {
  if (!date) return null;
  const m = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const then = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const days = (now.getTime() - then.getTime()) / 86_400_000;
  return days <= 180 ? 'recent' : 'stale';
}

export const FRESHNESS_LABEL: Record<Freshness, string> = {
  recent: 'проверено недавно',
  stale: 'давно не проверялось',
};
