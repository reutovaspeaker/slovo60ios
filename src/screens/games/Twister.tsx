// СКОРОГОВОРКИ — без таймера: тап или свайп влево — следующая.
import React, { useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { BubbleScreen } from '../../components/Bubble';
import { useAwake, useSession } from '../../components/hooks';
import { Band, Btn, Caps, Card, Chip, Screen, T, useLayout } from '../../components/ui';
import { SP } from '../../theme';
import { Deck } from '../../logic/core';
import { RULES } from '../../logic/rules';
import { BASES } from '../../data/bases';
import { useStore } from '../../store';

export function TwisterScreen() {
  const { colors: c, tick } = useStore();
  const L = useLayout();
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

  const size = Math.round(30 * Math.min(L.k, 1.12));
  return (
    <Screen onSwipeLeft={next} label="Скороговорки" right={<Chip label={`${n}`} icon="check" />}>
      <Pressable onPress={next} style={{ flex: 1, paddingHorizontal: SP, paddingBottom: 12, gap: 14 }}>
        <Band style={{ flex: 1 }}>
          <Caps color={c.gold} style={{ marginBottom: 16 }}>{`скороговорка ${n + 1}`}</Caps>
          <T w="m" size={size} style={{ lineHeight: Math.round(size * 1.35), textAlign: 'center' }}>
            {text}
          </T>
        </Band>
        <Card style={{ paddingVertical: 16, gap: 4, alignItems: 'center' }}>
          <T w="m" size={16} style={{ textAlign: 'center' }}>Сначала медленно и чётко, потом быстрее</T>
          <T size={14} color={c.textDim} style={{ textAlign: 'center' }}>{`прочитано: ${n}`}</T>
        </Card>
        <Btn label="Следующая" iconRight="arrow" size={16} kind="fill" onPress={next} />
      </Pressable>
    </Screen>
  );
}
