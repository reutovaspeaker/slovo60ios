// Связь с кабинетом «Тебе слово» (lk.tebeslovo.ru) — чистая логика без сети и памяти телефона.
// Приложение выходит на связь как карманный тренажёр СЛОВО60: свой код устройства (K7M2-9QXA)
// и свой секретный ключ; протокол — /api/device/* (см. репозиторий кабинета, README «Тренажёры СЛОВО60»).

import type { JournalEntry } from './stats';
import type { TrainerKey } from './catalog';

export const API = 'https://lk.tebeslovo.ru';
export const APP_VERSION = '1.1.0';

/** Алфавит кода — тот же, что у устройства: без похожих знаков (0/O, 1/I/L). */
export const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const CODE_RE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/;

/** Случайные байты: в браузере — crypto, иначе (старые телефоны без crypto) — Math.random. */
export function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n);
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c?.getRandomValues) c.getRandomValues(out);
  else for (let i = 0; i < n; i++) out[i] = Math.floor(Math.random() * 256);
  return out;
}

/** Код устройства «XXXX-XXXX» из 8 случайных байт. */
export function makeCode(bytes: Uint8Array = randomBytes(8)): string {
  let s = '';
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return `${s.slice(0, 4)}-${s.slice(4)}`;
}

/** Секретный ключ: 64 шестнадцатеричных знака. */
export function makeKey(bytes: Uint8Array = randomBytes(32)): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** В кабинете телесуфлёр называется prompter (как в прошивке), в приложении — tele. */
export function serverTrainer(tr: TrainerKey): string {
  return tr === 'tele' ? 'prompter' : tr;
}

export interface ServerEvent {
  seq: number;
  tr: string;
  sec: number;
  score: number | null;
  done: boolean;
  ts: number;
}

/** Записи журнала, которые сервер ещё не подтвердил (seq > ack), по порядку, не больше max. */
export function pendingEvents(journal: readonly JournalEntry[], ack: number, max = 200): ServerEvent[] {
  return journal
    .filter((e) => typeof e.seq === 'number' && e.seq > ack)
    .sort((a, b) => (a.seq as number) - (b.seq as number))
    .slice(0, max)
    .map((e) => ({ seq: e.seq as number, tr: serverTrainer(e.tr), sec: Math.round(e.sec), score: e.score >= 0 ? e.score : null, done: e.done, ts: e.ts }));
}

/** Рекорды тренажёров со счётом — как их считает приложение (лучший доигранный раунд). */
export function recordsOf(journal: readonly JournalEntry[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of journal) {
    if (!e.done || e.score < 0) continue;
    const k = serverTrainer(e.tr);
    if (e.score > (out[k] ?? -1)) out[k] = e.score;
  }
  return out;
}

/** Номера записей журнала: у старых записей (до связи с кабинетом) их нет — выдаём по порядку. */
export function numberJournal(journal: readonly JournalEntry[], nextSeq: number): { journal: JournalEntry[]; nextSeq: number } {
  let n = Math.max(1, nextSeq);
  for (const e of journal) if (typeof e.seq === 'number' && e.seq >= n) n = e.seq + 1;
  let changed = false;
  const out = journal.map((e) => {
    if (typeof e.seq === 'number') return e;
    changed = true;
    return { ...e, seq: n++ };
  });
  return { journal: changed ? out : (journal as JournalEntry[]), nextSeq: n };
}

/** Открытый ключ VAPID (base64url) → байты для pushManager.subscribe. */
export function b64urlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4);
  const bin = (globalThis as { atob: (x: string) => string }).atob(b64);
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
}

/** «19:00» ↔ минута суток. */
export const fmtMin = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
/** Шаг выбора времени напоминания — полчаса, по кругу. */
export const stepRemind = (m: number, d: number) => (((m + d * 30) % 1440) + 1440) % 1440;
