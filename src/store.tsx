import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';
import * as Haptics from 'expo-haptics';

import { DEFAULT_SETTINGS, Settings, SettingKey, clampSetting } from './logic/settings';
import { JournalEntry, addEntry } from './logic/stats';
import type { TrainerKey } from './logic/catalog';
import { DARK, LIGHT, Palette } from './theme';

const K_SETTINGS = 'slovo60.settings.v1';
const K_JOURNAL = 'slovo60.journal.v1';

interface Store {
  ready: boolean;
  settings: Settings;
  set: (key: SettingKey, value: number) => void;
  resetSettings: () => void;
  journal: JournalEntry[];
  /** записать тренировку (короче 5 с не пишется) */
  log: (tr: TrainerKey, sec: number, score: number, done: boolean) => void;
  clearJournal: () => void;
  colors: Palette;
  /** лёгкая вибрация на тап (если включена) */
  tick: () => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const loaded = useRef(false);
  const scheme = useColorScheme();

  useEffect(() => {
    (async () => {
      try {
        const [s, j] = await AsyncStorage.multiGet([K_SETTINGS, K_JOURNAL]);
        if (s[1]) {
          const saved = JSON.parse(s[1]) as Partial<Settings>;
          const merged = { ...DEFAULT_SETTINGS };
          for (const k of Object.keys(merged) as SettingKey[]) {
            if (typeof saved[k] === 'number') merged[k] = clampSetting(k, saved[k]!);
          }
          setSettings(merged);
        }
        if (j[1]) setJournal(JSON.parse(j[1]));
      } catch {
        // повреждённые данные — начинаем с настроек по умолчанию
      }
      loaded.current = true;
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(K_SETTINGS, JSON.stringify(settings)).catch(() => {});
  }, [settings]);
  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(K_JOURNAL, JSON.stringify(journal)).catch(() => {});
  }, [journal]);

  const set = useCallback((key: SettingKey, value: number) => {
    setSettings((s) => ({ ...s, [key]: clampSetting(key, value) }));
  }, []);
  const resetSettings = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  const log = useCallback((tr: TrainerKey, sec: number, score: number, done: boolean) => {
    setJournal((j) => addEntry(j, { tr, sec: Math.round(sec), score, done, ts: Math.floor(Date.now() / 1000) }));
  }, []);
  const clearJournal = useCallback(() => setJournal([]), []);

  const dark = settings.theme === 0 || (settings.theme === 2 && scheme !== 'light');
  const colors = dark ? DARK : LIGHT;

  const haptics = settings.haptics === 1 && Platform.OS !== 'web';
  const tick = useCallback(() => {
    if (haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, [haptics]);

  const value = useMemo(
    () => ({ ready, settings, set, resetSettings, journal, log, clearJournal, colors, tick }),
    [ready, settings, set, resetSettings, journal, log, clearJournal, colors, tick],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}

export const useColors = () => useStore().colors;
