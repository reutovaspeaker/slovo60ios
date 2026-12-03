// МОЙ ДЕНЬ — рассказ со вставкой N случайных слов, по M секунд на слово (темп не влияет).
import React, { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { BubbleScreen } from '../../components/Bubble';
import { ResultScreen } from '../../components/Result';
import { TimerRing } from '../../components/TimerRing';
import { useAwake, useCountdown, useSession } from '../../components/hooks';
import { Band, Screen, T, fitSize } from '../../components/ui';
import { Deck } from '../../logic/core';
import { RULES } from '../../logic/rules';
import { upper, wordsFor } from '../../data/bases';
import { useStore } from '../../store';

export function MyDayScreen() {
  const { settings, colors: c, tick } = useStore();
  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro');
  const [word, setWord] = useState('');
  const [n, setN] = useState(0);
  const nRef = useRef(0);
  const deck = useMemo(() => new Deck(wordsFor(settings.word_base)), [settings.word_base]);
  const session = useSession('myday');
  const total = settings.myday_words;
  const per = settings.myday_sec;

  const nextWord = () => {
    if (nRef.current >= total) {
      session.end(true);
      setPhase('result');
      return;
    }
    nRef.current++;
    setN(nRef.current);
    setWord(upper(deck.next() ?? 'СЛОВО'));
    timer.restart(per);
  };
  const timer = useCountdown(() => {
    tick();
    nextWord();
  });
  useAwake(phase === 'play');

  const start = () => {
    nRef.current = 0;
    session.begin();
    setPhase('play');
    nextWord();
  };

  if (phase === 'intro') return <BubbleScreen text={RULES.myday} onOk={start} />;
  if (phase === 'result')
    return <ResultScreen title="ВРЕМЯ!" sub={`${total} слов в рассказе.\nОтличная история!`} onAgain={start} />;

  const swipeOk = settings.myday_swipe === 1;
  return (
    <Screen
      onSwipeLeft={swipeOk ? nextWord : undefined}
      right={
        <View style={{ backgroundColor: c.goldSoft, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 }}>
          <T w="b" size={17} color={c.gold} style={{ lineHeight: 22 }}>
            {n}/{total}
          </T>
        </View>
      }
    >
      <View style={{ flex: 1, justifyContent: 'space-evenly', alignItems: 'center' }}>
        <TimerRing left={timer.left} total={timer.total} size={150} />
        <Band style={{ alignSelf: 'stretch', minHeight: 150 }}>
          <T w="b" size={fitSize(word, 52, 2)} adjustsFontSizeToFit numberOfLines={2} style={{ textAlign: 'center' }}>
            {word}
          </T>
        </Band>
        <T size={20} color={c.textDim} style={{ textAlign: 'center', lineHeight: 28 }}>
          {swipeOk ? 'Вплети слово\nв рассказ\n<< следующее' : 'Вплети слово\nв рассказ'}
        </T>
      </View>
    </Screen>
  );
}
