import React from 'react';
import { Alert, Image, Platform, Pressable, ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { Btn, Card, Screen, T, Tile } from '../components/ui';
import { ALL_ACTIVITIES, TRAINERS, UTILS } from '../logic/catalog';
import { clock, paced, plural } from '../logic/core';
import { SETTINGS } from '../logic/settings';
import { aggregate, streakDays } from '../logic/stats';
import { BASES } from '../data/bases';
import { useStore } from '../store';
import { speechTimer, useSpeechTimer } from './utils/Timer';

const LOGO = require('../../assets/img/logo.png');

/** Подтверждение: в браузере Alert не работает, там — window.confirm. */
function confirmAction(title: string, text: string, ok: string, onOk: () => void, destructive = false) {
  if (Platform.OS === 'web') {
    if ((globalThis as any).confirm?.(`${title}\n\n${text}`)) onOk();
    return;
  }
  Alert.alert(title, text, [
    { text: 'Отмена', style: 'cancel' },
    { text: ok, style: destructive ? 'destructive' : 'default', onPress: onOk },
  ]);
}

export function HomeScreen() {
  const nav = useNavigation<any>();
  const { journal, colors: c } = useStore();
  const streak = streakDays(journal);
  const today = new Date().toDateString();
  const todayCount = journal.filter((e) => new Date(e.ts * 1000).toDateString() === today).length;
  return (
    <Screen onSwipeRight={null}>
      <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 8 }}>
        <Image source={LOGO} style={{ width: 170, height: 120 }} resizeMode="contain" />
      </View>
      <Card style={{ marginHorizontal: 14, marginBottom: 12, paddingVertical: 12 }}>
        <T w="b" size={18}>
          {todayCount ? `Сегодня: ${todayCount} ${plural(todayCount, 'тренировка', 'тренировки', 'тренировок')}` : 'Сегодня ещё не тренировался'}
        </T>
        <T size={15} color={c.gold}>
          {streak > 1 ? `${streak} ${plural(streak, 'день', 'дня', 'дней')} подряд — так держать!` : 'Начни с СЛОВО60 — одна минута'}
        </T>
      </Card>
      <View style={{ flex: 1, paddingHorizontal: 14, paddingBottom: 14, gap: 12 }}>
        <View style={{ flex: 1, flexDirection: 'row', gap: 12 }}>
          <Tile big label="ТРЕНАЖЁРЫ" onPress={() => nav.navigate('Trainers')} style={{ flex: 1 }} />
          <Tile big label="УТИЛИТЫ" onPress={() => nav.navigate('Utils')} style={{ flex: 1 }} />
        </View>
        <View style={{ flex: 1, flexDirection: 'row', gap: 12 }}>
          <Tile big label="РЕКОРДЫ" onPress={() => nav.navigate('Records')} style={{ flex: 1 }} />
          <Tile big label="НАСТРОЙКИ" onPress={() => nav.navigate('Settings')} style={{ flex: 1 }} />
        </View>
      </View>
    </Screen>
  );
}

export function TrainersScreen() {
  const nav = useNavigation<any>();
  return (
    <Screen title="ТРЕНАЖЁРЫ">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {TRAINERS.map((t, i) => (
          <Tile key={t.key} num={i + 1} label={t.title} onPress={() => nav.navigate(t.route)} style={{ width: '48%', height: 104 }} />
        ))}
      </ScrollView>
    </Screen>
  );
}

export function UtilsScreen() {
  const nav = useNavigation<any>();
  const { colors: c } = useStore();
  const tm = useSpeechTimer();
  return (
    <Screen title="УТИЛИТЫ">
      <View style={{ padding: 14, gap: 14 }}>
        {UTILS.map((u, i) => {
          const extra = u.key === 'timer' && tm.running ? ` ${clock(Math.ceil(speechTimer.left()))}` : '';
          return (
            <Pressable key={u.key} onPress={() => nav.navigate(u.route)}>
              {({ pressed }) => (
                <Card style={{ opacity: pressed ? 0.7 : 1, paddingVertical: 22 }}>
                  <T w="b" size={24}>
                    {`${i + 1}. ${u.title}${extra}`}
                  </T>
                </Card>
              )}
            </Pressable>
          );
        })}
        <T size={17} color={c.textDim} style={{ textAlign: 'center', marginTop: 10 }}>
          разогрев перед выступлением
        </T>
      </View>
    </Screen>
  );
}

