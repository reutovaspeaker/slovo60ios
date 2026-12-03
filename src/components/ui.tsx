import React, { useMemo, useRef } from 'react';
import {
  Dimensions, Platform, Pressable, PanResponder, StyleProp, StyleSheet, Text, TextProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useColors } from '../store';
import { FONT, R, SP } from '../theme';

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

// ---------- иконки (линейные, 24×24) ----------

export type IconName =
  | 'back' | 'chevron' | 'mic' | 'wind' | 'trophy' | 'sliders' | 'play' | 'flame' | 'clock' | 'smile' | 'book' | 'bell';

export function Icon({ name, size = 22, color, stroke = 2 }: { name: IconName; size?: number; color?: string; stroke?: number }) {
  const c = useColors();
  const col = color ?? c.text;
  const p = { stroke: col, strokeWidth: stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'back' && <Path d="M15 18l-6-6 6-6" {...p} />}
      {name === 'chevron' && <Path d="M9 18l6-6-6-6" {...p} />}
      {name === 'mic' && (
        <>
          <Rect x={9} y={3} width={6} height={11} rx={3} {...p} />
          <Path d="M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7" {...p} />
        </>
      )}
      {name === 'wind' && <Path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h6" {...p} />}
      {name === 'trophy' && (
        <Path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3.5 4M16 6h3a3 3 0 0 1-3.5 4M12 13v4M8 20h8M10 17h4v3h-4z" {...p} />
      )}
      {name === 'sliders' && (
        <>
          <Path d="M4 7h9M19 7h1M4 17h3M13 17h7" {...p} />
          <Circle cx={16} cy={7} r={2.5} {...p} />
          <Circle cx={10} cy={17} r={2.5} {...p} />
        </>
      )}
      {name === 'play' && <Path d="M8 5.5v13l10.5-6.5z" fill={col} stroke={col} strokeWidth={1.5} strokeLinejoin="round" />}
      {name === 'flame' && (
        <Path d="M12 21a6 6 0 0 0 6-6c0-4-3-6.5-4.5-10-1.5 2-2.5 4-2.5 6-1-.8-1.8-2-2-3.5C7.3 9.3 6 12 6 15a6 6 0 0 0 6 6z" {...p} />
      )}
      {name === 'clock' && (
        <>
          <Circle cx={12} cy={12} r={9} {...p} />
          <Path d="M12 7v5l3 2" {...p} />
        </>
      )}
      {name === 'smile' && (
        <>
          <Circle cx={12} cy={12} r={9} {...p} />
          <Path d="M8 14.5a5 5 0 0 0 8 0M9 9.5h.01M15 9.5h.01" {...p} />
        </>
      )}
      {name === 'bell' && <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16zM10 20.5a2 2 0 0 0 4 0" {...p} />}
      {name === 'book' && <Path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2V5zM4 20a2 2 0 0 0 2 2h13v-4M8 7h7M8 11h5" {...p} />}
    </Svg>
  );
}

/** Иконка в мягком золотом квадрате. */
export function IconBadge({ name, size = 44 }: { name: IconName; size?: number }) {
  const c = useColors();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: c.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={size * 0.5} color={c.gold} />
    </View>
  );
}

/** Отступ сверху: в браузере iPhone верхний край размывается, поэтому опускаем элементы ниже. */
const TOP_GAP = Platform.OS === 'web' ? 28 : 8;

/**
 * Экран: фон темы, безопасные поля, кнопка «назад», крупный заголовок, свайпы как на устройстве.
 * Свайп вправо — назад (по умолчанию), свайп влево — onSwipeLeft. Вертикальная прокрутка внутри не мешает.
 * onSwipeRight={null} — экран без «назад» (главный).
 */
export function Screen({
  children, title, subtitle, onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, style, black, right,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  onSwipeLeft?: () => void;
  onSwipeRight?: (() => void) | null;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  style?: StyleProp<ViewStyle>;
  black?: boolean;
  /** что показать справа в верхней строке */
  right?: React.ReactNode;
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

  const showBack = onSwipeRight !== null && (!!onSwipeRight || nav.canGoBack());
  const goBack = () => {
    if (onSwipeRight) onSwipeRight();
    else if (nav.canGoBack()) nav.goBack();
  };

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: black ? '#000' : c.bg }]} edges={['top', 'bottom']}>
      <View style={[{ flex: 1, paddingTop: TOP_GAP }, style]} {...pan.panHandlers}>
        {showBack || right ? (
          <View style={s.topBar}>
            {showBack ? (
              <Pressable
                onPress={goBack}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Назад"
                style={({ pressed }) => [
                  s.backBtn,
                  { backgroundColor: black ? 'rgba(255,255,255,0.10)' : c.card, borderColor: black ? 'transparent' : c.line, opacity: pressed ? 0.6 : 1 },
                ]}
              >
                <Icon name="back" size={22} color={black ? '#FFFFFF' : c.text} stroke={2.2} />
              </Pressable>
            ) : (
              <View />
            )}
            {right}
          </View>
        ) : null}
        {title ? (
          <View style={{ paddingHorizontal: SP, paddingTop: showBack ? 4 : 12, paddingBottom: 16 }}>
            <T w="b" size={32} style={{ lineHeight: 38, letterSpacing: -0.3 }}>
              {title}
            </T>
            {subtitle ? (
              <T size={16} color={c.textDim} style={{ marginTop: 2 }}>
                {subtitle}
              </T>
            ) : null}
          </View>
        ) : null}
        {children}
      </View>
    </SafeAreaView>
  );
}

