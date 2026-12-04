import React from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useColors } from '../store';
import { Btn, Caps, Screen, T, useLayout } from './ui';

const PORTRAIT = {
  igor: require('../../assets/img/igor_intro.png'),
  olya: require('../../assets/img/olya_intro.png'),
};

/**
 * Экран правил или итога (kit_intro_screen): портрет на чёрном снизу слева,
 * над ним облачко-реплика с хвостиком, кнопка OK справа внизу.
 * Свайп влево — то же, что OK; свайп вправо — назад.
 */
export function BubbleScreen({
  who = 'igor', children, text, onOk, okLabel = 'OK', okKind = 'fill', onBack, extra, label,
}: {
  who?: 'igor' | 'olya';
  children?: React.ReactNode;
  text?: string;
  onOk: () => void;
  okLabel?: string;
  okKind?: 'fill' | 'frame';
  onBack?: () => void;
  extra?: React.ReactNode;
  /** метка в верхней строке (название тренажёра) */
  label?: string;
}) {
  const c = useColors();
  const { w, compact } = useLayout();
  // портрет растёт вместе с экраном: на больших iPhone он крупнее, облачко не «висит» в пустоте
  const pw = Math.round(Math.min(w * (compact ? 0.5 : 0.6), 300));
  const ph = Math.round((pw * 244) / 330);
  const head = text !== undefined ? splitHead(text) : null;
  return (
    <Screen black onSwipeLeft={onOk} onSwipeRight={onBack} label={label ?? head?.head ?? undefined}>
      <View style={{ flex: 1, paddingHorizontal: 16 }}>
        <View style={[s.bubble, { backgroundColor: c.bubble, borderColor: c.goldLine }]}>
          <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: 'center' }}>
            {head ? (
              <>
                <Caps color={c.gold} style={{ marginBottom: 14 }}>Правила</Caps>
                <IntroText text={head.body} />
              </>
            ) : (
              children
            )}
          </ScrollView>
        </View>
        <Svg width={34} height={22} style={{ marginLeft: Math.round(pw * 0.42), marginTop: -1 }}>
          <Path d="M0 0 L34 0 L4 22 Z" fill={c.bubble} />
          <Path d="M0 0.5 L4 22 L34 0.5" stroke={c.goldLine} strokeWidth={1} fill="none" />
          <Path d="M1 0 L33 0" stroke={c.bubble} strokeWidth={2} />
        </Svg>
        <View style={[s.bottom, { height: ph }]}>
          <Image source={PORTRAIT[who]} style={{ width: pw, height: ph, marginLeft: -16 }} resizeMode="contain" />
          <View style={{ flex: 1, alignItems: 'stretch', justifyContent: 'flex-end', gap: 10, paddingBottom: 16, paddingLeft: 4 }}>
            {extra}
            <Btn label={okLabel} onPress={onOk} kind={okKind} size={18} iconRight={okKind === 'fill' && !extra ? 'arrow' : undefined} />
          </View>
        </View>
      </View>
    </Screen>
  );
}

function splitHead(text: string) {
  const nl = text.indexOf('\n');
  return { head: nl > 0 ? text.slice(0, nl) : '', body: nl > 0 ? text.slice(nl).replace(/^\n+/, '') : text };
}

/** Текст правил: первая строка — заголовок капсом. */
export function IntroText({ text }: { text: string }) {
  const { k } = useLayout();
  const size = Math.round(18 * Math.min(k, 1.1));
  return (
    <T size={size} style={{ lineHeight: Math.round(size * 1.5) }}>
      {text}
    </T>
  );
}

const s = StyleSheet.create({
  bubble: { flex: 1, borderWidth: 1, borderRadius: 28, overflow: 'hidden' },
  bottom: { flexDirection: 'row', alignItems: 'flex-end' },
});
