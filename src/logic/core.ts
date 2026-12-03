// Логика без интерфейса: случайный выбор, время по-русски, буквы для АББРЕВИАТУР, темп.
// Повторяет поведение прошивки (wordbase.cpp, abbr_game.cpp, ui_kit.cpp fmt_time, settings.cpp paced).

/** Случайный индекс, не совпадающий ни с одним из недавних (если база позволяет). */
export function randomIndex(n: number, avoid: readonly number[] = [], rnd = Math.random): number {
  if (n <= 0) return -1;
  const bad = new Set(avoid.filter((i) => i >= 0 && i < n));
  if (bad.size >= n) return Math.floor(rnd() * n);
  for (;;) {
    const i = Math.floor(rnd() * n);
    if (!bad.has(i)) return i;
  }
}

/** Колода: выдаёт элементы вперемешку и не повторяет, пока не выдаст все. */
export class Deck<T> {
  private order: number[] = [];
  private pos = 0;
  private last = -1;
  private items: readonly T[];
  private rnd: () => number;
  constructor(items: readonly T[], rnd: () => number = Math.random) {
    this.items = items;
    this.rnd = rnd;
  }
  next(): T | undefined {
    const n = this.items.length;
    if (!n) return undefined;
    if (this.pos >= this.order.length) {
      this.order = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(this.rnd() * (i + 1));
        [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
      }
      // новая колода не начинается с того, чем кончилась старая
      if (n > 1 && this.order[0] === this.last) [this.order[0], this.order[1]] = [this.order[1], this.order[0]];
      this.pos = 0;
    }
    this.last = this.order[this.pos++];
    return this.items[this.last];
  }
}

/** Русское множественное число: 1 секунда, 2 секунды, 5 секунд. */
export function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10, m100 = n % 100;
  if (m100 >= 11 && m100 <= 14) return many;
  if (m10 === 1) return one;
  if (m10 >= 2 && m10 <= 4) return few;
  return many;
}

/** 60 → «60 секунд», 120 → «2 минуты», 90 → «1 мин 30 сек». acc — винительный («за 1 минуту»). */
export function fmtDuration(sec: number, acc = false): string {
  if (sec <= 60) return `${sec} ${plural(sec, acc ? 'секунду' : 'секунда', 'секунды', 'секунд')}`;
  if (sec % 60 === 0) {
    const m = sec / 60;
    return `${m} ${plural(m, acc ? 'минуту' : 'минута', 'минуты', 'минут')}`;
  }
  return `${Math.floor(sec / 60)} мин ${sec % 60} сек`;
}

/** Подставить {T} и {TA} в текст правил. */
export function fillTime(tmpl: string, sec: number): string {
  return tmpl.replace(/\{TA\}/g, fmtDuration(sec, true)).replace(/\{T\}/g, fmtDuration(sec));
}

/** 4:05, -0:15 → «+0:15» для перебора таймера */
export function clock(sec: number): string {
  const s = Math.abs(Math.round(sec));
  const t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return sec < 0 ? `+${t}` : t;
}

/** Темп: 0 быстрый ×1, 1 стандартный ×2, 2 размеренный ×3. */
export function paced(baseSec: number, pace: number): number {
  return baseSec * (Math.max(0, Math.min(2, pace)) + 1);
}

// АББРЕВИАТУРЫ: частые буквы и редкие (не больше одной редкой, шанс 15%)
export const LET_COMMON = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'З', 'И', 'К', 'Л', 'М', 'Н', 'О', 'П', 'Р', 'С', 'Т', 'У'];
export const LET_RARE = ['Ж', 'Ф', 'Х', 'Ц', 'Ч', 'Ш', 'Э', 'Ю', 'Я'];

export function abbrLetters(prev: readonly string[] = [], rnd = Math.random): string[] {
  for (;;) {
    const rarePos = rnd() < 0.15 ? Math.floor(rnd() * 3) : -1;
    const out = [0, 1, 2].map((i) =>
      i === rarePos ? LET_RARE[Math.floor(rnd() * LET_RARE.length)] : LET_COMMON[Math.floor(rnd() * LET_COMMON.length)],
    );
    const allSame = out[0] === out[1] && out[1] === out[2];
    const same = prev.length === 3 && out.every((c, i) => c === prev[i]);
    if (!allSame && !same) return out;
  }
}

/** Дыхательные техники: секунды фаз ВДОХ, ПАУЗА, ВЫДОХ, ПАУЗА (0 — фазы нет). */
export const BREATH_MODES = [
  { name: '4-7-8', phases: [4, 7, 8, 0] },
  { name: 'квадрат 4-4-4-4', phases: [4, 4, 4, 4] },
  { name: 'ровное 4-6', phases: [4, 0, 6, 0] },
] as const;
export const BREATH_PHASE = ['ВДОХ', 'ПАУЗА', 'ВЫДОХ', 'ПАУЗА'] as const;

/** Где мы в дыхательном упражнении через t секунд от старта. */
export function breathAt(mode: number, cycles: number, t: number) {
  const ph = BREATH_MODES[mode]?.phases ?? BREATH_MODES[1].phases;
  const cycleLen = (ph as readonly number[]).reduce((a, b) => a + b, 0);
  const cycle = Math.floor(t / cycleLen);
  if (cycle >= cycles) return { done: true, cycle: cycles - 1, phase: 2, left: 0, progress: 0 };
  let x = t - cycle * cycleLen;
  for (let p = 0; p < 4; p++) {
    if (!ph[p]) continue;
    if (x < ph[p]) {
      const frac = x / ph[p];
      // размер круга: растёт на вдохе, держится на паузе, сжимается на выдохе
      const size = p === 0 ? frac : p === 1 ? 1 : p === 2 ? 1 - frac : 0;
      return { done: false, cycle, phase: p, left: Math.ceil(ph[p] - x), progress: size };
    }
    x -= ph[p];
  }
  return { done: false, cycle, phase: 3, left: 0, progress: 0 };
}

/** Число слов в тексте — для темпа суфлёра. */
export function wordCount(s: string): number {
  return (s.match(/[0-9A-Za-zА-Яа-яЁё]+(?:[-'][0-9A-Za-zА-Яа-яЁё]+)*/g) ?? []).length;
}