/** Кнопка-«пилюля». fill — золотая (главное действие), frame — спокойная, plain — без фона. */
export function Btn({
  label, onPress, kind = 'frame', style, size = 17, disabled, icon, color,
}: {
  label: string;
  onPress: () => void;
  kind?: 'frame' | 'fill' | 'plain';
  style?: StyleProp<ViewStyle>;
  size?: number;
  disabled?: boolean;
  icon?: IconName;
  color?: string;
}) {
  const c = useColors();
  const fill = kind === 'fill';
  const txt = color ?? (fill ? c.onGold : c.text);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.btn,
        {
          backgroundColor: fill ? c.gold : kind === 'plain' ? 'transparent' : c.card,
          borderColor: fill || kind === 'plain' ? 'transparent' : c.line,
          opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={size + 2} color={txt} /> : null}
      <T w="b" size={size} color={txt} style={{ textAlign: 'center', letterSpacing: 0.3 }}>
        {label}
      </T>
    </Pressable>
  );
}

/** Плитка тренажёра: номер в золотом бейдже сверху, название снизу. */
export function Tile({
  label, num, onPress, style,
}: {
  label: string;
  num?: number | string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.tile,
        { backgroundColor: c.card, borderColor: c.line, opacity: pressed ? 0.75 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        style,
      ]}
    >
      {num !== undefined ? (
        <View style={[s.num, { backgroundColor: c.goldSoft }]}>
          <T w="b" size={15} color={c.gold} style={{ lineHeight: 18 }}>
            {num}
          </T>
        </View>
      ) : null}
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <T w="b" size={15} style={{ lineHeight: 19, letterSpacing: 0.3 }}>
          {label}
        </T>
      </View>
    </Pressable>
  );
}

/** Строка меню: иконка, заголовок, подпись, стрелка. */
export function MenuRow({
  icon, title, sub, onPress, right, num,
}: {
  icon?: IconName;
  num?: number;
  title: string;
  sub?: string;
  onPress: () => void;
  right?: React.ReactNode;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.row,
        { backgroundColor: c.card, borderColor: c.line, opacity: pressed ? 0.75 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] },
      ]}
    >
      {icon ? <IconBadge name={icon} /> : null}
      {num !== undefined ? (
        <View style={[s.num, { width: 36, height: 36, borderRadius: 12, backgroundColor: c.goldSoft }]}>
          <T w="b" size={15} color={c.gold} style={{ lineHeight: 18 }}>
            {num}
          </T>
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <T w="b" size={17} style={{ lineHeight: 22 }}>
          {title}
        </T>
        {sub ? (
          <T size={14} color={c.textDim} style={{ lineHeight: 18, marginTop: 1 }} numberOfLines={2}>
            {sub}
          </T>
        ) : null}
      </View>
      {right}
      <Icon name="chevron" size={20} color={c.textDim} />
    </Pressable>
  );
}

