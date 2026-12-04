// Связь с кабинетом «Тебе слово»: синхронизация журнала и рекордов, задания на сегодня,
// лента «От тренера», уведомления (Web Push) и привязка к кабинету ученика.
// Без интернета приложение работает как прежде: всё несданное уйдёт при следующей связи.
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';

import { API, APP_VERSION, CODE_RE, b64urlToBytes, makeCode, makeKey, pendingEvents, recordsOf } from './logic/cloud';
import { useStore } from './store';

const K_CLOUD = 'slovo60.cloud.v1';
const SW_CACHE = 'cloud-slovo60'; // не «slovo60-…»: такие кэши обработчик удаляет при обновлении
const TIMEOUT_MS = 12_000;

export interface CloudSaved {
  on: boolean; // пользователь подключил приложение к «Тебе слово»
  code: string;
  key: string;
  ack: number; // наибольший номер записи журнала, принятый сервером
  student: string | null;
  coach: string | null;
  cabinet: string;
  pushKey: string | null; // открытый ключ VAPID сервера (null — уведомления на сервере выключены)
  pushOn: boolean;
  remindMin: number | null; // напоминание, минута суток; null — без напоминаний
  lastSync: number; // unix, секунды
  seenAt: number; // ленту «От тренера» смотрели в это время
}

export interface CloudTask {
  id: string;
  title: string;
  text: string;
  type: string;
  done: boolean;
  self: boolean;
  web: boolean;
}

export interface CloudItem {
  id: string;
  kind: 'msg' | 'review';
  title: string;
  text: string;
  at: number;
  url: string;
}

export type PushSupport = 'ok' | 'install' | 'unsupported';

const DEFAULTS: CloudSaved = {
  on: false, code: '', key: '', ack: 0, student: null, coach: null, cabinet: API,
  pushKey: null, pushOn: false, remindMin: 19 * 60, lastSync: 0, seenAt: 0,
};

interface Cloud extends CloudSaved {
  ready: boolean;
  syncing: boolean;
  error: string | null;
  tasks: CloudTask[];
  items: CloudItem[];
  newCount: number;
  pending: number;
  pushSupport: PushSupport;
  connect: () => void;
  disconnect: () => void;
  sync: () => Promise<void>;
  openLink: () => Promise<void>;
  openCabinet: (path?: string) => void;
  markDone: (id: string) => Promise<void>;
  enablePush: () => Promise<string | null>;
  disablePush: () => Promise<void>;
  setRemind: (min: number | null) => Promise<void>;
  markSeen: () => void;
}

const Ctx = createContext<Cloud | null>(null);

class HttpError extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}

async function call<T>(s: Pick<CloudSaved, 'code' | 'key'>, path: string, body?: unknown): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(API + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Device-Code': s.code, 'X-Device-Key': s.key },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctl.signal,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new HttpError(r.status, (j as { error?: string }).error ?? `HTTP ${r.status}`);
    return j as T;
  } finally {
    clearTimeout(timer);
  }
}

// ---------- уведомления в браузере (веб-версия на экране «Домой») ----------

const w = globalThis as any;

function pushSupport(): PushSupport {
  if (Platform.OS !== 'web') return 'unsupported';
  if (w.navigator?.serviceWorker && w.PushManager && w.Notification) return 'ok';
  // iPhone: уведомления есть только у приложения, добавленного на экран «Домой»
  const ios = /iPhone|iPad|iPod/.test(w.navigator?.userAgent ?? '');
  return ios ? 'install' : 'unsupported';
}

async function swReady(): Promise<any> {
  return Promise.race([w.navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('sw')), 5000))]);
}

/** Код и ключ — для обработчика уведомлений (service worker): он забирает тексты сам. */
async function shareWithSW(s: CloudSaved) {
  if (Platform.OS !== 'web' || !w.caches) return;
  try {
    const c = await w.caches.open(SW_CACHE);
    if (s.on && s.code) await c.put('/__cloud', new Response(JSON.stringify({ api: API, code: s.code, key: s.key })));
    else await c.delete('/__cloud');
  } catch {
    // нет доступа к кэшу — уведомления покажут общий текст
  }
}

const tzOffset = () => -new Date().getTimezoneOffset();

// ---------- провайдер ----------

