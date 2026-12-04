// ТАЙМЕР выступления. Уход с экрана таймер не останавливает: в меню УТИЛИТЫ видно оставшееся время.
// Последние 20% — золото, последняя минута мигает, после нуля — перебор «+0:15».
// Сам сбрасывается, если после нуля прошло больше часа.
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Pressable, View } from 'react-native';

import { TimerRing } from '../../components/TimerRing';
import { useAwake } from '../../components/hooks';
import { Btn, Screen, T, useLayout } from '../../components/ui';
import { clock } from '../../logic/core';
import { useStore } from '../../store';

// --- общее состояние таймера (живёт, пока живёт приложение) ---
interface TimerState {
  running: boolean;
  paused: boolean;
  totalSec: number;
  startedAt: number; // мс
  pausedMs: number; // накоплено на паузах
  pauseAt: number;
}
let state: TimerState = { running: false, paused: false, totalSec: 300, startedAt: 0, pausedMs: 0, pauseAt: 0 };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const setState = (s: Partial<TimerState>) => {
  state = { ...state, ...s };
  emit();
};

export const speechTimer = {
  subscribe(f: () => void) {
    subs.add(f);
    return () => subs.delete(f);
  },
  get: () => state,
  elapsedMs(now = Date.now()) {
    if (!state.running) return 0;
    const pausing = state.paused ? now - state.pauseAt : 0;
    return now - state.startedAt - state.pausedMs - pausing;
  },
  /** оставшиеся секунды; отрицательные — перебор */
  left(now = Date.now()) {
    return state.totalSec - this.elapsedMs(now) / 1000;
  },
};

export function useSpeechTimer() {
  const s = useSyncExternalStore(speechTimer.subscribe, speechTimer.get);
  const [, force] = useState(0);
  useEffect(() => {
    if (!s.running) return;
    const id = setInterval(() => {
      if (speechTimer.left() < -3600) setState({ running: false }); // забыли
      force((n) => n + 1);
    }, 250);
    return () => clearInterval(id);
  }, [s.running]);
  return s;
}

export function TimerScreen() {
  const { settings, set, colors: c, log } = useStore();
  const L = useLayout();
  const s = useSpeechTimer();
  useAwake(s.running && !s.paused);

  const start = () => setState({ running: true, paused: false, totalSec: settings.timer_sec, startedAt: Date.now(), pausedMs: 0 });
  const stop = () => {
    const el = speechTimer.elapsedMs() / 1000;
    log('timer', el, -1, el >= state.totalSec);
    setState({ running: false, paused: false });
  };
  const togglePause = () => {
    if (!s.running) return;
    if (s.paused) setState({ paused: false, pausedMs: s.pausedMs + Date.now() - s.pauseAt });
    else setState({ paused: true, pauseAt: Date.now() });
  };

  const ring = Math.round(Math.min(L.w * 0.82, L.h * 0.42));
  const round = (label: string, onPress: () => void, minus: boolean) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 28, backgroundColor: c.card2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <View style={{ width: 18, height: 2.5, borderRadius: 2, backgroundColor: c.text }} />
      {!minus ? <View style={{ position: 'absolute', width: 2.5, height: 18, borderRadius: 2, backgroundColor: c.text }} /> : null}
    </Pressable>
  );

  if (!s.running) {
    const total = settings.timer_sec;
    return (
      <Screen title="Таймер" subtitle="Время выступления">
        <View style={{ flex: 1, paddingHorizontal: 20, paddingBottom: 14 }}>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <TimerRing left={total} total={total} size={ring} label={clock(total)} caption="длительность" />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 18 }}>
              {round('Меньше на 30 секунд', () => set('timer_sec', total - 30), true)}
              <T size={15} color={c.textDim} style={{ width: 90, textAlign: 'center' }}>шаг 30 с</T>
              {round('Больше на 30 секунд', () => set('timer_sec', total + 30), false)}
            </View>
          </View>
          <View style={{ flexDirection: 'row', backgroundColor: c.card, borderRadius: 18, padding: 4, borderWidth: 1, borderColor: c.line, marginBottom: 12 }}>
            {[60, 180, 300, 600, 900].map((v) => (
              <Pressable
                key={v}
                onPress={() => set('timer_sec', v)}
                style={{ flex: 1, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: v === total ? c.gold : 'transparent' }}
              >
                <T w="b" size={15} color={v === total ? c.onGold : c.textDim}>{`${v / 60} мин`}</T>
              </Pressable>
            ))}
          </View>
          <Btn label="СТАРТ" kind="fill" icon="play" size={19} onPress={start} />
        </View>
      </Screen>
    );
  }

  const left = speechTimer.left();
  const over = left < 0;
  const gold = left <= s.totalSec * 0.2;
  const blink = left > 0 && left <= 60 && Math.floor(Date.now() / 500) % 2 === 0;
  const color = over ? c.warn : gold ? c.gold2 : c.text;
  return (
    <Screen title="Таймер" subtitle={s.paused ? 'Пауза' : over ? 'Время вышло!' : 'Идёт выступление'}>
      <View style={{ flex: 1, paddingHorizontal: 20, paddingBottom: 14 }}>
        <Pressable onPress={togglePause} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ opacity: blink || s.paused ? 0.4 : 1 }}>
            <TimerRing
              left={Math.max(0, left)}
              total={s.totalSec}
              size={ring}
              label={clock(Math.ceil(left))}
              color={color}
              caption={over ? 'перебор' : 'осталось'}
            />
          </View>
          <T size={16} color={c.textDim} style={{ marginTop: 18 }}>
            {s.paused ? 'тап — продолжить' : 'тап — пауза'}
          </T>
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn label={s.paused ? 'Дальше' : 'Пауза'} icon={s.paused ? 'play' : 'pause'} size={17} onPress={togglePause} style={{ flex: 1 }} kind={s.paused ? 'fill' : 'frame'} />
          <Btn label="Стоп" size={17} onPress={stop} style={{ flex: 1 }} color={c.warn} />
        </View>
      </View>
    </Screen>
  );
}
