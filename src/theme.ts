// Палитра СЛОВО60: тёмная (основная) и светлая. Золото — фирменный акцент.

export interface Palette {
  dark: boolean;
  bg: string; // фон экранов
  text: string;
  textDim: string; // второстепенный текст
  card: string; // карточка, кнопка, окно
  card2: string; // вложенная карточка, кнопки степпера
  tile: string; // плитка
  track: string; // дорожка таймера
  line: string; // тонкая граница и разделители
  offline: string;
  gold: string;
  gold2: string; // яркое золото: «+», кнопка ДА
  goldSoft: string; // золотая подложка под иконки и бейджи
  goldLine: string; // золотая тонкая рамка
  onGold: string; // текст на золоте
  bubble: string; // облачко-реплика на экранах правил и итогов
  warn: string; // последние секунды
  band: string; // полоса со словом
  glow: string; // золотое свечение за таймером и кнопкой
  raised: string; // поверхность над карточкой (активная кнопка, чип)
}

export const DARK: Palette = {
  dark: true,
  bg: '#0E0E10',
  text: '#F5F2EC',
  textDim: '#9C988F',
  card: '#19191C',
  card2: '#242428',
  tile: '#141417',
  track: '#2A2A2F',
  line: 'rgba(255,255,255,0.08)',
  offline: '#6A6A6A',
  gold: '#CBA45E',
  gold2: '#F0C66E',
  goldSoft: 'rgba(203,164,94,0.14)',
  goldLine: 'rgba(203,164,94,0.38)',
  onGold: '#1A140A',
  bubble: '#1B1A17',
  warn: '#FF6A4D',
  band: '#17171A',
  glow: 'rgba(240,198,110,0.22)',
  raised: '#2C2C31',
};

export const LIGHT: Palette = {
  dark: false,
  bg: '#F3F1EC',
  text: '#1B1A17',
  textDim: '#6F6A61',
  card: '#FFFFFF',
  card2: '#EFEBE3',
  tile: '#FAF8F4',
  track: '#E3DED4',
  line: 'rgba(0,0,0,0.07)',
  offline: '#8C8C8C',
  gold: '#A57A2E',
  gold2: '#E0AE45',
  goldSoft: 'rgba(165,122,46,0.12)',
  goldLine: 'rgba(165,122,46,0.35)',
  onGold: '#1A140A',
  bubble: '#FFFFFF',
  warn: '#D2452B',
  band: '#FFFFFF',
  glow: 'rgba(224,174,69,0.20)',
  raised: '#E7E2D8',
};

export const FONT = {
  regular: 'ProbaPro-Regular',
  medium: 'ProbaPro-Medium',
  bold: 'ProbaPro-Bold',
};

/** Общие отступы и скругления — один шаг для всех экранов. */
export const SP = 20;
export const R = { sm: 12, md: 18, lg: 24, xl: 32 };
