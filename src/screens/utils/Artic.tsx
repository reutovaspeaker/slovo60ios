// АРТИКУЛЯЦИЯ — 16 упражнений по порядку, на каждое N секунд, потом следующее само.
// Свайп влево — следующее сразу.
import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { TimerRing } from '../../components/TimerRing';
import { useAwake, useCountdown, useSession } from '../../components/hooks';
import { Card, Hint, Screen, T } from '../../components/ui';
import { BASES } from '../../data/bases';
import { useStore } from '../../store';

export function ArticScreen() {
  const { settings, colors: c, tick } = useStore();
  const list = BASES.artic;
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const session = useSession('artic');

  const go = (n: number) => {
    if (n >= list.length) {
      session.end(true);
      setDone(true);
      timer.stop();
      return;
    }
    setI(n);
    timer.restart(settings.artic_sec);
  };
  const timer = useCountdown(() => {
    tick();
    go(i + 1);
  });
  useAwake(!done);

  useEffect(() => {
    session.begin();
    timer.restart(settings.artic_sec);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const restart = () => {
    setDone(false);
    session.begin();
    setI(0);
    timer.restart(settings.artic_sec);
  };

  if (done)
    return (
      <Screen onSwipeLeft={restart} title="Артикуляция">
        <Card gold style={{ marginHorizontal: 20 }}>
          <T size={22} style={{ lineHeight: 30 }}>
            {'Гимнастика завершена. Губы и язык разогреты — можно выступать!\n\nСвайп влево — начать сначала.'}
          </T>
        </Card>
      </Screen>
    );

  const ex = list[i];
  return (
    <Screen onSwipeLeft={() => go(i + 1)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16, gap: 14 }}>
        <TimerRing left={timer.left} total={timer.total} size={84} />
        <T w="b" size={24} color={c.gold} style={{ flex: 1, lineHeight: 30 }}>
          {ex.name}
        </T>
        <T size={16} color={c.textDim} style={{ alignSelf: 'flex-start' }}>
          {i + 1}/{list.length}
        </T>
      </View>
      <Card style={{ flex: 1, marginHorizontal: 20, marginBottom: 12 }}>
        <ScrollView>
          <T w="m" size={26} style={{ lineHeight: 36 }}>
            {ex.text}
          </T>
        </ScrollView>
      </Card>
      <Hint style={{ marginBottom: 10 }}>свайп влево — следующее</Hint>
    </Screen>
  );
}
