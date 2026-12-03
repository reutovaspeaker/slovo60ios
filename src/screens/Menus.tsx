import React, { useEffect } from 'react';
import { Alert, Image, Platform, ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { Btn, Card, type IconName, Icon, MenuRow, Screen, SectionLabel, Stepper, T, Tile } from '../components/ui';
import { ALL_ACTIVITIES, TRAINERS, UTILS } from '../logic/catalog';
import { clock, paced, plural } from '../logic/core';
import { SETTINGS } from '../logic/settings';
import { aggregate, streakDays } from '../logic/stats';
import { BASES } from '../data/bases';
import { useStore } from '../store';
import { useCloud } from '../cloud';
import { R, SP } from '../theme';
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

const pl = (n: number, a: string, b: string, c: string) => `${n} ${plural(n, a, b, c)}`;

/** Нажали на уведомление — открыть раздел «Тебе слово» (адрес ?open=cloud или сообщение от обработчика уведомлений). */
function useOpenFromNotification(open: () => void) {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const w = globalThis as any;
    try {
      const q = new URLSearchParams(w.location?.search ?? '');
      if (q.get('open') === 'cloud') {
        w.history?.replaceState?.(null, '', w.location.pathname);
        open();
      }
    } catch {
      // нет адресной строки — пропускаем
    }
    const sw = w.navigator?.serviceWorker;
    const onMsg = (e: { data?: { type?: string } }) => { if (e.data?.type === 'open-cloud') open(); };
    sw?.addEventListener?.('message', onMsg);
    return () => sw?.removeEventListener?.('message', onMsg);
  }, [open]);
}

export function HomeScreen() {
  const nav = useNavigation<any>();
  const { journal, colors: c } = useStore();
  const cloud = useCloud();
  useOpenFromNotification(React.useCallback(() => nav.navigate('Cloud'), [nav]));
  const cloudSub = !cloud.on
    ? 'Кабинет, тренер, уведомления'
    : cloud.newCount
      ? `Новое от тренера: ${cloud.newCount}`
      : cloud.student
        ? `Кабинет: ${cloud.student}`
        : `Код ${cloud.code} · не привязано`;
  const streak = streakDays(journal);
  const today = new Date().toDateString();
  const todayCount = journal.filter((e) => new Date(e.ts * 1000).toDateString() === today).length;
  const totalMin = Math.round(journal.reduce((a, e) => a + e.sec, 0) / 60);
  return (
    <Screen onSwipeRight={null}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: SP, paddingTop: 8, paddingBottom: 28, gap: 12 }}>
        <View style={{ alignItems: 'center', paddingVertical: 6 }}>
          <Image source={LOGO} style={{ width: 150, height: 104 }} resizeMode="contain" />
        </View>

        {/* главная карточка: сегодня + быстрый старт */}
        <View style={{ backgroundColor: c.card, borderColor: c.goldLine, borderWidth: 1, borderRadius: R.lg, padding: 20, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <T w="m" size={13} color={c.textDim} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>
                Сегодня
              </T>
              <T w="b" size={24} style={{ lineHeight: 30, marginTop: 4 }}>
                {todayCount ? pl(todayCount, 'тренировка', 'тренировки', 'тренировок') : 'Ещё не тренировался'}
              </T>
            </View>
            {streak > 0 ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.goldSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 }}>
                <Icon name="flame" size={16} color={c.gold} />
                <T w="b" size={14} color={c.gold} style={{ lineHeight: 18 }}>
                  {pl(streak, 'день', 'дня', 'дней')}
                </T>
              </View>
            ) : null}
          </View>
          <T size={15} color={c.textDim} style={{ marginTop: -6 }}>
            {streak > 1 ? 'Серия не прерывается — так держать!' : 'Начни с разминки: одна минута, максимум слов.'}
          </T>
          <Btn label="СЛОВО60 · 1 минута" kind="fill" icon="play" onPress={() => nav.navigate('Slovo60')} />
        </View>

        <SectionLabel>Разделы</SectionLabel>
        <MenuRow icon="mic" title="Тренажёры" sub={`${TRAINERS.length} упражнений для речи`} onPress={() => nav.navigate('Trainers')} />
        <MenuRow icon="wind" title="Утилиты" sub="Дыхание, артикуляция, таймер" onPress={() => nav.navigate('Utils')} />
        <MenuRow
          icon="trophy"
          title="Рекорды"
          sub={journal.length ? `${pl(journal.length, 'тренировка', 'тренировки', 'тренировок')} · ${totalMin} мин` : 'Здесь появится статистика'}
          onPress={() => nav.navigate('Records')}
        />
        <MenuRow
          icon="bell"
          title="Тебе слово"
          sub={cloudSub}
          onPress={() => nav.navigate('Cloud')}
          right={cloud.newCount ? (
            <View style={{ minWidth: 24, height: 24, borderRadius: 12, backgroundColor: c.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
              <T w="b" size={13} color={c.onGold} style={{ lineHeight: 16 }}>{cloud.newCount}</T>
            </View>
          ) : undefined}
        />
        <MenuRow icon="sliders" title="Настройки" sub="Темп, база слов, тема" onPress={() => nav.navigate('Settings')} />
      </ScrollView>
    </Screen>
  );
}

