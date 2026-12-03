// Палитра устройства (ui_kit.cpp): каждый тёмный цвет имеет парный светлый.

export interface Palette {
  dark: boolean;
  bg: string; // фон экранов
  text: string;
  textDim: string; // второстепенный текст
  card: string; // карточка, кнопка, окно
  card2: string; // карточка через одну
  tile: string; // плитка
  track: string; // дорожка таймера
  offline: string;
  gold: string;
  gold2: string; // яркое золото: «+», кнопка ДА
  bubble: string; // облачко-реплика на экранах правил и итогов
  warn: string; // последние секунды
  band: string; // полоса со словом
}

export const DARK: Palette = {
  dark: true,
  bg: '#101010',
  text: '#FFFFFF',
  textDim: '#DCDCDC',
  card: '#2A2A2A',
  card2: '#4A4A4A',
  tile: '#151515',
  track: '#363636',
  offline: '#6A6A6A',
  gold: '#BB9651',
  gold2: '#FFC925',
  bubble: '#2F2F25',
  warn: '#FF6A4D',
  band: '#1C1C1C',
};

export const LIGHT: Palette = {
  dark: false,
  bg: '#C6C6C6',
  text: '#1E1E1E',
  textDim: '#464646',
  card: '#DEDEDE',
  card2: '#D4D4D4',
  tile: '#E6E6E6',
  track: '#B6B6B6',
  offline: '#8C8C8C',
  gold: '#8F6B2C',
  gold2: '#C9921A',
  bubble: '#DEDEDE',
  warn: '#C0392B',
  band: '#D6D6D6',
};

export const FONT = {
  regular: 'ProbaPro-Regular',
  medium: 'ProbaPro-Medium',
  bold: 'ProbaPro-Bold',
};
