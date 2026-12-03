import React from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useColors } from '../store';
import { Btn, Screen, T } from './ui';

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
  who = 'igor', children, text, onOk, okLabel = 'OK', onBack, extra,
}: {
  who?: 'igor' | 'olya';
  children?: React.ReactNode;
  text?: string;
  onOk: () => void;
  okLabel?: string;
  onBack?: () => void;
  extra?: React.ReactNode;
}) {
  const c = useColors();
  return (
    <Screen black onSwipeLeft={onOk} onSwipeRight={onBack}>
      <View style={{ flex: 1, padding: 14 }}>
        <View style={[s.bubble, { backgroundColor: c.bubble, borderColor: c.gold }]}>
          <ScrollView contentContainerStyle={{ padding: 18 }}>
            {text !== undefined ? <IntroText text={text} /> : children}
          </ScrollView>
        </View>
        <Svg width={44} height={26} style={{ marginLeft: 70, marginTop: -3 }}>
          <Path d="M0 0 L44 0 L8 26 Z" fill={c.bubble} />
          <Path d="M0 1.5 L8 26 L44 1.5" stroke={c.gold} strokeWidth={3} fill="none" />
        </Svg>
        <View style={s.bottom}>
          <Image source={PORTRAIT[who]} style={s.portrait} resizeMode="contain" />
          <View style={{ flex: 1, alignItems: 'flex-end', justifyContent: 'flex-end', gap: 10 }}>
            {extra}
            <Btn label={okLabel} onPress={onOk} size={34} style={{ minWidth: 130, backgroundColor: '#2A2A2A' }} />
          </View>
        </View>
      </View>
    </Screen>
  );
}

/** Текст правил: первая строка — заголовок капсом. */
export function IntroText({ text }: { text: string }) {
  const c = useColors();
  const nl = text.indexOf('\n');
  const head = nl > 0 ? text.slice(0, nl) : '';
  const body = nl > 0 ? text.slice(nl).replace(/^\n+/, '') : text;
  return (
    <>
      {head ? (
        <T w="b" size={22} color={c.gold} style={{ marginBottom: 10 }}>
          {head}
        </T>
      ) : null}
      <T size={19} style={{ lineHeight: 27 }}>
        {body}
      </T>
    </>
  );
}

const s = StyleSheet.create({
  bubble: { flex: 1, borderWidth: 3, borderRadius: 18, overflow: 'hidden' },
  bottom: { flexDirection: 'row', alignItems: 'flex-end', height: 210 },
  portrait: { width: 260, height: 210, marginLeft: -14, marginBottom: -14 },
});