export function CloudProvider({ children }: { children: React.ReactNode }) {
  const { journal, ready: storeReady } = useStore();
  const [saved, setSaved] = useState<CloudSaved>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tasks, setTasks] = useState<CloudTask[]>([]);
  const [items, setItems] = useState<CloudItem[]>([]);
  const ref = useRef(saved);
  ref.current = saved;
  const journalRef = useRef(journal);
  journalRef.current = journal;
  const busy = useRef(false);

  const update = useCallback((patch: Partial<CloudSaved>) => {
    const next = { ...ref.current, ...patch };
    ref.current = next;
    setSaved(next);
    AsyncStorage.setItem(K_CLOUD, JSON.stringify(next)).catch(() => {});
    return next;
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(K_CLOUD)
      .then((v) => {
        if (!v) return;
        const s = { ...DEFAULTS, ...(JSON.parse(v) as Partial<CloudSaved>) };
        if (!CODE_RE.test(s.code)) { s.code = ''; s.key = ''; }
        ref.current = s;
        setSaved(s);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const sync = useCallback(async () => {
    if (!ref.current.on || busy.current) return;
    busy.current = true;
    setSyncing(true);
    try {
      let s = ref.current;
      type Hello = { ack: number; student: string | null; coach: string | null; push: string | null; pushOn: boolean; cabinet?: string };
      let h: Hello;
      try {
        h = await call<Hello>(s, '/api/device/hello', { fw: `app-${Platform.OS} ${APP_VERSION}` });
      } catch (e) {
        // код уже занят другим устройством (крайне редко) — берём новый
        if (!(e instanceof HttpError) || e.status !== 401) throw e;
        s = update({ code: makeCode(), key: makeKey(), ack: 0 });
        h = await call<Hello>(s, '/api/device/hello', { fw: `app-${Platform.OS} ${APP_VERSION}` });
      }
      s = update({ ack: h.ack ?? 0, student: h.student, coach: h.coach, pushKey: h.push, pushOn: h.pushOn && s.pushOn, cabinet: h.cabinet || API });
      await shareWithSW(s);

      // журнал и рекорды: порциями, пока сервер не подтвердит всё
      for (let i = 0; i < 20; i++) {
        const events = pendingEvents(journalRef.current, ref.current.ack);
        const r = await call<{ ack: number }>(ref.current, '/api/device/events', { events, records: recordsOf(journalRef.current) });
        update({ ack: Math.max(ref.current.ack, r.ack ?? 0) });
        if (events.length < 200) break;
      }

      if (h.student) {
        const [t, inbox] = await Promise.all([
          call<{ tasks: CloudTask[] }>(ref.current, '/api/device/tasks'),
          call<{ items: CloudItem[] }>(ref.current, '/api/device/inbox'),
        ]);
        setTasks(t.tasks ?? []);
        setItems(inbox.items ?? []);
      } else {
        setTasks([]);
        setItems([]);
      }
      update({ lastSync: Math.floor(Date.now() / 1000) });
      setError(null);
    } catch (e) {
      setError(e instanceof HttpError ? `Сервер ответил: ${e.message}` : 'Нет связи с «Тебе слово». Всё отправится, когда появится интернет.');
    } finally {
      busy.current = false;
      setSyncing(false);
    }
  }, [update]);

  // синхронизация: при запуске, при возвращении в приложение и после каждой тренировки
  useEffect(() => {
    if (ready && storeReady && saved.on) void sync();
  }, [ready, storeReady, saved.on, sync]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') void sync(); });
    return () => sub.remove();
  }, [sync]);
  const lastSeq = journal.length ? journal[journal.length - 1].seq ?? 0 : 0;
  useEffect(() => {
    if (!ready || !saved.on || lastSeq <= saved.ack) return;
    const t = setTimeout(() => void sync(), 3000);
    return () => clearTimeout(t);
  }, [lastSeq, ready, saved.on, saved.ack, sync]);

  const connect = useCallback(() => {
    const s = ref.current;
    update(s.code && s.key ? { on: true } : { on: true, code: makeCode(), key: makeKey(), ack: 0 });
  }, [update]);

  const disablePush = useCallback(async () => {
    try {
      if (pushSupport() === 'ok') {
        const reg = await swReady();
        const sub = await reg.pushManager.getSubscription();
        await sub?.unsubscribe();
      }
      await call(ref.current, '/api/device/push', { sub: null });
    } catch {
      // нет связи — сервер сам забудет подписку, когда та перестанет действовать
    }
    update({ pushOn: false });
  }, [update]);

  const disconnect = useCallback(() => {
    void (async () => {
      if (ref.current.pushOn) await disablePush();
      const s = update({ on: false });
      await shareWithSW(s);
      setTasks([]);
      setItems([]);
    })();
  }, [update, disablePush]);

  const sendPush = useCallback(async (remindMin: number | null) => {
    const reg = await swReady();
    const key = ref.current.pushKey;
    if (!key) throw new Error('Уведомления на сервере ещё не включены.');
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64urlToBytes(key) });
    await call(ref.current, '/api/device/push', { sub: sub.toJSON(), remindMin, tzOffset: tzOffset() });
  }, []);

  /** null — получилось; иначе — что сказать пользователю. */
  const enablePush = useCallback(async (): Promise<string | null> => {
    const sup = pushSupport();
    if (sup === 'install') return 'На iPhone уведомления работают, когда СЛОВО60 добавлено на экран «Домой»: Safari → «Поделиться» → «На экран Домой». Откройте приложение оттуда и включите уведомления снова.';
    if (sup !== 'ok') return 'На этом телефоне уведомления недоступны.';
    if (!ref.current.pushKey) await sync();
    if (!ref.current.pushKey) return 'Нет связи с «Тебе слово» или уведомления на сервере ещё не включены. Попробуйте позже.';
    const perm = await w.Notification.requestPermission();
    if (perm !== 'granted') return 'Уведомления запрещены. Разрешите их в настройках телефона для СЛОВО60.';
    try {
      await shareWithSW(ref.current);
      await sendPush(ref.current.remindMin);
      update({ pushOn: true });
      return null;
    } catch (e) {
      return e instanceof HttpError ? `Не удалось включить: ${e.message}` : 'Не удалось включить уведомления. Проверьте интернет и попробуйте снова.';
    }
  }, [sync, sendPush, update]);

  const setRemind = useCallback(async (min: number | null) => {
    update({ remindMin: min });
    if (ref.current.pushOn) await sendPush(min).catch(() => setError('Время напоминания сохранится на сервере при следующей связи.'));
  }, [update, sendPush]);

  const openCabinet = useCallback((path = '/me') => {
    const base = ref.current.cabinet || API;
    Linking.openURL(path.startsWith('http') ? path : base + path).catch(() => {});
  }, []);

  const openLink = useCallback(async () => {
    try {
      const r = await call<{ url: string }>(ref.current, '/api/device/link', {});
      Linking.openURL(r.url).catch(() => {});
      setError(null);
    } catch {
      setError('Нужен интернет, чтобы привязать приложение к кабинету.');
    }
  }, []);

  const markDone = useCallback(async (id: string) => {
    try {
      await call(ref.current, '/api/device/tasks/done', { id });
      setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, done: true } : t)));
    } catch (e) {
      setError(e instanceof HttpError ? 'Это задание сдаётся в кабинете.' : 'Нет связи — отметьте задание чуть позже.');
    }
  }, []);

  const markSeen = useCallback(() => {
    update({ seenAt: Math.floor(Date.now() / 1000) });
  }, [update]);

  const pending = useMemo(() => pendingEvents(journal, saved.ack, 100000).length, [journal, saved.ack]);
  const newCount = items.filter((i) => i.at > saved.seenAt).length;

  // повторная подписка при каждом запуске: подписка в браузере могла обновиться
  useEffect(() => {
    if (ready && saved.on && saved.pushOn && saved.pushKey && pushSupport() === 'ok' && w.Notification?.permission === 'granted') {
      void sendPush(ref.current.remindMin).catch(() => {});
    }
    // только при запуске и после первой синхронизации
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, saved.pushKey]);

  const value: Cloud = {
    ...saved, ready, syncing, error, tasks, items, newCount, pending, pushSupport: pushSupport(),
    connect, disconnect, sync, openLink, openCabinet, markDone, enablePush, disablePush, setRemind, markSeen,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCloud(): Cloud {
  const c = useContext(Ctx);
  if (!c) throw new Error('CloudProvider missing');
  return c;
}