/** Подпись над группой. */
export function SectionLabel({ children }: { children: string }) {
  const c = useColors();
  return (
    <T w="m" size={13} color={c.textDim} style={{ letterSpacing: 1, textTransform: 'uppercase', marginTop: 8, marginBottom: 2, marginLeft: 4 }}>
      {children}
    </T>
  );
}

/** Карточка (вопрос, тезис, задание). gold — тонкая золотая рамка. */
export function Card({
  children, style, gold = false,
}: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gold?: boolean }) {
  const c = useColors();
  return <View style={[s.card, { backgroundColor: c.card, borderColor: gold ? c.goldLine : c.line }, style]}>{children}</View>;
}

/** Полоса со словом посередине экрана тренажёра. */
export function Band({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View style={[s.band, { backgroundColor: c.band, borderColor: c.goldLine }, style]}>
      <View style={[s.bandAccent, { backgroundColor: c.gold }]} />
      {children}
    </View>
  );
}

/** Подсказка мелким текстом в «таблетке». */
export function Hint({ children, style }: { children: string; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View style={[{ alignSelf: 'center', backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 }, style]}>
      <T size={14} color={c.textDim} style={{ textAlign: 'center', lineHeight: 18 }}>
        {children}
      </T>
    </View>
  );
}

/**
 * Размер шрифта, чтобы слово влезло в полосу по ширине (в браузере adjustsFontSizeToFit не работает).
 * lines — сколько строк можно занять.
 */
export function fitSize(text: string, base: number, lines = 1): number {
  const avail = Math.min(Dimensions.get('window').width, 600) - 2 * SP - 40;
  const longest = Math.max(1, ...text.split(/\s+/).map((w) => w.length));
  const perLine = Math.max(longest, Math.ceil(text.length / lines));
  return Math.max(20, Math.min(base, Math.floor(avail / (perLine * 0.64))));
}

/** Золотой круглый «+». */
export function PlusButton({ onPress, size = 64 }: { onPress: () => void; size?: number }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={16}
      accessibilityRole="button"
      accessibilityLabel="Плюс один"
      style={({ pressed }) => ({
        width: size, height: size, borderRadius: size / 2, backgroundColor: c.gold2,
        alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.92 : 1 }],
        shadowColor: c.gold2, shadowOpacity: c.dark ? 0.45 : 0.3, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 8,
      })}
    >
      {/* крестик из двух полосок — ровно по центру на любом шрифте */}
      <View style={{ position: 'absolute', width: size * 0.4, height: size * 0.09, borderRadius: 3, backgroundColor: c.onGold }} />
      <View style={{ position: 'absolute', width: size * 0.09, height: size * 0.4, borderRadius: 3, backgroundColor: c.onGold }} />
    </Pressable>
  );
}

/** Степпер «− значение +». */
export function Stepper({ value, onMinus, onPlus, width = 104 }: { value: string; onMinus: () => void; onPlus: () => void; width?: number }) {
  const c = useColors();
  const b = (label: string, f: () => void) => (
    <Pressable
      onPress={f}
      hitSlop={6}
      accessibilityRole="button"
      style={({ pressed }) => [s.stepBtn, { backgroundColor: c.card2, opacity: pressed ? 0.6 : 1 }]}
    >
      <T w="b" size={20} style={{ lineHeight: 22 }}>
        {label}
      </T>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {b('−', onMinus)}
      <T w="b" size={15} color={c.gold} numberOfLines={1} adjustsFontSizeToFit style={{ width, textAlign: 'center' }}>
        {value}
      </T>
      {b('+', onPlus)}
    </View>
  );
}

const s = StyleSheet.create({
  topBar: { height: 52, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  btn: { borderWidth: 1, borderRadius: R.md, paddingVertical: 15, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  tile: { borderWidth: 1, borderRadius: R.md + 2, padding: 14 },
  num: { minWidth: 32, height: 32, paddingHorizontal: 8, borderRadius: 10, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderRadius: R.md + 2, paddingVertical: 14, paddingHorizontal: 14 },
  card: { borderWidth: 1, borderRadius: R.md + 2, padding: 18 },
  band: { marginHorizontal: SP, borderWidth: 1, borderRadius: R.lg, paddingVertical: 28, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  bandAccent: { position: 'absolute', top: 0, left: '35%', right: '35%', height: 3, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
  stepBtn: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});

export const styles = s;
export const fill: TextStyle = { textAlign: 'center' };
