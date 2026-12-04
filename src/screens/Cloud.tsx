// Экран «Тебе слово»: связь с кабинетом — код, привязка, задания на сегодня, лента «От тренера», уведомления.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

import { Btn, Card, Screen, SectionLabel, Stepper, T } from '../components/ui';
import { useCloud } from '../cloud';
import { fmtMin, stepRemind } from '../logic/cloud';
import { useStore } from '../store';
import { R, SP } from '../theme';

const ago = (ts: number) => {
  if (!ts) return 'ещё не было';
  const d = new Date(ts * 1000);
  const today = new Date().toDateString() === d.toDateString();
  const hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  return today ? `сегодня в ${hm}` : `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')} в ${hm}`;
};

export function CloudScreen() {
  const cl = useCloud();
  const { colors: c } = useStore();
  const focused = useIsFocused();
  const [note, setNote] = useState<string | null>(null);

  // открыли ленту — новые сообщения просмотрены
  useEffect(() => {
    if (focused && cl.on && cl.newCount) cl.markSeen();
  }, [focused, cl.on, cl.newCount, cl.markSeen]);

  if (!cl.on) {
    return (
      <Screen0 title="Тебе слово" subtitle="Кабинет, тренер, уведомления">
        <Card gold style={{ gap: 12 }}>
          <T size={16} style={{ lineHeight: 23 }}>
            Подключите СЛОВО60 к «Тебе слово» — и ваши тренировки и рекорды будут видны вам в кабинете lk.tebeslovo.ru и вашему
            тренеру. Сообщения тренера, проверки заданий и напоминания придут на телефон.
          </T>
          <T size={14} color={c.textDim} style={{ lineHeight: 20 }}>
            Без интернета приложение работает как прежде: всё отправится, когда появится связь.
          </T>
          <Btn label="Подключить" kind="fill" onPress={cl.connect} />
        </Card>
      </Screen0>
    );
  }

  const linked = !!cl.student;
  const remindLabel = cl.remindMin == null ? 'выкл' : fmtMin(cl.remindMin);

  return (
    <Screen0 title="Тебе слово" subtitle={linked ? cl.student! : 'Кабинет, тренер, уведомления'}>
      {/* состояние связи */}
      <Card gold style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <T w="m" size={13} color={c.textDim} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Код приложения</T>
            <T w="b" size={28} color={c.gold} selectable style={{ letterSpacing: 2, lineHeight: 34 }}>{cl.code}</T>
          </View>
          {cl.syncing ? <ActivityIndicator color={c.gold} /> : null}
        </View>
        <T size={15} style={{ lineHeight: 21 }}>
          {linked
            ? `Привязано к кабинету «${cl.student}»${cl.coach ? `, тренер — ${cl.coach}` : ''}.`
            : 'Ещё не привязано к кабинету. Привяжите сами или назовите код тренеру — он впишет его в вашу карточку.'}
        </T>
        <T size={13} color={c.textDim}>
          {`Связь: ${ago(cl.lastSync)}${cl.pending ? ` · ждут отправки: ${cl.pending}` : ''}`}
        </T>
        {cl.error ? <T size={14} color={c.warn} style={{ lineHeight: 19 }}>{cl.error}</T> : null}
        {!linked ? <Btn label="Привязать к моему кабинету" kind="fill" onPress={() => void cl.openLink()} /> : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn label="Обновить" size={15} style={{ flex: 1 }} onPress={() => void cl.sync()} disabled={cl.syncing} />
          <Btn label="Кабинет" size={15} style={{ flex: 1 }} onPress={() => cl.openCabinet('/me')} />
        </View>
      </Card>

      {/* задания на сегодня */}
      {linked && cl.tasks.length ? (
        <>
          <SectionLabel>Задания на сегодня</SectionLabel>
          {cl.tasks.map((t) => (
            <Card key={t.id} style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  {t.type ? <T size={12} color={c.textDim} style={{ letterSpacing: 0.8, textTransform: 'uppercase' }}>{t.type}</T> : null}
                  <T w="b" size={16} style={{ lineHeight: 21 }}>{t.title}</T>
                </View>
                {t.done ? <T w="b" size={14} color={c.gold}>✓ готово</T> : null}
              </View>
              {t.text ? <T size={14} color={c.textDim} numberOfLines={6} style={{ lineHeight: 20 }}>{t.text}</T> : null}
              {!t.done && t.self && !t.web ? (
                <Btn label="Выполнено" size={15} onPress={() => void cl.markDone(t.id)} />
              ) : !t.done ? (
                <Btn label="Ответить в кабинете" size={15} onPress={() => cl.openCabinet(`/me/task/${t.id}`)} />
              ) : null}
            </Card>
          ))}
        </>
      ) : null}

      {/* от тренера */}
      {linked ? (
        <>
          <SectionLabel>От тренера</SectionLabel>
          {cl.items.length === 0 ? (
            <Card><T size={15} color={c.textDim}>Пока ничего. Здесь появятся сообщения тренера и проверки заданий.</T></Card>
          ) : (
            <View style={{ backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: R.md + 2, overflow: 'hidden' }}>
              {cl.items.slice(0, 20).map((it, i) => (
                <Pressable key={it.id} onPress={() => cl.openCabinet(it.url)} style={({ pressed }) => ({ padding: 14, gap: 4, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, opacity: pressed ? 0.7 : 1 })}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <T w="b" size={15} style={{ flex: 1 }} color={it.kind === 'review' ? c.gold : c.text}>{it.title}</T>
                    <T size={12} color={c.textDim}>{ago(it.at)}</T>
                  </View>
                  {it.text ? <T size={14} color={c.textDim} numberOfLines={4} style={{ lineHeight: 19 }}>{it.text}</T> : null}
                </Pressable>
              ))}
            </View>
          )}
        </>
      ) : null}

      {/* уведомления */}
      <SectionLabel>Уведомления</SectionLabel>
      <Card style={{ gap: 12 }}>
        {cl.pushSupport === 'unsupported' ? (
          <T size={15} color={c.textDim} style={{ lineHeight: 21 }}>
            Уведомления работают в версии для экрана «Домой» (reutovaspeaker.github.io/slovo60ios). Сообщения тренера видны здесь, в ленте.
          </T>
        ) : (
          <>
            <T size={15} style={{ lineHeight: 21 }}>
              {cl.pushOn
                ? 'Включены: сообщения тренера, проверки заданий и напоминание потренироваться.'
                : 'Сообщения тренера, проверки заданий и напоминание потренироваться — прямо на телефон.'}
            </T>
            {cl.pushOn ? (
              <Btn label="Выключить уведомления" size={15} onPress={() => void cl.disablePush()} />
            ) : (
              <Btn label="Включить уведомления" kind="fill" onPress={async () => setNote(await cl.enablePush())} />
            )}
            {note && !cl.pushOn ? <T size={14} color={c.warn} style={{ lineHeight: 19 }}>{note}</T> : null}
          </>
        )}
        {cl.pushSupport !== 'unsupported' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <T size={16}>Напоминание</T>
              <T size={13} color={c.textDim} style={{ lineHeight: 17 }}>Не придёт, если сегодня уже тренировались</T>
            </View>
            <Stepper
              value={remindLabel}
              onMinus={() => void cl.setRemind(cl.remindMin == null ? 21 * 60 : cl.remindMin <= 6 * 60 ? null : stepRemind(cl.remindMin, -1))}
              onPlus={() => void cl.setRemind(cl.remindMin == null ? 7 * 60 : cl.remindMin >= 23 * 60 ? null : stepRemind(cl.remindMin, 1))}
            />
          </View>
        ) : null}
      </Card>

      <Btn
        label="Отключить от «Тебе слово»"
        kind="plain"
        size={14}
        color={c.textDim}
        onPress={cl.disconnect}
        style={{ marginTop: 6 }}
      />
      <T size={12} color={c.textDim} style={{ textAlign: 'center', marginHorizontal: 12, lineHeight: 17 }}>
        Тренировки остаются и в телефоне. Подключиться снова можно в любой момент — с тем же кодом.
      </T>
    </Screen0>
  );
}


function Screen0({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <Screen title={title} subtitle={subtitle}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: SP, paddingBottom: 32, gap: 10 }}>{children}</ScrollView>
    </Screen>
  );
}
