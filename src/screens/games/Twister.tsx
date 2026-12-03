// СКОРОГОВОРКИ — без таймера: тап или свайп влево — следующая.
import React, { useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { BubbleScreen } from '../../components/Bubble';
import { useAwake, useSession } from '../../components/hooks';
import { Card, Hint, Screen, T } from '../../components/ui';
import { Deck } from '../../logic/core';
import { RULES } from '../../logic/rules';
import { BASES } from '../../data/bases';
import { useStore } from '../../store';

export function TwisterScreen() {
  const { colors: c, tick } = useStore();
  const [phase, setPhase] = useState<'intro' | 'play'>('intro');
  const [text, setText] = useState('');
  const [n, setN] = useState(0);
  const done = useRef(0);
  const deck = useMemo(() => new Deck(BASES.twisters), []);
  // доиграл — если прочитал хотя бы одну (как twister_game.cpp)
  const session = useSession('twist', () => done.current > 0);
  useAwake(phase === 'play');

  const next = () => {
    tick();
    done.current++;
    setN(done.current);
    setText(deck.next() ?? '');
  };
  const start = () => {
    done.current = 0;
    setN(0);
    setText(deck.next() ?? '');
    session.begin();
    setPhase('play');
  };

  if (phase === 'intro') return <BubbleScreen text={RULES.twist} onOk={start} />;

  return (
    <Screen onSwipeLeft={next} title="Скороговорки">
      <Pressable onPress={next} style={{ flex: 1, paddingHorizontal: 20, paddingBottom: 20, justifyContent: 'center' }}>
        <Card gold style={{ minHeight: 260, justifyContent: 'center', padding: 24 }}>
          <T w="m" size={30} style={{ lineHeight: 40, textAlign: 'center' }}>
            {text}
          </T>
        </Card>
        <Hint style={{ marginTop: 20 }}>{`прочитано: ${n} · тап — следующая`}</Hint>
      </Pressable>
    </Screen>
  );
}