export function TrainersScreen() {
  const nav = useNavigation<any>();
  const rows: (typeof TRAINERS)[] = [];
  for (let i = 0; i < TRAINERS.length; i += 2) rows.push(TRAINERS.slice(i, i + 2));
  return (
    <Screen title="Тренажёры" subtitle="Выбери упражнение">
      <ScrollView contentContainerStyle={{ paddingHorizontal: SP, paddingBottom: 28, gap: 12 }}>
        {rows.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row', gap: 12 }}>
            {row.map((t, j) => (
              <Tile key={t.key} num={r * 2 + j + 1} label={t.title} onPress={() => nav.navigate(t.route)} style={{ flex: 1, height: 116 }} />
            ))}
            {row.length < 2 ? <View style={{ flex: 1 }} /> : null}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const UTIL_META: Record<string, { icon: IconName; sub: string }> = {
  breath: { icon: 'wind', sub: 'Успокоить дыхание перед выходом' },
  artic: { icon: 'smile', sub: 'Гимнастика для губ и языка' },
  timer: { icon: 'clock', sub: 'Время выступления' },
};

export function UtilsScreen() {
  const nav = useNavigation<any>();
  const { colors: c } = useStore();
  const tm = useSpeechTimer();
  return (
    <Screen title="Утилиты" subtitle="Разогрев перед выступлением">
      <ScrollView contentContainerStyle={{ paddingHorizontal: SP, paddingBottom: 28, gap: 12 }}>
        {UTILS.map((u) => {
          const m = UTIL_META[u.key] ?? { icon: 'clock' as IconName, sub: '' };
          const running = u.key === 'timer' && tm.running;
          return (
            <MenuRow
              key={u.key}
              icon={m.icon}
              title={u.title.charAt(0) + u.title.slice(1).toLowerCase()}
              sub={running ? 'идёт' : m.sub}
              onPress={() => nav.navigate(u.route)}
              right={
                running ? (
                  <T w="b" size={18} color={c.gold}>
                    {clock(Math.ceil(speechTimer.left()))}
                  </T>
                ) : undefined
              }
            />
          );
        })}
      </ScrollView>
    </Screen>
  );
}

function Stat({ value, label }: { value: string | number; label: string }) {
  const { colors: c } = useStore();
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <T w="b" size={30} color={c.gold} style={{ lineHeight: 36 }}>
        {String(value)}
      </T>
      <T size={13} color={c.textDim} style={{ textAlign: 'center' }}>
        {label}
      </T>
    </View>
  );
}

export function RecordsScreen() {
  const { journal, colors: c } = useStore();
  const cloud = useCloud();
  const agg = aggregate(journal);
  const totalMin = Math.round(journal.reduce((a, e) => a + e.sec, 0) / 60);
  const streak = streakDays(journal);
  return (
    <Screen title="Рекорды">
      <ScrollView contentContainerStyle={{ paddingHorizontal: SP, paddingBottom: 28, gap: 12 }}>
        <Card gold style={{ flexDirection: 'row', paddingVertical: 20 }}>
          <Stat value={journal.length} label={plural(journal.length, 'тренировка', 'тренировки', 'тренировок')} />
          <View style={{ width: 1, backgroundColor: c.line }} />
          <Stat value={totalMin} label="минут" />
          <View style={{ width: 1, backgroundColor: c.line }} />
          <Stat value={streak} label={`${plural(streak, 'день', 'дня', 'дней')} подряд`} />
        </Card>
        {cloud.on && cloud.student ? (
          <T size={13} color={c.textDim} style={{ marginHorizontal: 4, lineHeight: 18 }}>
            {`Рекорды и тренировки видны в кабинете «Тебе слово» — вам и вашему тренеру.${cloud.pending ? ` Ждут отправки: ${cloud.pending}.` : ''}`}
          </T>
        ) : null}
        <SectionLabel>По упражнениям</SectionLabel>
        <View style={{ backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: R.md + 2, overflow: 'hidden' }}>
          {ALL_ACTIVITIES.map((t, i) => {
            const s = agg[t.key];
            return (
              <View
                key={t.key}
                style={{ paddingVertical: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}
              >
                <View style={{ flex: 1 }}>
                  <T w="b" size={15} style={{ letterSpacing: 0.3 }}>
                    {t.title}
                  </T>
                  <T size={13} color={c.textDim}>
                    {s ? `${s.count} раз · ${Math.round(s.seconds / 60)} мин · до конца ${s.doneCount}` : 'ещё не было'}
                  </T>
                </View>
                {t.scored && s && s.best >= 0 ? (
                  <View style={{ alignItems: 'center', backgroundColor: c.goldSoft, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, minWidth: 56 }}>
                    <T w="b" size={22} color={c.gold} style={{ lineHeight: 26 }}>
                      {s.best}
                    </T>
                    <T size={11} color={c.gold} style={{ lineHeight: 13 }}>
                      рекорд
                    </T>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </Screen>
  );
}

const GENERAL = new Set(['theme', 'pace', 'word_base', 'haptics']);

export function SettingsScreen() {
  const { settings, set, resetSettings, clearJournal, colors: c } = useStore();
  const k = settings.pace + 1;
  const visible = SETTINGS.filter((d) => !d.hidden);
  const group = (defs: typeof visible) => (
    <View style={{ backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: R.md + 2, overflow: 'hidden' }}>
      {defs.map((d, i) => {
        const v = settings[d.key];
        const shown = d.options ? d.options[v] : String(d.paced ? paced(v, settings.pace) : v);
        return (
          <View
            key={d.key}
            style={{ paddingVertical: 10, paddingLeft: 16, paddingRight: 10, flexDirection: 'row', alignItems: 'center', borderTopWidth: i ? 1 : 0, borderTopColor: c.line, minHeight: 56 }}
          >
            <T size={16} style={{ flex: 1, paddingRight: 8 }}>
              {d.label}
            </T>
            <Stepper value={shown} onMinus={() => set(d.key, v - d.step)} onPlus={() => set(d.key, v + d.step)} />
          </View>
        );
      })}
    </View>
  );
  return (
    <Screen title="Настройки">
      <ScrollView contentContainerStyle={{ paddingHorizontal: SP, paddingBottom: 32, gap: 10 }}>
        <SectionLabel>Общие</SectionLabel>
        {group(visible.filter((d) => GENERAL.has(d.key)))}
        <SectionLabel>Время упражнений</SectionLabel>
        {group(visible.filter((d) => !GENERAL.has(d.key)))}
        <T size={13} color={c.textDim} style={{ marginHorizontal: 4, lineHeight: 18 }}>
          {`Время тренажёров показано с учётом темпа (×${k}). СЛОВО60 — всегда 60 с, МОЙ ДЕНЬ — по «сек/слово».`}
        </T>

        <SectionLabel>Базы</SectionLabel>
        <Card>
          <T size={15} style={{ lineHeight: 22 }}>
            {`Тренажёров: ${TRAINERS.length}\nСлов: ${Object.values(BASES.words).reduce((a, w) => a + w.length, 0)}, вопросов: ${BASES.questions.length}, для ролевых игр: ${BASES.roleQuestions.length}\n` +
              `Тезисов: ${BASES.theses.length}, скороговорок: ${BASES.twisters.length}\nЭмоций: ${BASES.emotions.length}, ролей: ${BASES.roles.length}, текстов суфлёра: ${BASES.tele.length}`}
          </T>
        </Card>

        <View style={{ gap: 10, marginTop: 10 }}>
          <Btn
            label="Сбросить настройки"
            size={16}
            onPress={() => confirmAction('Сбросить настройки?', 'Вернуть значения по умолчанию.', 'Сбросить', resetSettings)}
          />
          <Btn
            label="Очистить рекорды"
            size={16}
            color={c.warn}
            onPress={() => confirmAction('Очистить рекорды?', 'Вся статистика тренировок на телефоне будет удалена. Это нельзя отменить. То, что уже ушло в кабинет «Тебе слово», там сохранится.', 'Удалить', clearJournal, true)}
          />
        </View>
        <T size={13} color={c.textDim} style={{ textAlign: 'center', marginTop: 14 }}>
          СЛОВО60 · tebeslovo.ru · v1.1
        </T>
      </ScrollView>
    </Screen>
  );
}
