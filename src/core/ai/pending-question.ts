export const PENDING_DIVA_KEY = 'natcycle:pending-diva-question';

const MAX_AGE_MS = 60 * 60 * 1000;

export type PendingDivaQuestion = {
  question: string;
  context?: Record<string, unknown>;
  savedAt: number;
};

export function toPendingDivaQuestion(
  question: string,
  context: Record<string, unknown> | undefined,
  now: number = Date.now(),
): PendingDivaQuestion {
  return { question, ...(context ? { context } : {}), savedAt: now };
}

export function pendingDivaQuestion(raw: unknown, now: number = Date.now()): PendingDivaQuestion | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const question = typeof r.question === 'string' ? r.question.trim() : '';
  const savedAt = typeof r.savedAt === 'number' ? r.savedAt : 0;
  if (!question || now - savedAt > MAX_AGE_MS) return null;
  const context = r.context && typeof r.context === 'object' ? (r.context as Record<string, unknown>) : undefined;
  return { question, ...(context ? { context } : {}), savedAt };
}
