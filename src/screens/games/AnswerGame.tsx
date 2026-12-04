// Тренажёры «ответь, пока идёт таймер»: ПОРОЖНЯК, ВОПРОС, ВОПРОС С ЭМОЦИЕЙ, РОЛЕВЫЕ ИГРЫ,
// ТЕЗИСЫ И АРГУМЕНТАЦИЯ, ВОПРОС С ПОДВОХОМ. Свайп влево — новый вопрос и таймер заново.
import React, { useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { BubbleScreen } from '../../components/Bubble';
import { ResultScreen } from '../../components/Result';
import { TimerRing } from '../../components/TimerRing';
import { useAwake, useCountdown, useSession } from '../../components/hooks';
import { Band, Btn, Caps, Card, Screen, T, fitSize, useLayout } from '../../components/ui';
import { R, SP } from '../../theme';
import { titleOf } from '../../logic/catalog';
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
    const L = useLayout();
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

    const title = titleOf(kind);
    if (phase === 'intro') return <BubbleScreen text={fillTime(RULES[kind], seconds)} onOk={start} />;
    if (phase === 'result')
      return (
        <ResultScreen
          label={title}
          title="ВРЕМЯ!"
          sub={kind === 'porozh' ? `${seconds} секунд позади.\nОтлично!` : RESULT_SUB[kind]}
          onAgain={start}
        />
      );

    if (kind === 'porozh') {
      const ring = Math.round(Math.min(L.w * 0.6, L.h * 0.27));
      return (
        <Screen label={title}>
          <View style={{ flex: 1, paddingHorizontal: SP, paddingBottom: 12 }}>
            <View style={{ alignItems: 'center', paddingVertical: L.compact ? 4 : 14 }}>
              <TimerRing left={timer.left} total={timer.total} size={ring} caption="секунд" />
            </View>
            <Band style={{ flex: 1, minHeight: 150, marginVertical: L.compact ? 8 : 14 }}>
              <Caps color={c.gold} style={{ marginBottom: 10 }}>тема</Caps>
              <T w="b" size={fitSize(round.main, 54, 2)} adjustsFontSizeToFit numberOfLines={2} style={{ textAlign: 'center' }}>
                {round.main}
              </T>
            </Band>
            <Card style={{ alignItems: 'center', paddingVertical: 18 }}>
              <T w="m" size={18} style={{ textAlign: 'center', lineHeight: 25 }}>
                {'Говори без пауз\nи не уходи от темы'}
              </T>
            </Card>
          </View>
        </Screen>
      );
    }

    const side = round.card !== undefined;
    const ring = Math.round((side ? 128 : 150) * L.k);
    const qSize = Math.round((kind === 'thesis' ? 32 : 30) * Math.min(L.k, 1.12));
    return (
      <Screen onSwipeLeft={another} label={title}>
        <View style={{ flex: 1, paddingHorizontal: SP, paddingBottom: 10, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: side ? 'flex-start' : 'center', gap: 16 }}>
            <TimerRing left={timer.left} total={timer.total} size={ring} />
            {side ? (
              <View style={{ flex: 1, alignSelf: 'stretch', backgroundColor: kind === 'thesis' ? c.goldSoft : c.card2, borderRadius: R.lg, padding: 16, justifyContent: 'center' }}>
                <Caps color={c.gold}>{(round.cardLabel ?? '').replace(/:$/, '')}</Caps>
                <T w="b" size={kind === 'thesis' ? 40 : (round.card ?? '').length > 14 ? 22 : 28} adjustsFontSizeToFit numberOfLines={3} style={{ lineHeight: kind === 'thesis' ? 46 : 32, marginTop: 4 }}>
                  {round.card}
                </T>
              </View>
            ) : null}
          </View>
          <Card gold style={{ flex: 1, padding: 0 }}>
            <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: 'center' }}>
              <Caps color={c.gold} style={{ marginBottom: 12 }}>{kind === 'thesis' ? 'тезис' : 'вопрос'}</Caps>
              <T w={kind === 'thesis' ? 'b' : 'm'} size={qSize} style={{ lineHeight: Math.round(qSize * 1.3) }}>
                {round.main}
              </T>
            </ScrollView>
          </Card>
          {round.words ? (
            <View style={{ gap: 8 }}>
              <Caps style={{ marginLeft: 4 }}>вставь в ответ все три слова</Caps>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {round.words.map((w, i) => (
                  <View key={i} style={{ flex: 1, minHeight: 58, borderRadius: R.md, backgroundColor: c.goldSoft, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
                    <T w="b" size={fitSize(w, 18) > 17 ? 17 : 14} color={c.gold} numberOfLines={2} adjustsFontSizeToFit style={{ textAlign: 'center', lineHeight: 20 }}>
                      {w}
                    </T>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
          <Btn label={kind === 'thesis' ? 'Другой тезис' : 'Другой вопрос'} iconRight="arrow" size={16} onPress={another} />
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
