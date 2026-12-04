import React, { useEffect } from 'react';
import { Alert, Image, Platform, Pressable, ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import {
  Btn, Caps, Card, Chip, Glow, Group, type IconName, Icon, IconBadge, MenuRow, Screen, SectionLabel, Stepper, T, Tile, useLayout,
} from '../components/ui';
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

const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
};

/** Крупная плитка раздела на главном экране. */
function NavTile({
  icon, title, sub, onPress, badge, style,
}: { icon: IconName; title: string; sub: string; onPress: () => void; badge?: number; style?: object }) {
  const { colors: c } = useStore();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        { flex: 1, minHeight: 124, backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: R.lg, padding: 16, justifyContent: 'space-between' },
        { opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <IconBadge name={icon} size={42} />
        {badge ? (
          <View style={{ minWidth: 24, height: 24, borderRadius: 12, backgroundColor: c.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7 }}>
            <T w="b" size={13} color={c.onGold} style={{ lineHeight: 16 }}>{badge}</T>
          </View>
        ) : (
          <Icon name="arrow" size={18} color={c.textDim} />
        )}
      </View>
      <View style={{ marginTop: 12 }}>
        <T w="b" size={19} style={{ lineHeight: 23 }}>{title}</T>
        <T size={13} color={c.textDim} style={{ lineHeight: 17, marginTop: 2 }} numberOfLines={2}>{sub}</T>
      </View>
    </Pressable>
  );
}

function MiniStat({ value, label }: { value: string | number; label: string }) {
  const { colors: c } = useStore();
  return (
    <View style={{ flex: 1, backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: R.md, paddingVertical: 12, paddingHorizontal: 14 }}>
      <T w="b" size={24} color={c.gold} style={{ lineHeight: 28 }}>{String(value)}</T>
      <T size={12} color={c.textDim} style={{ lineHeight: 15 }} numberOfLines={1}>{label}</T>
    </View>
  );
}

export function HomeScreen() {
  const nav = useNavigation<any>();
  const { journal, colors: c } = useStore();
  const cloud = useCloud();
  const L = useLayout();
  useOpenFromNotification(React.useCallback(() => nav.navigate('Cloud'), [nav]));
  const cloudSub = !cloud.on
    ? 'Кабинет и тренер'
    : cloud.newCount
      ? `Новое от тренера: ${cloud.newCount}`
      : cloud.student
        ? cloud.student
        : `Код ${cloud.code}`;
  const streak = streakDays(journal);
  const today = new Date().toDateString();
  const todayCount = journal.filter((e) => new Date(e.ts * 1000).toDateString() === today).length;
  const totalMin = Math.round(journal.reduce((a, e) => a + e.sec, 0) / 60);
  const best = aggregate(journal).slovo60?.best ?? -1;
  return (
    <Screen onSwipeRight={null}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: SP, paddingTop: 10, paddingBottom: 16, gap: 12 }}>
        {/* шапка: логотип и серия */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
          <Image source={LOGO} style={{ width: 84, height: 59 }} resizeMode="contain" />
          {streak > 0 ? <Chip icon="flame" label={`${pl(streak, 'день', 'дня', 'дней')} подряд`} /> : null}
        </View>
        <View style={{ marginBottom: 2 }}>
          <Caps>{greeting()}</Caps>
          <T w="b" size={Math.round(30 * Math.min(L.k, 1.1))} style={{ lineHeight: Math.round(36 * Math.min(L.k, 1.1)), letterSpacing: -0.4, marginTop: 2 }}>
            {todayCount ? `Сегодня ${pl(todayCount, 'тренировка', 'тренировки', 'тренировок')}` : 'Готов к разминке?'}
          </T>
        </View>

        {/* главная карточка: быстрый старт СЛОВО60 */}
        <Pressable
          onPress={() => nav.navigate('Slovo60')}
          style={({ pressed }) => ({
            backgroundColor: c.card, borderColor: c.goldLine, borderWidth: 1, borderRadius: R.xl, padding: 22, overflow: 'hidden',
            flexDirection: 'row', alignItems: 'center', gap: 16, opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.985 : 1 }],
          })}
        >
          <Glow size={300} style={{ right: -110, top: -110 }} />
          <View style={{ flex: 1 }}>
            <Caps color={c.gold}>Разминка дня</Caps>
            <T w="b" size={30} style={{ lineHeight: 36, marginTop: 6, letterSpacing: 0.5 }}>СЛОВО60</T>
            <T size={14} color={c.textDim} style={{ lineHeight: 19, marginTop: 4 }}>
              {best > 0 ? `1 минута, максимум слов · рекорд ${best}` : '1 минута — назови как можно больше слов'}
            </T>
          </View>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.gold, alignItems: 'center', justifyContent: 'center', paddingLeft: 4 }}>
            <Icon name="play" size={26} color={c.onGold} />
          </View>
        </Pressable>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <MiniStat value={todayCount} label="сегодня" />
          <MiniStat value={streak} label={`${plural(streak, 'день', 'дня', 'дней')} подряд`} />
          <MiniStat value={totalMin} label="минут всего" />
        </View>

        {/* разделы: сетка растягивается на весь оставшийся экран */}
        <View style={{ flex: 1, gap: 12, marginTop: 4 }}>
          <View style={{ flex: 1, flexDirection: 'row', gap: 12 }}>
            <NavTile icon="mic" title="Тренажёры" sub={`${TRAINERS.length} упражнений для речи`} onPress={() => nav.navigate('Trainers')} />
            <NavTile icon="wind" title="Утилиты" sub="Дыхание, артикуляция, таймер" onPress={() => nav.navigate('Utils')} />
          </View>
          <View style={{ flex: 1, flexDirection: 'row', gap: 12 }}>
            <NavTile
              icon="trophy"
              title="Рекорды"
              sub={journal.length ? `${pl(journal.length, 'тренировка', 'тренировки', 'тренировок')}` : 'Статистика тренировок'}
              onPress={() => nav.navigate('Records')}
            />
            <NavTile icon="bell" title="Тебе слово" sub={cloudSub} badge={cloud.newCount || undefined} onPress={() => nav.navigate('Cloud')} />
          </View>
        </View>
        <MenuRow icon="sliders" title="Настройки" sub="Темп, база слов, тема" onPress={() => nav.navigate('Settings')} />
      </ScrollView>
    </Screen>
  );
}

