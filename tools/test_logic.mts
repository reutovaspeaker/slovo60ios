// Проверка логики без телефона:  npm test   (Node 22+, --experimental-strip-types)
import assert from 'node:assert/strict';
import {
  Deck, abbrLetters, breathAt, clock, fillTime, fmtDuration, paced, plural, randomIndex, wordCount,
  LET_RARE,
} from '../src/logic/core.ts';
import { DEFAULT_SETTINGS, SETTINGS, clampSetting } from '../src/logic/settings.ts';
import { addEntry, aggregate, streakDays } from '../src/logic/stats.ts';
import {
  CODE_RE, b64urlToBytes, fmtMin, makeCode, makeKey, numberJournal, pendingEvents, recordsOf, serverTrainer, stepRemind,
} from '../src/logic/cloud.ts';
import { readFileSync } from 'node:fs';

let n = 0;
const t = (name: string, f: () => void) => { f(); n++; console.log('ok', name); };

t('plural', () => {
  assert.equal(plural(1, 'минута', 'минуты', 'минут'), 'минута');
  assert.equal(plural(3, 'минута', 'минуты', 'минут'), 'минуты');
  assert.equal(plural(11, 'минута', 'минуты', 'минут'), 'минут');
  assert.equal(plural(21, 'минута', 'минуты', 'минут'), 'минута');
});
t('fmtDuration как на устройстве', () => {
  assert.equal(fmtDuration(60), '60 секунд');
  assert.equal(fmtDuration(120), '2 минуты');
  assert.equal(fmtDuration(60 * 21, true), '21 минуту');
  assert.equal(fmtDuration(90), '1 мин 30 сек');
  assert.equal(fillTime('У тебя {T}. Докажи за {TA}.', 180), 'У тебя 3 минуты. Докажи за 3 минуты.');
  assert.equal(fillTime('за {TA}', 60 * 1), 'за 60 секунд');
});
t('темп ×1/×2/×3', () => {
  assert.equal(paced(60, 0), 60);
  assert.equal(paced(60, 2), 180);
});
t('clock и перебор', () => {
  assert.equal(clock(298), '4:58');
  assert.equal(clock(-15), '+0:15');
});
t('аббревиатуры: 3 буквы, не больше одной редкой, не все одинаковые', () => {
  let prev: string[] = [];
  for (let i = 0; i < 5000; i++) {
    const l = abbrLetters(prev);
    assert.equal(l.length, 3);
    assert.ok(l.filter((x) => LET_RARE.includes(x)).length <= 1);
    assert.ok(!(l[0] === l[1] && l[1] === l[2]));
    assert.notDeepEqual(l, prev);
    prev = l;
  }
});
t('колода не повторяет, пока не выдаст все', () => {
  const items = ['а', 'б', 'в', 'г', 'д'];
  const d = new Deck(items);
  for (let round = 0; round < 50; round++) {
    const got = new Set(Array.from({ length: 5 }, () => d.next()));
    assert.equal(got.size, 5);
  }
  assert.equal(new Deck([]).next(), undefined);
});
t('randomIndex избегает недавних', () => {
  for (let i = 0; i < 1000; i++) assert.notEqual(randomIndex(3, [1]), 1);
  assert.equal(randomIndex(0), -1);
});
t('дыхание: квадрат 4-4-4-4', () => {
  assert.equal(breathAt(1, 4, 0).phase, 0);
  assert.equal(breathAt(1, 4, 5).phase, 1);
  assert.equal(breathAt(1, 4, 9).phase, 2);
  assert.equal(breathAt(1, 4, 13).phase, 3);
  assert.equal(breathAt(1, 4, 17).cycle, 1);
  assert.ok(breathAt(1, 4, 64).done);
  assert.equal(breathAt(2, 1, 5).phase, 2); // ровное 4-6: пауз нет
});
t('слова для суфлёра', () => {
  assert.equal(wordCount('Уважаемые пассажиры, добро пожаловать — на борт!'), 6);
  assert.equal(wordCount('северо-запад и 10 баллов'), 4);
});
t('настройки', () => {
  assert.equal(DEFAULT_SETTINGS.pace, 2);
  assert.equal(clampSetting('porozh_sec', 5000), 600);
  for (const s of SETTINGS) assert.ok(s.def >= s.min && s.def <= s.max, s.key);
});
t('журнал и рекорды', () => {
  let j = addEntry([], { tr: 'slovo60', sec: 3, score: 99, done: true, ts: 1 });
  assert.equal(j.length, 0); // короче 5 с — не считается
  const now = Math.floor(Date.now() / 1000);
  j = addEntry(j, { tr: 'slovo60', sec: 60, score: 12, done: true, ts: now });
  j = addEntry(j, { tr: 'slovo60', sec: 30, score: 40, done: false, ts: now }); // не доиграл — не рекорд
  j = addEntry(j, { tr: 'slovo60', sec: 60, score: 15, done: true, ts: now - 86400 });
  const a = aggregate(j).slovo60!;
  assert.equal(a.count, 3);
  assert.equal(a.best, 15);
  assert.equal(a.doneCount, 2);
  assert.equal(streakDays(j), 2);
});
t('базы собраны', () => {
  const s = readFileSync(new URL('../src/data/bases.generated.ts', import.meta.url), 'utf8');
  const b = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
  assert.ok(b.words.main.length > 100);
  assert.equal(b.tele.length, 40);
  for (const x of b.tele) assert.ok(x.title && x.blocks.length > 0 && x.hint, x.title);
  assert.equal(b.artic.length, 16);
  for (const list of [b.questions, b.emotions, b.roles, b.theses, b.twisters, b.roleQuestions])
    for (const line of list) assert.ok(!line.startsWith('#') && line.trim() === line);
});

