// МОЙ ДЕНЬ — рассказ со вставкой N случайных слов, по M секунд на слово (темп не влияет).
import React, { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { BubbleScreen } from '../../components/Bubble';
import { ResultScreen } from '../../components/Result';
import { TimerRing } from '../../components/TimerRing';
import { useAwake, useCountdown, useSession } from '../../components/hooks';
import { Band, Btn, Caps, Card, Chip, Screen, T, fitSize, useLayout } from '../../components/ui';
import { SP } from '../../theme';
import { Deck } from '../../logic/core';
import { RULES } from '../../logic/rules';
import { upper, wordsFor } from '../../data/bases';
import { useStore } from '../../store';

export function MyDayScreen() {
  const { settings, colors: c, tick } = useStore();
  const L = useLayout();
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
    return <ResultScreen label="Мой день" title="ВРЕМЯ!" sub={`${total} слов в рассказе.\nОтличная история!`} onAgain={start} />;

  const swipeOk = settings.myday_swipe === 1;
  const ring = Math.round(Math.min(L.w * 0.56, L.h * 0.25));
  return (
    <Screen onSwipeLeft={swipeOk ? nextWord : undefined} label="Мой день" right={<Chip label={`${n} / ${total}`} />}>
      <View style={{ flex: 1, paddingHorizontal: SP, paddingBottom: 12 }}>
        {/* прогресс по словам */}
        <View style={{ flexDirection: 'row', gap: 4, marginTop: 4 }}>
          {Array.from({ length: total }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < n ? c.gold : c.track }} />
          ))}
        </View>
        <View style={{ alignItems: 'center', paddingVertical: L.compact ? 8 : 18 }}>
          <TimerRing left={timer.left} total={timer.total} size={ring} caption="на слово" />
        </View>
        <Band style={{ flex: 1, minHeight: 150, marginBottom: 14 }}>
          <Caps color={c.gold} style={{ marginBottom: 10 }}>{`слово ${n}`}</Caps>
          <T w="b" size={fitSize(word, 54, 2)} adjustsFontSizeToFit numberOfLines={2} style={{ textAlign: 'center' }}>
            {word}
          </T>
        </Band>
        {swipeOk ? (
          <Btn label="Следующее слово" iconRight="arrow" size={16} onPress={nextWord} />
        ) : (
          <Card style={{ alignItems: 'center', paddingVertical: 18 }}>
            <T w="m" size={18} style={{ textAlign: 'center' }}>Вплети слово в рассказ</T>
          </Card>
        )}
      </View>
    </Screen>
  );
}