export function RecordsScreen() {
  const { journal, colors: c } = useStore();
  const agg = aggregate(journal);
  const totalMin = Math.round(journal.reduce((a, e) => a + e.sec, 0) / 60);
  return (
    <Screen title="РЕКОРДЫ">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 24, gap: 10 }}>
        <Card style={{ alignItems: 'center' }}>
          <T w="b" size={22}>
            {`Всего: ${journal.length} ${plural(journal.length, 'тренировка', 'тренировки', 'тренировок')}`}
          </T>
          <T size={17} color={c.gold}>
            {`${totalMin} мин · ${streakDays(journal)} ${plural(streakDays(journal), 'день', 'дня', 'дней')} подряд`}
          </T>
        </Card>
        {ALL_ACTIVITIES.map((t, i) => {
          const s = agg[t.key];
          return (
            <View
              key={t.key}
              style={{ backgroundColor: i % 2 ? c.card2 : c.card, borderRadius: 10, padding: 12, flexDirection: 'row', alignItems: 'center' }}
            >
              <View style={{ flex: 1 }}>
                <T w="b" size={16}>
                  {t.title}
                </T>
                <T size={14} color={c.textDim}>
                  {s ? `${s.count} раз · ${Math.round(s.seconds / 60)} мин · до конца ${s.doneCount}` : 'ещё не было'}
                </T>
              </View>
              {t.scored && s && s.best >= 0 ? (
                <View style={{ alignItems: 'center' }}>
                  <T size={12} color={c.gold}>
                    рекорд
                  </T>
                  <T w="b" size={30} color={c.gold}>
                    {s.best}
                  </T>
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

export function SettingsScreen() {
  const { settings, set, resetSettings, clearJournal, colors: c } = useStore();
  const k = settings.pace + 1;
  return (
    <Screen title="НАСТРОЙКИ">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 30, gap: 8 }}>
        {SETTINGS.filter((d) => !d.hidden).map((d, i) => {
          const v = settings[d.key];
          const shown = d.options ? d.options[v] : String(d.paced ? paced(v, settings.pace) : v);
          return (
            <View
              key={d.key}
              style={{ backgroundColor: i % 2 ? c.card2 : c.card, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' }}
            >
              <T size={17} style={{ flex: 1 }}>
                {d.label}
              </T>
              <Btn label="−" size={20} onPress={() => set(d.key, v - d.step)} style={{ width: 46, paddingVertical: 4, paddingHorizontal: 0 }} />
              <T w="b" size={17} color={c.gold} style={{ minWidth: 112, textAlign: 'center' }}>
                {shown}
              </T>
              <Btn label="+" size={20} onPress={() => set(d.key, v + d.step)} style={{ width: 46, paddingVertical: 4, paddingHorizontal: 0 }} />
            </View>
          );
        })}
        <T size={14} color={c.textDim} style={{ marginTop: 6 }}>
          {`Время тренажёров показано с учётом темпа (×${k}). СЛОВО60 — всегда 60 с, МОЙ ДЕНЬ — по «сек/слово».`}
        </T>
        <Card style={{ marginTop: 12 }}>
          <T w="b" size={17} color={c.gold}>
            Базы
          </T>
          <T size={15}>
            {`Тренажёров: ${TRAINERS.length}\nСлов: ${Object.values(BASES.words).reduce((a, w) => a + w.length, 0)}, вопросов: ${BASES.questions.length}, для ролевых игр: ${BASES.roleQuestions.length}\n` +
              `Тезисов: ${BASES.theses.length}, скороговорок: ${BASES.twisters.length}\nЭмоций: ${BASES.emotions.length}, ролей: ${BASES.roles.length}, текстов суфлёра: ${BASES.tele.length}`}
          </T>
        </Card>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
          <Btn
            label="СБРОСИТЬ НАСТРОЙКИ"
            size={14}
            style={{ flex: 1 }}
            onPress={() => confirmAction('Сбросить настройки?', 'Вернуть значения по умолчанию.', 'Сбросить', resetSettings)}
          />
          <Btn
            label="ОЧИСТИТЬ РЕКОРДЫ"
            size={14}
            style={{ flex: 1 }}
            onPress={() => confirmAction('Очистить рекорды?', 'Вся статистика тренировок будет удалена. Это нельзя отменить.', 'Удалить', clearJournal, true)}
          />
        </View>
        <T size={13} color={c.textDim} style={{ textAlign: 'center', marginTop: 14 }}>
          СЛОВО60 · tebeslovo.ru · v1.0
        </T>
      </ScrollView>
    </Screen>
  );
}
