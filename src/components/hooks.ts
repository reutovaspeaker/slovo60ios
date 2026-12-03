import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

import { useStore } from '../store';
import type { TrainerKey } from '../logic/catalog';

/**
 * Обратный отсчёт по реальным часам (не сбивается, если приложение свернули).
 * restart(sec) — начать заново; pause/resume; onEnd вызывается один раз.
 */
export function useCountdown(onEnd?: () => void) {
  const [left, setLeft] = useState(0);
  const [total, setTotal] = useState(0);
  const [running, setRunning] = useState(false);
  const endAt = useRef(0);
  const pausedLeft = useRef(0);
  const endCb = useRef(onEnd);
  endCb.current = onEnd;

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const l = (endAt.current - Date.now()) / 1000;
      setLeft(Math.max(0, l));
      if (l <= 0) {
        setRunning(false);
        endCb.current?.();
      }
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [running]);

  const restart = useCallback((sec: number) => {
    endAt.current = Date.now() + sec * 1000;
    setTotal(sec);
    setLeft(sec);
    setRunning(true);
  }, []);
  const pause = useCallback(() => {
    pausedLeft.current = Math.max(0, (endAt.current - Date.now()) / 1000);
    setRunning(false);
  }, []);
  const resume = useCallback(() => {
    endAt.current = Date.now() + pausedLeft.current * 1000;
    setRunning(true);
  }, []);
  const stop = useCallback(() => setRunning(false), []);
  return { left, total, running, restart, pause, resume, stop };
}

/**
 * Журнал одной тренировки: begin() — начало, end(score, done) — записать.
 * Если ушли с экрана посреди раунда — запишется как «не доиграл».
 */
export function useSession(tr: TrainerKey, doneOnExit?: () => boolean) {
  const { log } = useStore();
  const t0 = useRef(0);
  const score = useRef(-1);
  const active = useRef(false);

  const begin = useCallback(() => {
    t0.current = Date.now();
    score.current = -1;
    active.current = true;
  }, []);
  const setScore = useCallback((n: number) => {
    score.current = n;
  }, []);
  const end = useCallback(
    (done: boolean, finalScore?: number) => {
      if (!active.current) return;
      active.current = false;
      log(tr, (Date.now() - t0.current) / 1000, finalScore ?? score.current, done);
    },
    [log, tr],
  );
  // ушли с экрана — раунд прерван
  const endRef = useRef(end);
  endRef.current = end;
  const exitRef = useRef(doneOnExit);
  exitRef.current = doneOnExit;
  useEffect(() => () => endRef.current(exitRef.current?.() ?? false), []);
  return { begin, end, setScore, isActive: () => active.current };
}

/** Экран не гаснет, пока идёт упражнение. */
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const tag = 'slovo60-' + Math.random();
    activateKeepAwakeAsync(tag).catch(() => {});
    return () => {
      try {
        Promise.resolve(deactivateKeepAwake(tag) as unknown).catch(() => {});
      } catch {
        // в браузере без Wake Lock — ничего страшного
      }
    };
  }, [on]);
}

/** Пауза суфлёра и т.п., когда приложение свернули. */
export function useOnBackground(cb: () => void) {
  const r = useRef(cb);
  r.current = cb;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') r.current();
    });
    return () => sub.remove();
  }, []);
}
