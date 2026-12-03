import React, { useMemo, useRef } from 'react';
import {
  Pressable, PanResponder, StyleProp, StyleSheet, Text, TextProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { useColors } from '../store';
import { FONT } from '../theme';

/** Текст шрифтом ProbaPro. weight: r — обычный, m — средний, b — жирный. */
export function T({
  w = 'r', size = 18, color, style, ...rest
}: TextProps & { w?: 'r' | 'm' | 'b'; size?: number; color?: string }) {
  const c = useColors();
  const font = w === 'b' ? FONT.bold : w === 'm' ? FONT.medium : FONT.regular;
  return (
    <Text
      {...rest}
      style={[{ fontFamily: font, fontSize: size, color: color ?? c.text, lineHeight: Math.round(size * 1.25) }, style]}
    />
  );
}

/**
 * Экран: фон темы, безопасные поля, свайпы как на устройстве.
 * Свайп вправо — назад (по умолчанию), свайп влево — onSwipeLeft. Вертикальная прокрутка внутри не мешает.
 */
export function Screen({
  children, title, onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, style, black,
}: {
  children: React.ReactNode;
  title?: string;
  onSwipeLeft?: () => void;
  onSwipeRight?: (() => void) | null;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  style?: StyleProp<ViewStyle>;
  black?: boolean;
}) {
  const c = useColors();
  const nav = useNavigation();
  const h = useRef({ onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, nav });
  h.current = { onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, nav };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) => {
          const horiz = Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6;
          const vert =
            (h.current.onSwipeUp || h.current.onSwipeDown) &&
            Math.abs(g.dy) > 24 && Math.abs(g.dy) > Math.abs(g.dx) * 1.6;
          return !!(horiz || vert);
        },
        onPanResponderRelease: (_, g) => {
          const { onSwipeLeft: l, onSwipeRight: r, onSwipeUp: u, onSwipeDown: d, nav: n } = h.current;
          if (Math.abs(g.dx) >= Math.abs(g.dy)) {
            if (g.dx < -50) l?.();
            else if (g.dx > 50) {
              if (r === null) return;
              if (r) r();
              else if (n.canGoBack()) n.goBack();
            }
          } else {
            if (g.dy < -50) u?.();
            else if (g.dy > 50) d?.();
          }
        },
      }),
    [],
  );

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: black ? '#000' : c.bg }]} edges={['top', 'bottom']}>
      <View style={[{ flex: 1 }, style]} {...pan.panHandlers}>
        {title ? (
          <T w="b" size={28} style={{ textAlign: 'center', marginTop: 8, marginBottom: 12 }}>
            {title}
          </T>
        ) : null}
        {children}
      </View>
    </SafeAreaView>
  );
}

/** Кнопка в золотой рамке, как на устройстве. kind=fill — залитая золотом (ДА!, ПУСК). */
export function Btn({
  label, onPress, kind = 'frame', style, size = 20, disabled,
}: {
  label: string;
  onPress: () => void;
  kind?: 'frame' | 'fill' | 'plain';
  style?: StyleProp<ViewStyle>;
  size?: number;
  disabled?: boolean;
}) {
  const c = useColors();
  const fill = kind === 'fill';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: fill ? c.gold : c.card,
          borderColor: kind === 'plain' ? c.card : c.gold,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      <T w="b" size={size} color={fill ? '#1E1E1E' : c.text} style={{ textAlign: 'center' }}>
        {label}
      </T>
    </Pressable>
  );
}

/** Плитка меню: номер золотом сверху слева, название снизу. */
export function Tile({
  label, num, onPress, style, big,
}: {
  label: string;
  num?: number | string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  big?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: c.card, borderColor: c.gold, opacity: pressed ? 0.7 : 1 },
        big && { justifyContent: 'center', alignItems: 'center' },
        style,
      ]}
    >
      {num !== undefined ? (
        <T w="b" size={22} color={c.gold}>
          {num}
        </T>
      ) : null}
      <View style={big ? undefined : { flex: 1, justifyContent: 'flex-end' }}>
        <T w="b" size={big ? 22 : 15} style={big ? { textAlign: 'center' } : undefined}>
          {label}
        </T>
      </View>
    </Pressable>
  );
}

/** Карточка в рамке (вопрос, тезис, задание). */
export function Card({
  children, style, gold = true,
}: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gold?: boolean }) {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: gold ? c.gold : c.card }, style]}>
      {children}
    </View>
  );
}

/** Тёмная полоса с золотыми линиями посередине экрана тренажёра (kit_band). */
export function Band({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View
      style={[
        { backgroundColor: c.band, borderColor: c.gold, borderTopWidth: 3, borderBottomWidth: 3, paddingVertical: 24, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Золотой круглый «+». */
export function PlusButton({ onPress, size = 64 }: { onPress: () => void; size?: number }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={16}
      style={({ pressed }) => ({
        width: size, height: size, borderRadius: size / 2, backgroundColor: c.gold2,
        alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.92 : 1 }],
        borderWidth: 3, borderColor: c.gold,
      })}
    >
      {/* крестик из двух полосок — ровно по центру на любом шрифте */}
      <View style={{ position: 'absolute', width: size * 0.46, height: size * 0.11, borderRadius: 3, backgroundColor: '#1E1E1E' }} />
      <View style={{ position: 'absolute', width: size * 0.11, height: size * 0.46, borderRadius: 3, backgroundColor: '#1E1E1E' }} />
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  btn: { borderWidth: 3, borderRadius: 10, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  tile: { borderWidth: 3, borderRadius: 12, padding: 12 },
  card: { borderWidth: 3, borderRadius: 14, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
});

export const fill: TextStyle = { textAlign: 'center' };
