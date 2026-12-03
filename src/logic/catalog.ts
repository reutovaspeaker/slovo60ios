// Список тренажёров и утилит — ключи те же, что в журнале прошивки (stats_log), чтобы статистику
// можно было потом отправлять в кабинет lk.tebeslovo.ru в том же формате.

export type TrainerKey =
  | 'slovo60' | 'abbr' | 'porozh' | 'twist' | 'svyaz' | 'myday'
  | 'vopros' | 'thesis' | 'emo' | 'role' | 'podvoh' | 'tele'
  | 'breath' | 'artic' | 'timer';

export interface TrainerInfo {
  key: TrainerKey;
  title: string;
  /** экран навигации */
  route: string;
  /** у тренажёра есть счёт (тапы), иначе только время */
  scored?: boolean;
}

export const TRAINERS: TrainerInfo[] = [
  { key: 'slovo60', title: 'СЛОВО60', route: 'Slovo60', scored: true },
  { key: 'abbr', title: 'АББРЕВИАТУРЫ', route: 'Abbr', scored: true },
  { key: 'porozh', title: 'ПОРОЖНЯК', route: 'Porozh' },
  { key: 'twist', title: 'СКОРОГОВОРКИ', route: 'Twister' },
  { key: 'svyaz', title: 'КАК СВЯЗАНЫ?', route: 'Svyaz', scored: true },
  { key: 'myday', title: 'МОЙ ДЕНЬ', route: 'MyDay' },
  { key: 'vopros', title: 'ВОПРОС', route: 'Vopros' },
  { key: 'thesis', title: 'ТЕЗИСЫ И АРГУМЕНТАЦИЯ', route: 'Thesis' },
  { key: 'emo', title: 'ВОПРОС С ЭМОЦИЕЙ', route: 'Emo' },
  { key: 'role', title: 'РОЛЕВЫЕ ИГРЫ', route: 'Role' },
  { key: 'podvoh', title: 'ВОПРОС С ПОДВОХОМ', route: 'Podvoh' },
  { key: 'tele', title: 'ТЕЛЕСУФЛЁР', route: 'TeleList' },
];

export const UTILS: TrainerInfo[] = [
  { key: 'breath', title: 'ДЫХАНИЕ', route: 'Breath' },
  { key: 'artic', title: 'АРТИКУЛЯЦИЯ', route: 'Artic' },
  { key: 'timer', title: 'ТАЙМЕР', route: 'Timer' },
];

export const ALL_ACTIVITIES = [...TRAINERS, ...UTILS];

export function titleOf(key: TrainerKey): string {
  return ALL_ACTIVITIES.find((t) => t.key === key)?.title ?? key;
}
