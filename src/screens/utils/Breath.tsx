// ДЫХАНИЕ — круг растёт на вдохе и сжимается на выдохе. Тап — начать.
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useAwake, useSession } from '../../components/hooks';
import { Btn, Screen, T } from '../../components/ui';
import { BREATH_MODES, BREATH_PHASE, breathAt } from '../../logic/core';
import { useStore } from '../../store';

export function BreathScreen() {
  const { settings, set, colors: c, tick } = useStore();
  const mode = settings.breath_mode;
  const cycles = settings.breath_cyc;
  const [running, setRunning] = useState(false);
  const [now, setNow] = useState(0);
  const t0 = useRef(0);
  const lastPhase = useRef(-1);
  const session = useSession('breath');
  useAwake(running);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow((Date.now() - t0.current) / 1000), 50);
    return () => clearInterval(id);
  }, [running]);

  const st = breathAt(mode, cycles, running ? now : 0);
  useEffect(() => {
    if (!running) return;
    if (st.done) {
      session.end(true);
      setRunning(false);
      return;
    }
    if (st.phase !== lastPhase.current) {
      lastPhase.current = st.phase;
      tick();
    }
  }, [st.done, st.phase, running]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    t0.current = Date.now();
    lastPhase.current = -1;
    setNow(0);
    session.begin();
    setRunning(true);
  };
  const stop = () => {
    session.end(false);
    setRunning(false);
  };

  const min = 90, max = 250;
  const d = running ? min + (max - min) * st.progress : min + (max - min) * 0.4;

  return (
    <Screen title="Дыхание">
      <T w="m" size={16} color={c.gold} style={{ paddingHorizontal: 20, marginTop: -12 }}>
        {BREATH_MODES[mode].name}
      </T>
      <Pressable onPress={running ? stop : start} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: max, height: max, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: c.goldSoft, borderWidth: 2, borderColor: c.gold, alignItems: 'center', justifyContent: 'center' }}
          >
            <T w="b" size={56} style={{ lineHeight: 64 }}>
              {running ? String(st.left) : '▶'}
            </T>
          </View>
        </View>
        <T w="b" size={30} style={{ marginTop: 24, lineHeight: 36 }}>
          {running ? BREATH_PHASE[st.phase] : 'ТАП — НАЧАТЬ'}
        </T>
        <T size={17} color={c.textDim}>
          {running ? `цикл ${st.cycle + 1} из ${cycles}` : `циклов: ${cycles}`}
        </T>
      </Pressable>
      {!running ? (
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingBottom: 16 }}>
          {BREATH_MODES.map((m, i) => (
            <Btn
              key={i}
              label={m.name.replace('квадрат ', '')}
              size={15}
              kind={i === mode ? 'fill' : 'frame'}
              onPress={() => set('breath_mode', i)}
              style={{ flex: 1, paddingHorizontal: 4, borderRadius: 999 }}
            />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
