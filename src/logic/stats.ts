// Журнал тренировок — как stats.cpp: тренажёр, секунды, счёт (-1 — без счёта), доиграл ли, время.
// Короче 5 секунд — не считается.
import type { TrainerKey } from './catalog';

export interface JournalEntry {
  tr: TrainerKey;
  sec: number;
  score: number;
  done: boolean;
  ts: number; // unix, секунды
  seq?: number; // номер записи для отправки в кабинет «Тебе слово» (растёт, не повторяется)
}

export interface TrainerStats {
  count: number;
  doneCount: number;
  seconds: number;
  best: number; // -1 — нет счёта
  lastTs: number;
}

export const MIN_SEC = 5;
export const JOURNAL_MAX = 3000;

export function addEntry(journal: JournalEntry[], e: JournalEntry): JournalEntry[] {
  if (e.sec < MIN_SEC) return journal;
  const next = [...journal, e];
  return next.length > JOURNAL_MAX ? next.slice(next.length - JOURNAL_MAX) : next;
}

export function aggregate(journal: readonly JournalEntry[]): Partial<Record<TrainerKey, TrainerStats>> {
  const out: Partial<Record<TrainerKey, TrainerStats>> = {};
  for (const e of journal) {
    const s = (out[e.tr] ??= { count: 0, doneCount: 0, seconds: 0, best: -1, lastTs: 0 });
    s.count++;
    if (e.done) s.doneCount++;
    s.seconds += e.sec;
    if (e.done && e.score > s.best) s.best = e.score;
    s.lastTs = Math.max(s.lastTs, e.ts);
  }
  return out;
}

/** Дней подряд с тренировками, считая сегодня (или вчера, если сегодня ещё не было). */
export function streakDays(journal: readonly JournalEntry[], now = Date.now()): number {
  const day = (ts: number) => {
    const d = new Date(ts * 1000);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  };
  const days = new Set(journal.map((e) => day(e.ts)));
  let n = 0;
  const d = new Date(now);
  if (!days.has(day(d.getTime() / 1000))) d.setDate(d.getDate() - 1);
  while (days.has(day(d.getTime() / 1000))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
