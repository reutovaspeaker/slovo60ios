// Настройки — та же таблица, что SETTINGS[] в прошивке (settings.cpp), без Wi-Fi, яркости и пейджера.

export type SettingKey =
  | 'theme' | 'pace' | 'word_base' | 'haptics'
  | 'porozh_sec' | 'svyaz_sec' | 'myday_sec' | 'myday_words' | 'myday_swipe'
  | 'vopros_sec' | 'emo_sec' | 'role_sec' | 'thesis_sec' | 'podvoh_sec'
  | 'tele_wpm' | 'breath_mode' | 'breath_cyc' | 'artic_sec' | 'timer_sec';

export interface SettingDef {
  key: SettingKey;
  label: string;
  min: number;
  max: number;
  def: number;
  step: number;
  options?: string[];
  /** время умножается на темп (показывается уже умноженным) */
  paced?: boolean;
  hidden?: boolean;
}

export const SETTINGS: SettingDef[] = [
  { key: 'theme', label: 'Тема', min: 0, max: 2, def: 0, step: 1, options: ['Тёмная', 'Светлая', 'Как в системе'] },
  { key: 'pace', label: 'Темп', min: 0, max: 2, def: 2, step: 1, options: ['Быстрый', 'Стандартный', 'Размеренный'] },
  { key: 'word_base', label: 'База слов', min: 0, max: 4, def: 0, step: 1, options: ['Общая', 'Профи', 'Жаргон', '18+', 'Детская'] },
  { key: 'haptics', label: 'Вибрация при тапе', min: 0, max: 1, def: 1, step: 1, options: ['Выкл', 'Вкл'] },
  { key: 'porozh_sec', label: 'Порожняк, сек', min: 10, max: 600, def: 60, step: 10, paced: true },
  { key: 'svyaz_sec', label: 'Как связаны, сек', min: 10, max: 600, def: 120, step: 10, paced: true },
  { key: 'myday_sec', label: 'Мой день: сек/слово', min: 5, max: 60, def: 15, step: 5 },
  { key: 'myday_words', label: 'Мой день: слов', min: 3, max: 20, def: 8, step: 1 },
  { key: 'myday_swipe', label: 'Мой день: свайп', min: 0, max: 1, def: 0, step: 1, options: ['Нет', 'Да'] },
  { key: 'vopros_sec', label: 'Вопрос, сек', min: 10, max: 600, def: 60, step: 10, paced: true },
  { key: 'emo_sec', label: 'С эмоцией, сек', min: 10, max: 600, def: 60, step: 10, paced: true },
  { key: 'role_sec', label: 'Ролевые игры, сек', min: 10, max: 600, def: 60, step: 10, paced: true },
  { key: 'thesis_sec', label: 'Тезисы, сек', min: 10, max: 600, def: 60, step: 10, paced: true },
  { key: 'podvoh_sec', label: 'С подвохом, сек', min: 10, max: 600, def: 120, step: 10, paced: true },
  { key: 'tele_wpm', label: 'Суфлёр, слов/мин', min: 60, max: 200, def: 110, step: 10 },
  { key: 'breath_mode', label: 'Дыхание: техника', min: 0, max: 2, def: 1, step: 1, options: ['4-7-8', 'Квадрат', 'Ровное'] },
  { key: 'breath_cyc', label: 'Дыхание: циклов', min: 1, max: 20, def: 4, step: 1 },
  { key: 'artic_sec', label: 'Артикуляция, сек', min: 5, max: 120, def: 20, step: 5 },
  { key: 'timer_sec', label: 'Таймер', min: 30, max: 5400, def: 300, step: 30, hidden: true },
];

export type Settings = Record<SettingKey, number>;

export const DEFAULT_SETTINGS: Settings = Object.fromEntries(SETTINGS.map((s) => [s.key, s.def])) as Settings;

export function clampSetting(key: SettingKey, v: number): number {
  const d = SETTINGS.find((s) => s.key === key)!;
  return Math.max(d.min, Math.min(d.max, Math.round(v)));
}

export const WORD_BASE_KEYS = ['main', 'pro', 'slang', 'adult', 'kids'] as const;
