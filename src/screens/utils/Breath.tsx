// ДЫХАНИЕ — круг растёт на вдохе и сжимается на выдохе. Тап — начать.
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useAwake, useSession } from '../../components/hooks';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';

import { Glow, Icon, Screen, T, useLayout } from '../../components/ui';
import { FONT } from '../../theme';
import { BREATH_MODES, BREATH_PHASE, breathAt } from '../../logic/core';
import { useStore } from '../../store';

export function BreathScreen() {
  const { settings, set, colors: c, tick } = useStore();
  const L = useLayout();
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

  const max = Math.round(Math.min(L.w * 0.78, L.h * 0.4));
  const min = Math.round(max * 0.38);
  const d = running ? min + (max - min) * st.progress : min + (max - min) * 0.45;
  const fs = Math.round(max * 0.2);

  return (
    <Screen title="Дыхание" subtitle={BREATH_MODES[mode].name}>
      <Pressable onPress={running ? stop : start} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: max, height: max, alignItems: 'center', justifyContent: 'center' }}>
          <Glow size={max * 1.35} />
          <Svg width={max} height={max}>
            <Circle cx={max / 2} cy={max / 2} r={max / 2 - 2} stroke={c.track} strokeWidth={1.5} strokeDasharray="3 7" fill="none" />
            <Circle cx={max / 2} cy={max / 2} r={min / 2} stroke={c.line} strokeWidth={1} fill="none" />
            <Circle cx={max / 2} cy={max / 2} r={d / 2} fill={c.goldSoft} stroke={c.gold} strokeWidth={2} />
            {running ? (
              <SvgText x={max / 2} y={max / 2 + fs * 0.35} textAnchor="middle" fontFamily={FONT.bold} fontSize={fs} fill={c.text}>
                {String(st.left)}
              </SvgText>
            ) : null}
          </Svg>
          {!running ? (
            <View style={{ position: 'absolute', marginLeft: Math.round(max * 0.025) }}>
              <Icon name="play" size={Math.round(max * 0.16)} color={c.gold} />
            </View>
          ) : null}
        </View>
        <T w="b" size={30} style={{ marginTop: 28, lineHeight: 36, letterSpacing: 2 }}>
          {running ? BREATH_PHASE[st.phase] : 'ТАП — НАЧАТЬ'}
        </T>
        <T size={16} color={c.textDim} style={{ marginTop: 2 }}>
          {running ? `цикл ${st.cycle + 1} из ${cycles} · тап — стоп` : `циклов: ${cycles}`}
        </T>
      </Pressable>
      {!running ? (
        <View style={{ marginHorizontal: 20, marginBottom: 14, flexDirection: 'row', backgroundColor: c.card, borderRadius: 18, padding: 4, borderWidth: 1, borderColor: c.line }}>
          {BREATH_MODES.map((m, i) => (
            <Pressable
              key={i}
              onPress={() => set('breath_mode', i)}
              style={{ flex: 1, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: i === mode ? c.gold : 'transparent' }}
            >
              <T w="b" size={15} color={i === mode ? c.onGold : c.textDim} numberOfLines={1}>
                {m.name.replace('квадрат ', '')}
              </T>
            </Pressable>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
