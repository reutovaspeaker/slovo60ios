// АРТИКУЛЯЦИЯ — 16 упражнений по порядку, на каждое N секунд, потом следующее само.
// Свайп влево — следующее сразу.
import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { TimerRing } from '../../components/TimerRing';
import { useAwake, useCountdown, useSession } from '../../components/hooks';
import { Btn, Caps, Card, Chip, Icon, Screen, T, useLayout } from '../../components/ui';
import { BASES } from '../../data/bases';
import { useStore } from '../../store';

export function ArticScreen() {
  const { settings, colors: c, tick } = useStore();
  const L = useLayout();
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
      <Screen onSwipeLeft={restart} title="Артикуляция" subtitle="Гимнастика завершена">
        <View style={{ flex: 1, paddingHorizontal: 20, paddingBottom: 14, gap: 14 }}>
          <Card gold style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="check" size={36} color={c.gold} stroke={2.6} />
            </View>
            <T w="b" size={26} style={{ textAlign: 'center', lineHeight: 33 }}>
              {'Губы и язык разогреты —\nможно выступать!'}
            </T>
            <T size={16} color={c.textDim} style={{ textAlign: 'center' }}>{`${list.length} упражнений позади`}</T>
          </Card>
          <Btn label="Начать сначала" icon="refresh" size={16} onPress={restart} />
        </View>
      </Screen>
    );

  const ex = list[i];
  const size = Math.round(26 * Math.min(L.k, 1.12));
  return (
    <Screen onSwipeLeft={() => go(i + 1)} label="Артикуляция" right={<Chip label={`${i + 1} / ${list.length}`} />}>
      <View style={{ flex: 1, paddingHorizontal: 20, paddingBottom: 12, gap: 14 }}>
        <View style={{ flexDirection: 'row', gap: 3 }}>
          {list.map((_, j) => (
            <View key={j} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: j <= i ? c.gold : c.track }} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <TimerRing left={timer.left} total={timer.total} size={Math.round(96 * L.k)} />
          <View style={{ flex: 1 }}>
            <Caps color={c.gold}>{`упражнение ${i + 1}`}</Caps>
            <T w="b" size={26} style={{ lineHeight: 31, marginTop: 2 }}>
              {ex.name}
            </T>
          </View>
        </View>
        <Card style={{ flex: 1, padding: 0 }}>
          <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: 'center' }}>
            <T w="m" size={size} style={{ lineHeight: Math.round(size * 1.38) }}>
              {ex.text}
            </T>
          </ScrollView>
        </Card>
        <Btn label="Следующее" iconRight="arrow" size={16} onPress={() => go(i + 1)} />
      </View>
    </Screen>
  );
}
