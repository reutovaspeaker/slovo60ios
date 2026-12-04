// ТЕЛЕСУФЛЁР: список 40 текстов → карточка роли («Настройся», ПУСК) → отсчёт 3-2-1 →
// текст плывёт снизу вверх с заданной скоростью (слов в минуту) → итог: время и реальный темп.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, FlatList, Pressable, ScrollView, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { BubbleScreen } from '../../components/Bubble';
import { ResultScreen } from '../../components/Result';
import { useAwake, useOnBackground, useSession } from '../../components/hooks';
import { Btn, Caps, Card, Chip, MenuRow, Screen, T } from '../../components/ui';
import { clock, wordCount } from '../../logic/core';
import { RULES } from '../../logic/rules';
import { BASES } from '../../data/bases';
import { useStore } from '../../store';

const textWords = (i: number) => {
  const t = BASES.tele[i];
  return wordCount(t.blocks.join(' '));
};

let introSeen = false; // правила — один раз за запуск приложения

export function TeleListScreen() {
  const { colors: c } = useStore();
  const nav = useNavigation<any>();
  const [intro, setIntro] = useState(!introSeen);
  if (intro)
    return (
      <BubbleScreen
        text={RULES.tele}
        onOk={() => {
          introSeen = true;
          setIntro(false);
        }}
      />
    );
  return (
    <Screen title="Телесуфлёр" subtitle="Выбери текст для чтения">
      <FlatList
        data={BASES.tele.map((t, i) => ({ t, i }))}
        keyExtractor={(x) => String(x.i)}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28, gap: 10 }}
        renderItem={({ item: { t, i } }) => (
          <MenuRow num={i + 1} title={t.title} sub={`${t.genre} · ${textWords(i)} слов`} onPress={() => nav.navigate('TeleCard', { index: i })} />
        )}
      />
    </Screen>
  );
}

export function TeleCardScreen() {
  const { colors: c, settings } = useStore();
  const nav = useNavigation<any>();
  const { index } = useRoute<any>().params as { index: number };
  const t = BASES.tele[index];
  const words = textWords(index);
  const minutes = words / settings.tele_wpm;
  return (
    <Screen label="Телесуфлёр" onSwipeLeft={() => nav.replace('TeleRead', { index })}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 14, flexGrow: 1 }}>
        <Caps color={c.gold}>{`текст ${index + 1} · ${t.genre}`}</Caps>
        <T w="b" size={32} style={{ lineHeight: 38, letterSpacing: -0.3, marginTop: -6 }}>
          {t.title}
        </T>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip label={`${words} слов`} />
          <Chip icon="clock" label={`≈ ${clock(Math.round(minutes * 60))}`} />
          <Chip label={`${settings.tele_wpm} сл/мин`} />
        </View>
        <Card style={{ backgroundColor: c.card2, borderColor: 'transparent', gap: 6 }}>
          <Caps color={c.gold}>Речевая задача</Caps>
          <T w="m" size={20} style={{ lineHeight: 27 }}>
            {t.task}
          </T>
        </Card>
        {t.hint ? (
          <Card gold style={{ gap: 6 }}>
            <Caps color={c.gold}>Настройся</Caps>
            <T size={19} style={{ lineHeight: 28 }}>
              {t.hint}
            </T>
          </Card>
        ) : null}
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingBottom: 12, paddingTop: 4 }}>
        <Btn label="ПУСК" kind="fill" icon="play" size={19} onPress={() => nav.replace('TeleRead', { index })} />
      </View>
    </Screen>
  );
}

