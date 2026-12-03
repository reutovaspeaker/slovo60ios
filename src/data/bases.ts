import { BASES } from './bases.generated';
import { WORD_BASE_KEYS } from '../logic/settings';

export { BASES };

export type TeleText = (typeof BASES.tele)[number];

/** Активная база слов (настройка «База слов»). */
export function wordsFor(base: number): readonly string[] {
  const k = WORD_BASE_KEYS[base] ?? 'main';
  const w = BASES.words[k];
  return w.length ? w : BASES.words.main;
}

export const upper = (s: string) => s.toLocaleUpperCase('ru-RU');
