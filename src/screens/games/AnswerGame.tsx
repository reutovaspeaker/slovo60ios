// Тренажёры «ответь, пока идёт таймер»: ПОРОЖНЯК, ВОПРОС, ВОПРОС С ЭМОЦИЕЙ, РОЛЕВЫЕ ИГРЫ,
// ТЕЗИСЫ И АРГУМЕНТАЦИЯ, ВОПРОС С ПОДВОХОМ. Свайп влево — новый вопрос и таймер заново.
import React, { useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { BubbleScreen } from '../../components/Bubble';
import { ResultScreen } from '../../components/Result';
import { TimerRing } from '../../components/TimerRing';
import { useAwake, useCountdown, useSession } from '../../components/hooks';
import { Band, Card, Hint, Screen, T, fitSize } from '../../components/ui';
import { SP } from '../../theme';
import { Deck, fillTime, paced } from '../../logic/core';
import { RULES } from '../../logic/rules';
import type { SettingKey } from '../../logic/settings';
import { BASES, upper, wordsFor } from '../../data/bases';
import { useStore } from '../../store';

type Kind = 'porozh' | 'vopros' | 'emo' | 'role' | 'thesis' | 'podvoh';

interface Round {
  main: string;
  cardLabel?: string;
  card?: string;
  words?: string[];
}

const SEC_KEY: Record<Kind, SettingKey> = {
  porozh: 'porozh_sec', vopros: 'vopros_sec', emo: 'emo_sec', role: 'role_sec', thesis: 'thesis_sec', podvoh: 'podvoh_sec',
};

const RESULT_SUB: Record<Kind, string> = {
  porozh: '', // подставляется: «N секунд позади. Отлично!»
  vopros: 'Время вышло.\nОтличная работа!',
  emo: 'Время вышло.\nОтличная работа!',
  role: 'Время вышло.\nОтличная работа!',
  thesis: 'Время вышло.\nОтличная работа!',
  podvoh: 'Все три слова\nв ответе?\nТогда ты молодец!',
};

function makeGenerator(kind: Kind, wordBase: number): () => Round {
  const words = new Deck(wordsFor(wordBase));
  const questions = new Deck(BASES.questions);
  switch (kind) {
    case 'porozh':
      return () => ({ main: upper(words.next() ?? 'ЛИФТ') });
    case 'vopros':
      return () => ({ main: questions.next() ?? '' });
    case 'emo': {
      const emo = new Deck(BASES.emotions);
      return () => ({ main: questions.next() ?? '', cardLabel: 'эмоция', card: emo.next() });
    }
    case 'role': {
      const rq = new Deck(BASES.roleQuestions.length ? BASES.roleQuestions : BASES.questions);
      const roles = new Deck(BASES.roles);
      return () => ({ main: rq.next() ?? '', cardLabel: 'роль', card: roles.next() });
    }
    case 'thesis': {
      // в одной сессии пара «тезис + позиция» не повторяется
      const used = new Set<string>();
      const theses = BASES.theses;
      return () => {
        for (let i = 0; i < 50; i++) {
          const t = theses[Math.floor(Math.random() * theses.length)];
          const pos = Math.random() < 0.5 ? 'ЗА' : 'ПРОТИВ';
          if (!used.has(t + pos) || used.size >= theses.length * 2) {
            used.add(t + pos);
            return { main: t, cardLabel: 'позиция:', card: pos };
          }
        }
        return { main: theses[0], cardLabel: 'позиция:', card: 'ЗА' };
      };
    }
    case 'podvoh':
      return () => {
        const w: string[] = [];
        while (w.length < 3) {
          const x = upper(words.next() ?? 'СЛОВО');
          if (!w.includes(x) || wordsFor(wordBase).length < 3) w.push(x);
        }
        return { main: questions.next() ?? '', words: w };
      };
  }
}

export function makeAnswerGame(kind: Kind) {
  return function AnswerGameScreen() {
    const { settings, colors: c } = useStore();
    const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro');
    const [round, setRound] = useState<Round>({ main: '' });
    const seconds = paced(settings[SEC_KEY[kind]], settings.pace);
    const gen = useMemo(() => makeGenerator(kind, settings.word_base), [settings.word_base]);
    const session = useSession(kind);
    const elapsed = useRef(0);

    const timer = useCountdown(() => {
      session.end(true);
      elapsed.current = seconds;
      setPhase('result');
    });
    useAwake(phase === 'play');

    const start = () => {
      setRound(gen());
      session.begin();
      timer.restart(seconds);
      setPhase('play');
    };
    const another = () => {
      session.end(false); // свайп на другой вопрос — прошлый не доигран
      start();
    };

    if (phase === 'intro') return <BubbleScreen text={fillTime(RULES[kind], seconds)} onOk={start} />;
    if (phase === 'result')
      return (
        <ResultScreen
          title="ВРЕМЯ!"
          sub={kind === 'porozh' ? `${seconds} секунд позади.\nОтлично!` : RESULT_SUB[kind]}
          onAgain={start}
        />
      );

    const swipe = kind === 'porozh' ? undefined : another;

    if (kind === 'porozh')
      return (
        <Screen>
          <View style={{ flex: 1, justifyContent: 'space-evenly', alignItems: 'center' }}>
            <TimerRing left={timer.left} total={timer.total} size={170} />
            <Band style={{ alignSelf: 'stretch', minHeight: 150 }}>
              <T w="b" size={fitSize(round.main, 52, 2)} adjustsFontSizeToFit numberOfLines={2} style={{ textAlign: 'center' }}>
                {round.main}
              </T>
            </Band>
            <T size={20} color={c.textDim} style={{ textAlign: 'center', lineHeight: 28 }}>
              {'Говори без пауз\nи не уходи от темы'}
            </T>
          </View>
        </Screen>
      );

    const thesis = kind === 'thesis';
    return (
      <Screen onSwipeLeft={swipe}>
        <View style={{ flex: 1, paddingHorizontal: SP, paddingBottom: 12, gap: 14 }}>
          {!thesis ? (
            <View style={{ alignItems: 'center' }}>
              <TimerRing left={timer.left} total={timer.total} size={110} />
            </View>
          ) : null}
          <Card gold style={{ flex: 1 }}>
            <ScrollView>
              <T w={thesis ? 'b' : 'm'} size={thesis ? 30 : 26} style={{ lineHeight: thesis ? 38 : 34 }}>
                {round.main}
              </T>
            </ScrollView>
          </Card>
          {round.card !== undefined && !thesis ? (
            <Card gold={false} style={{ alignItems: 'center', backgroundColor: c.card2, paddingVertical: 12 }}>
              <T size={16} color={c.gold}>
                {round.cardLabel}
              </T>
              <T w="b" size={36} adjustsFontSizeToFit numberOfLines={2} style={{ textAlign: 'center' }}>
                {round.card}
              </T>
            </Card>
          ) : null}
          {thesis ? (
            <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
              <TimerRing left={timer.left} total={timer.total} size={100} />
              <Card gold={false} style={{ flex: 1, alignItems: 'center', backgroundColor: c.card2, paddingVertical: 10 }}>
                <T size={16} color={c.gold}>
                  позиция:
                </T>
                <T w="b" size={40}>
                  {round.card}
                </T>
              </Card>
            </View>
          ) : null}
          {round.words ? (
            <View style={{ gap: 8 }}>
              {round.words.map((w, i) => (
                <Card key={i} style={{ paddingVertical: 10, alignItems: 'center', backgroundColor: c.goldSoft, borderColor: 'transparent' }}>
                  <T w="b" size={24} color={c.gold}>
                    {w}
                  </T>
                </Card>
              ))}
            </View>
          ) : null}
          <Hint>свайп влево — другой вопрос</Hint>
        </View>
      </Screen>
    );
  };
}

export const PorozhScreen = makeAnswerGame('porozh');
export const VoprosScreen = makeAnswerGame('vopros');
export const EmoScreen = makeAnswerGame('emo');
export const RoleScreen = makeAnswerGame('role');
export const ThesisScreen = makeAnswerGame('thesis');
export const PodvohScreen = makeAnswerGame('podvoh');