export function TrainersScreen() {
  const nav = useNavigation<any>();
  const { journal } = useStore();
  const agg = aggregate(journal);
  const rows: (typeof TRAINERS)[] = [];
  for (let i = 0; i < TRAINERS.length; i += 2) rows.push(TRAINERS.slice(i, i + 2));
  return (
    <Screen title="Тренажёры" subtitle={`${TRAINERS.length} упражнений — выбери любое`}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: SP, paddingBottom: 16, gap: 12 }}>
        {rows.map((row, r) => (
          <View key={r} style={{ flex: 1, flexDirection: 'row', gap: 12, minHeight: 100 }}>
            {row.map((t, j) => (
              <Tile
                key={t.key}
                num={r * 2 + j + 1}
                label={t.title}
                best={t.scored ? agg[t.key]?.best : undefined}
                onPress={() => nav.navigate(t.route)}
                style={{ flex: 1 }}
              />
            ))}
            {row.length < 2 ? <View style={{ flex: 1 }} /> : null}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const UTIL_META: Record<string, { icon: IconName; sub: string }> = {
  breath: { icon: 'wind', sub: 'Успокоить дыхание перед выходом: 4-7-8, квадрат, ровное' },
  artic: { icon: 'smile', sub: 'Гимнастика для губ и языка — упражнения по очереди' },
  timer: { icon: 'clock', sub: 'Время выступления: золото в конце, перебор красным' },
};

export function UtilsScreen() {
  const nav = useNavigation<any>();
  const { colors: c } = useStore();
  const tm = useSpeechTimer();
  return (
    <Screen title="Утилиты" subtitle="Разогрев перед выступлением">
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: SP, paddingBottom: 16, gap: 12 }}>
        {UTILS.map((u, i) => {
          const m = UTIL_META[u.key] ?? { icon: 'clock' as IconName, sub: '' };
          const running = u.key === 'timer' && tm.running;
          return (
            <Pressable
              key={u.key}
              onPress={() => nav.navigate(u.route)}
              style={({ pressed }) => ({
                flex: 1, minHeight: 140, backgroundColor: c.card, borderColor: running ? c.goldLine : c.line, borderWidth: 1, borderRadius: R.xl,
                padding: 20, justifyContent: 'space-between', overflow: 'hidden', opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.985 : 1 }],
              })}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <IconBadge name={m.icon} size={52} />
                {running ? (
                  <Chip icon="clock" label={clock(Math.ceil(speechTimer.left()))} strong />
                ) : (
                  <T w="b" size={15} color={c.gold} style={{ letterSpacing: 1 }}>{String(i + 1).padStart(2, '0')}</T>
                )}
              </View>
              <View>
                <T w="b" size={24} style={{ lineHeight: 29 }}>{u.title.charAt(0) + u.title.slice(1).toLowerCase()}</T>
                <T size={14} color={c.textDim} style={{ lineHeight: 19, marginTop: 3 }}>{running ? 'идёт выступление — открыть таймер' : m.sub}</T>
              </View>
            </Pressable>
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
      <T w="b" size={36} color={c.gold} style={{ lineHeight: 42 }}>
        {String(value)}
      </T>
      <T size={13} color={c.textDim} style={{ textAlign: 'center', lineHeight: 16 }}>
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
  const row = (t: (typeof ALL_ACTIVITIES)[number]) => {
    const st = agg[t.key];
    return (
      <View key={t.key} style={{ paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: st ? 1 : 0.55 }}>
        <View style={{ flex: 1 }}>
          <T w="b" size={15} style={{ letterSpacing: 0.4 }}>
            {t.title}
          </T>
          <T size={13} color={c.textDim} style={{ marginTop: 2 }}>
            {st ? `${st.count} раз · ${Math.round(st.seconds / 60)} мин · до конца ${st.doneCount}` : 'ещё не было'}
          </T>
        </View>
        {t.scored && st && st.best >= 0 ? (
          <View style={{ alignItems: 'center', backgroundColor: c.goldSoft, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5, minWidth: 60 }}>
            <T w="b" size={22} color={c.gold} style={{ lineHeight: 26 }}>
              {st.best}
            </T>
            <T size={10} color={c.gold} style={{ lineHeight: 12, letterSpacing: 1 }}>
              РЕКОРД
            </T>
          </View>
        ) : null}
      </View>
    );
  };
  return (
    <Screen title="Рекорды" subtitle={journal.length ? 'Статистика на этом телефоне' : 'Здесь появится статистика тренировок'}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: SP, paddingBottom: 28, gap: 10 }}>
        <Card gold style={{ flexDirection: 'row', paddingVertical: 24, overflow: 'hidden' }}>
          <Glow size={260} style={{ left: -60, top: -120 }} />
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
        <SectionLabel>Тренажёры</SectionLabel>
        <Group>{TRAINERS.map(row)}</Group>
        <SectionLabel>Утилиты</SectionLabel>
        <Group>{UTILS.map(row)}</Group>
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
    <Group>
      {defs.map((d) => {
        const v = settings[d.key];
        const shown = d.options ? d.options[v] : String(d.paced ? paced(v, settings.pace) : v);
        return (
          <View key={d.key} style={{ paddingVertical: 10, paddingLeft: 16, paddingRight: 10, flexDirection: 'row', alignItems: 'center', minHeight: 60 }}>
            <T size={16} style={{ flex: 1, paddingRight: 8, lineHeight: 21 }}>
              {d.label}
            </T>
            <Stepper value={shown} onMinus={() => set(d.key, v - d.step)} onPlus={() => set(d.key, v + d.step)} />
          </View>
        );
      })}
    </Group>
  );
  const bases =
    `Слов: ${Object.values(BASES.words).reduce((a, w) => a + w.length, 0)} · вопросов: ${BASES.questions.length} · для ролевых игр: ${BASES.roleQuestions.length}\n` +
    `Тезисов: ${BASES.theses.length} · скороговорок: ${BASES.twisters.length} · эмоций: ${BASES.emotions.length}\n` +
    `Ролей: ${BASES.roles.length} · текстов суфлёра: ${BASES.tele.length}`;
  return (
    <Screen title="Настройки">
      <ScrollView contentContainerStyle={{ paddingHorizontal: SP, paddingBottom: 32, gap: 10 }}>
        <SectionLabel style={{ marginTop: 0 }}>Общие</SectionLabel>
        {group(visible.filter((d) => GENERAL.has(d.key)))}
        <SectionLabel>Время упражнений</SectionLabel>
        {group(visible.filter((d) => !GENERAL.has(d.key)))}
        <T size={13} color={c.textDim} style={{ marginHorizontal: 4, lineHeight: 18 }}>
          {`Время тренажёров показано с учётом темпа (×${k}). СЛОВО60 — всегда 60 с, МОЙ ДЕНЬ — по «сек/слово».`}
        </T>

        <SectionLabel>Базы</SectionLabel>
        <Card style={{ gap: 6 }}>
          <T w="b" size={16}>{`${TRAINERS.length} тренажёров`}</T>
          <T size={14} color={c.textDim} style={{ lineHeight: 21 }}>
            {bases}
          </T>
        </Card>

        <View style={{ gap: 10, marginTop: 14 }}>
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
          СЛОВО60 · tebeslovo.ru · v1.2
        </T>
      </ScrollView>
    </Screen>
  );
}