t('«Тебе слово»: код и ключ устройства как у тренажёра', () => {
  for (let i = 0; i < 2000; i++) assert.match(makeCode(), CODE_RE);
  assert.equal(makeCode(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 30])), '2345-678Z');
  assert.match(makeKey(), /^[0-9a-f]{64}$/);
  assert.notEqual(makeKey(), makeKey());
});
t('«Тебе слово»: номера журнала, отправка, рекорды', () => {
  const j = [
    { tr: 'abbr' as const, sec: 60, score: 12, done: true, ts: 1760000000 },
    { tr: 'tele' as const, sec: 90, score: -1, done: true, ts: 1760000100 },
    { tr: 'abbr' as const, sec: 30, score: 20, done: false, ts: 1760000200 },
  ];
  const n = numberJournal(j, 1);
  assert.deepEqual(n.journal.map((e) => e.seq), [1, 2, 3]);
  assert.equal(n.nextSeq, 4);
  // повторная нумерация ничего не меняет и не сбивает счётчик
  const n2 = numberJournal(n.journal, 2);
  assert.equal(n2.journal, n.journal);
  assert.equal(n2.nextSeq, 4);
  const p = pendingEvents(n.journal, 1);
  assert.deepEqual(p.map((e) => e.seq), [2, 3]);
  assert.equal(p[0].tr, 'prompter', 'телесуфлёр в кабинете — prompter');
  assert.equal(p[0].score, null, 'без счёта — null');
  assert.equal(pendingEvents(n.journal, 0, 2).length, 2);
  assert.deepEqual(recordsOf(n.journal), { abbr: 12 }, 'рекорд — только доигранные раунды');
  assert.equal(serverTrainer('slovo60'), 'slovo60');
  // после очистки журнала номера продолжаются
  assert.equal(numberJournal([], 4).nextSeq, 4);
});
t('«Тебе слово»: ключ VAPID и время напоминания', () => {
  const bytes = b64urlToBytes('BDicYegcmy8YKuyA25kGGOt2rs0qgsFH5dol5SCKxtsgEr7ZbOonWJkudgaQIYetlbsT4_10StUxvrgrZZymbhI');
  assert.equal(bytes.length, 65);
  assert.equal(bytes[0], 4);
  assert.equal(fmtMin(19 * 60), '19:00');
  assert.equal(fmtMin(7 * 60 + 30), '7:30');
  assert.equal(stepRemind(23 * 60 + 30, 1), 0);
  assert.equal(stepRemind(0, -1), 23 * 60 + 30);
});

console.log(`\n${n} проверок пройдено`);
