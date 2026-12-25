const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const NEARBY_EVENTS_M = 25_000;

type RawEvent = {
  status?: string;
  isHidden?: boolean;
  isIndefinite?: boolean;
  startDate?: string;
  endDate?: string | null;
};

export function happensThisWeek(e: RawEvent, now = Date.now()): boolean {
  if ((e.status && e.status !== 'active') || e.isHidden || e.isIndefinite || !e.startDate) return false;
  const start = new Date(e.startDate).getTime();
  const end = e.endDate ? new Date(e.endDate).getTime() : start;
  return start <= now + WEEK_MS && end >= now;
}
