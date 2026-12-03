// ТАЙМЕР выступления. Уход с экрана таймер не останавливает: в меню УТИЛИТЫ видно оставшееся время.
// Последние 20% — золото, последняя минута мигает, после нуля — перебор «+0:15».
// Сам сбрасывается, если после нуля прошло больше часа.
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Pressable, View } from 'react-native';

import { TimerRing } from '../../components/TimerRing';
import { useAwake } from '../../components/hooks';
import { Btn, Screen, T } from '../../components/ui';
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

  if (!s.running) {
    return (
      <Screen title="Таймер">
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28 }}>
          <T size={18} color={c.textDim}>
            время выступления
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <Btn label="−" size={30} onPress={() => set('timer_sec', settings.timer_sec - 30)} style={{ width: 60, height: 60, borderRadius: 30, paddingVertical: 0, paddingHorizontal: 0 }} />
            <T w="b" size={64} style={{ minWidth: 170, textAlign: 'center', lineHeight: 74 }}>
              {clock(settings.timer_sec)}
            </T>
            <Btn label="+" size={30} onPress={() => set('timer_sec', settings.timer_sec + 30)} style={{ width: 60, height: 60, borderRadius: 30, paddingVertical: 0, paddingHorizontal: 0 }} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingHorizontal: 20 }}>
            {[60, 180, 300, 600, 900].map((v) => (
              <Btn key={v} label={`${v / 60} мин`} size={15} kind={v === settings.timer_sec ? 'fill' : 'frame'} onPress={() => set('timer_sec', v)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 }} />
            ))}
          </View>
          <Btn label="СТАРТ" kind="fill" icon="play" size={20} onPress={start} style={{ minWidth: 240 }} />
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
    <Screen title="Таймер">
      <Pressable onPress={togglePause} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
        <View style={{ opacity: blink ? 0.35 : 1 }}>
          <TimerRing left={Math.max(0, left)} total={s.totalSec} size={280} stroke={12} label={clock(Math.ceil(left))} color={color} fontSize={68} />
        </View>
        <T size={18} color={c.textDim}>
          {s.paused ? 'ПАУЗА · тап — дальше' : over ? 'ВРЕМЯ ВЫШЛО!' : 'тап — пауза'}
        </T>
      </Pressable>
      <View style={{ padding: 18, alignItems: 'center' }}>
        <Btn label="СТОП" onPress={stop} size={20} style={{ minWidth: 240 }} />
      </View>
    </Screen>
  );
}