export function TeleReadScreen() {
  const { colors: c, settings, set } = useStore();
  const nav = useNavigation<any>();
  const { index } = useRoute<any>().params as { index: number };
  const t = BASES.tele[index];
  const words = useMemo(() => textWords(index), [index]);

  const [count, setCount] = useState(3); // 3-2-1, потом 0 — читаем
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState<null | { sec: number; wpm: number }>(null);
  const [toast, setToast] = useState('');
  const session = useSession('tele');
  useAwake(!finished);

  const y = useRef(new Animated.Value(0)).current;
  const pos = useRef(0); // сколько пикселей проехало
  const viewH = useRef(0);
  const [vh, setVh] = useState(0);
  const contentH = useRef(0);
  const playMs = useRef(0);
  const wpm = useRef(settings.tele_wpm);
  wpm.current = settings.tele_wpm;
  const pausedRef = useRef(false);
  pausedRef.current = paused || count > 0 || !!finished;

  // отсчёт перед стартом
  useEffect(() => {
    if (count <= 0) return;
    const id = setTimeout(() => setCount((n) => n - 1), 900);
    return () => clearTimeout(id);
  }, [count]);
  useEffect(() => {
    if (count === 0) session.begin();
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps

  // движение текста
  useEffect(() => {
    let raf = 0;
    let last = Date.now();
    const loop = () => {
      const now = Date.now();
      const dt = (now - last) / 1000;
      last = now;
      if (!pausedRef.current && contentH.current > 0) {
        playMs.current += dt * 1000;
        const pxPerWord = contentH.current / Math.max(1, words);
        pos.current += (pxPerWord * wpm.current * dt) / 60;
        y.setValue(-pos.current);
        const marker = viewH.current * 0.35;
        if (pos.current >= viewH.current - marker + contentH.current) {
          const sec = playMs.current / 1000;
          session.end(true);
          setFinished({ sec, wpm: Math.round(words / Math.max(1 / 60, sec / 60)) });
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useOnBackground(() => setPaused(true));

  const speed = (d: number) => {
    const v = Math.max(60, Math.min(200, settings.tele_wpm + d));
    set('tele_wpm', v);
    setToast(`${v} слов/мин`);
  };
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(''), 1200);
    return () => clearTimeout(id);
  }, [toast]);

  if (finished)
    return (
      <ResultScreen
        label="Телесуфлёр"
        title="ГОТОВО!"
        sub={`${t.title}\n\nВремя: ${clock(Math.round(finished.sec))}\nТемп: ${finished.wpm} слов/мин`}
        onAgain={() => nav.replace('TeleCard', { index })}
      />
    );

  return (
    <Screen black label="Телесуфлёр" onSwipeUp={() => speed(10)} onSwipeDown={() => speed(-10)}>
      <View style={{ paddingHorizontal: 16, paddingTop: 6 }}>
        <T w="b" size={18} color="#FFFFFF" numberOfLines={1}>
          {t.title}
        </T>
        <T size={14} color={c.gold} numberOfLines={1}>
          {t.task}
        </T>
      </View>
      <Pressable
        style={{ flex: 1, overflow: 'hidden' }}
        onPress={() => count === 0 && setPaused((p) => !p)}
        onLayout={(e) => {
          viewH.current = e.nativeEvent.layout.height;
          setVh(e.nativeEvent.layout.height);
        }}
      >
        <Animated.View
          style={{ position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 22, opacity: vh ? 1 : 0, transform: [{ translateY: vh }, { translateY: y }] }}
          onLayout={(e) => {
            contentH.current = e.nativeEvent.layout.height;
          }}
        >
          {t.blocks.map((b, i) => (
            <T key={i} w="m" size={30} color="#FFFFFF" style={{ lineHeight: 42, marginBottom: 24 }}>
              {b}
            </T>
          ))}
        </Animated.View>
        {/* золотые метки строки, которую читать */}
        <View pointerEvents="none" style={{ position: 'absolute', top: '35%', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ width: 0, height: 0, borderTopWidth: 12, borderBottomWidth: 12, borderLeftWidth: 14, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: c.gold }} />
          <View style={{ width: 0, height: 0, borderTopWidth: 12, borderBottomWidth: 12, borderRightWidth: 14, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: c.gold }} />
        </View>
        {count > 0 || paused || toast ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ backgroundColor: 'rgba(0,0,0,0.75)', borderRadius: 16, paddingHorizontal: 26, paddingVertical: 14 }}>
              <T w="b" size={count > 0 ? 96 : 30} color={c.gold} style={{ lineHeight: count > 0 ? 110 : 38, textAlign: 'center' }}>
                {count > 0 ? String(count) : toast || 'ПАУЗА'}
              </T>
            </View>
          </View>
        ) : null}
      </Pressable>
      <T size={13} color="#9A9A9A" style={{ textAlign: 'center', paddingBottom: 4 }}>
        {`${settings.tele_wpm} сл/мин · тап — пауза · свайп ↑ быстрее, ↓ медленнее`}
      </T>
    </Screen>
  );
}
