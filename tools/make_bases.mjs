// Базы из прошивки → src/data/bases.generated.ts
// Источник — те же файлы, что встроены в устройство: ARDUINO/SLOVO60_480/data/*.txt
// Запуск из папки mobile:  npm run bases   (или  node tools/make_bases.mjs)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const DATA = join(here, '..', '..', 'ARDUINO', 'SLOVO60_480', 'data');
const OUT = join(here, '..', 'src', 'data', 'bases.generated.ts');

const read = (f) => readFileSync(join(DATA, f), 'utf8').replace(/\r/g, '');

// Одна запись на строку, строки с # и пустые пропускаются (как wordbase.cpp)
function list(f) {
  return read(f)
    .split('\n')
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('#'));
}

// «Название | как выполнять»
function pairs(f) {
  return list(f).map((s) => {
    const i = s.indexOf('|');
    return i < 0 ? { name: s, text: '' } : { name: s.slice(0, i).trim(), text: s.slice(i + 1).trim() };
  });
}

// Формат teleprompter.txt описан в самом файле:
// «## Название | Жанр | Речевая задача», строки «> …» — подсказка «Настройся»,
// пустая строка — новый абзац, «/ строка» — строка стиха.
function teleprompter(f) {
  const texts = [];
  let cur = null;
  let para = null; // { verse, lines[] }
  const flush = () => {
    if (cur && para && para.lines.length) cur.blocks.push(para.verse ? para.lines.join('\n') : para.lines.join(' '));
    para = null;
  };
  for (const raw of read(f).split('\n')) {
    const line = raw.trimEnd();
    if (line.startsWith('## ')) {
      flush();
      const [title, genre = '', task = ''] = line.slice(3).split('|').map((s) => s.trim());
      cur = { title, genre, task, hint: '', blocks: [] };
      texts.push(cur);
      continue;
    }
    if (!cur) continue;
    if (line.startsWith('#')) continue;
    if (line.startsWith('>')) {
      cur.hint = (cur.hint ? cur.hint + ' ' : '') + line.slice(1).trim();
      continue;
    }
    if (!line.trim()) { flush(); continue; }
    const verse = line.startsWith('/');
    const text = verse ? line.slice(1).trim() : line.trim();
    if (para && para.verse !== verse) flush();
    if (!para) para = { verse, lines: [] };
    para.lines.push(text);
  }
  flush();
  return texts.slice(0, 40);
}

const bases = {
  words: {
    main: list('words_main.txt'),
    pro: list('words_pro.txt'),
    slang: list('words_slang.txt'),
    adult: list('words_18.txt'),
    kids: list('words_kids.txt'),
  },
  questions: list('questions.txt'),
  roleQuestions: list('role_questions.txt'),
  emotions: list('emotions.txt'),
  roles: list('roles.txt'),
  theses: list('theses.txt'),
  twisters: list('twisters.txt'),
  artic: pairs('artic.txt'),
  tele: teleprompter('teleprompter.txt'),
};

const header =
  '// АВТОМАТИЧЕСКИ из ARDUINO/SLOVO60_480/data — не править руками.\n' +
  '// Пересобрать: npm run bases\n';
writeFileSync(OUT, header + 'export const BASES = ' + JSON.stringify(bases, null, 1) + ' as const;\n');

const n = (a) => a.length;
console.log(
  `слова: ${Object.entries(bases.words).map(([k, v]) => `${k} ${n(v)}`).join(', ')}; ` +
    `вопросы ${n(bases.questions)}, ролевые ${n(bases.roleQuestions)}, эмоции ${n(bases.emotions)}, ` +
    `роли ${n(bases.roles)}, тезисы ${n(bases.theses)}, скороговорки ${n(bases.twisters)}, ` +
    `артикуляция ${n(bases.artic)}, суфлёр ${n(bases.tele)}`,
);
