/** Undo history. Changes with the same key close together (like typing one word) become one undo step. */
export interface History<T> {
  past: T[];
  now: T;
  key: string | null;
  at: number;
}

export const HISTORY_LIMIT = 60;
/** Changes with the same key within this time are one step. */
export const MERGE_MS = 1200;

export function startHistory<T>(value: T): History<T> {
  return { past: [], now: value, key: null, at: 0 };
}

export function record<T>(h: History<T>, value: T, key: string | null, time: number): History<T> {
  if (Object.is(value, h.now)) return h;
  if (key && key === h.key && time - h.at < MERGE_MS) return { ...h, now: value, at: time };
  return { past: [...h.past, h.now].slice(-HISTORY_LIMIT), now: value, key, at: time };
}

export function undo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], key: null, at: 0 };
}
