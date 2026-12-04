import React, { useMemo, useRef } from 'react';
import {
  Dimensions, Platform, Pressable, PanResponder, StyleProp, StyleSheet, Text, TextProps, TextStyle, View, ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useColors } from '../store';
import { FONT, R, SP } from '../theme';

/** Самая широкая колонка контента: на планшете и в браузере компьютера экран не растягивается. */
export const MAX_W = 560;

/**
 * Размеры экрана для вёрстки «по росту»: элементы растут вместе с телефоном,
 * чтобы на больших iPhone не оставалось пустоты.
 * k — масштаб относительно iPhone 14/15 (393×852), compact — низкий экран (SE, мини).
 */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const w = Math.min(width, MAX_W);
  const k = Math.max(0.82, Math.min(1.25, Math.min(w / 393, height / 852)));
  return { w, h: height, k, compact: height < 720 };
}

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

/** Маленькая надпись капсом с разрядкой — подписи, метки, заголовки групп. */
export function Caps({ children, color, size = 12, style }: { children: React.ReactNode; color?: string; size?: number; style?: StyleProp<TextStyle> }) {
  const c = useColors();
  return (
    <T w="b" size={size} color={color ?? c.textDim} style={[{ letterSpacing: size * 0.14, textTransform: 'uppercase', lineHeight: Math.round(size * 1.4) }, style]}>
      {children}
    </T>
  );
}

// ---------- иконки (линейные, 24×24) ----------

export type IconName =
  | 'back' | 'chevron' | 'mic' | 'wind' | 'trophy' | 'sliders' | 'play' | 'flame' | 'clock' | 'smile' | 'book' | 'bell'
  | 'arrow' | 'refresh' | 'home' | 'check' | 'pause' | 'grid' | 'star';

export function Icon({ name, size = 22, color, stroke = 2 }: { name: IconName; size?: number; color?: string; stroke?: number }) {
  const c = useColors();
  const col = color ?? c.text;
  const p = { stroke: col, strokeWidth: stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'back' && <Path d="M15 18l-6-6 6-6" {...p} />}
      {name === 'chevron' && <Path d="M9 18l6-6-6-6" {...p} />}
      {name === 'arrow' && <Path d="M5 12h14M13 6l6 6-6 6" {...p} />}
      {name === 'refresh' && <Path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" {...p} />}
      {name === 'home' && <Path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1v-9z" {...p} />}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7.5" {...p} />}
      {name === 'pause' && <Path d="M9 5v14M15 5v14" {...p} />}
      {name === 'grid' && (
        <>
          <Rect x={4} y={4} width={6.5} height={6.5} rx={1.8} {...p} />
          <Rect x={13.5} y={4} width={6.5} height={6.5} rx={1.8} {...p} />
          <Rect x={4} y={13.5} width={6.5} height={6.5} rx={1.8} {...p} />
          <Rect x={13.5} y={13.5} width={6.5} height={6.5} rx={1.8} {...p} />
        </>
      )}
      {name === 'star' && <Path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" {...p} />}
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
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: c.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={size * 0.5} color={c.gold} />
    </View>
  );
}

/** Мягкое золотое свечение (радиальный градиент) — подложка под таймер, кнопку, логотип. */
export function Glow({ size, color, style }: { size: number; color?: string; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const id = useRef('g' + Math.random().toString(36).slice(2, 8)).current;
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color ?? c.gold2} stopOpacity={c.dark ? 0.22 : 0.16} />
            <Stop offset="0.55" stopColor={color ?? c.gold2} stopOpacity={c.dark ? 0.07 : 0.05} />
            <Stop offset="1" stopColor={color ?? c.gold2} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={size} height={size} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Отступ сверху: в браузере iPhone верхний край размывается, поэтому опускаем элементы чуть ниже. */
const TOP_GAP = Platform.OS === 'web' ? 14 : 0;

/** Круглая кнопка верхней строки (назад и т.п.). */
export function RoundBtn({
  icon, onPress, label, dark: onBlack,
}: { icon: IconName; onPress: () => void; label: string; dark?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        s.roundBtn,
        { backgroundColor: onBlack ? 'rgba(255,255,255,0.10)' : c.card, opacity: pressed ? 0.6 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] },
      ]}
    >
      <Icon name={icon} size={22} color={onBlack ? '#FFFFFF' : c.text} stroke={2.2} />
    </Pressable>
  );
}

/**
 * Экран: фон темы, безопасные поля, верхняя строка (назад · метка · справа), крупный заголовок, свайпы как на устройстве.
 * Свайп вправо — назад (по умолчанию), свайп влево — onSwipeLeft. Вертикальная прокрутка внутри не мешает.
 * onSwipeRight={null} — экран без «назад» (главный).
 * label — короткая золотая надпись капсом по центру верхней строки (название тренажёра на игровом экране).
 */
export function Screen({
  children, title, subtitle, label, onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, style, black, right,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  label?: string;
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
    <SafeAreaView style={{ flex: 1, backgroundColor: black ? '#000' : c.bg }} edges={['top', 'bottom']}>
      <View style={[{ flex: 1, paddingTop: TOP_GAP, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }, style]} {...pan.panHandlers}>
        {showBack || right || label ? (
          <View style={s.topBar}>
            <View style={s.barSide}>{showBack ? <RoundBtn icon="back" label="Назад" onPress={goBack} dark={black} /> : null}</View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              {label ? (
                <Caps size={12} color={c.gold} style={{ textAlign: 'center' }}>
                  {label}
                </Caps>
              ) : null}
            </View>
            <View style={[s.barSide, { alignItems: 'flex-end' }]}>{right}</View>
          </View>
        ) : null}
        {title ? (
          <View style={{ paddingHorizontal: SP, paddingTop: showBack ? 6 : 16, paddingBottom: 18 }}>
            <T w="b" size={34} style={{ lineHeight: 40, letterSpacing: -0.5 }}>
              {title}
            </T>
            {subtitle ? (
              <T size={16} color={c.textDim} style={{ marginTop: 4, lineHeight: 21 }}>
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

/** Кнопка. fill — золотая (главное действие), frame — спокойная, plain — без фона. */
export function Btn({
  label, onPress, kind = 'frame', style, size = 17, disabled, icon, color, iconRight,
}: {
  label: string;
  onPress: () => void;
  kind?: 'frame' | 'fill' | 'plain';
  style?: StyleProp<ViewStyle>;
  size?: number;
  disabled?: boolean;
  icon?: IconName;
  iconRight?: IconName;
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
          minHeight: Math.round(size * 3.3),
          backgroundColor: fill ? c.gold : kind === 'plain' ? 'transparent' : c.card2,
          opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        fill && c.dark ? s.goldShadow : null,
        fill ? { shadowColor: c.gold } : null,
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={size + 2} color={txt} /> : null}
      <T w="b" size={size} color={txt} style={{ textAlign: 'center', letterSpacing: 0.4, lineHeight: Math.round(size * 1.2) }}>
        {label}
      </T>
      {iconRight ? <Icon name={iconRight} size={size + 2} color={txt} /> : null}
    </Pressable>
  );
}

/** Плитка тренажёра: номер золотом сверху, название снизу, стрелка в углу. */
export function Tile({
  label, num, onPress, style, best,
}: {
  label: string;
  num?: number | string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  /** рекорд — маленьким золотым чипом */
  best?: number;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.tile,
        { backgroundColor: c.card, borderColor: c.line, opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        {num !== undefined ? (
          <T w="b" size={15} color={c.gold} style={{ lineHeight: 18, letterSpacing: 1 }}>
            {String(num).padStart(2, '0')}
          </T>
        ) : (
          <View />
        )}
        {best !== undefined && best > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <Icon name="star" size={12} color={c.gold} stroke={2.4} />
            <T w="b" size={12} color={c.gold} style={{ lineHeight: 15 }}>
              {best}
            </T>
          </View>
        ) : null}
      </View>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <T w="b" size={15} style={{ lineHeight: 19, letterSpacing: 0.4 }}>
          {label}
        </T>
      </View>
    </Pressable>
  );
}

/** Строка меню: иконка, заголовок, подпись, стрелка. */
export function MenuRow({
  icon, title, sub, onPress, right, num, style,
}: {
  icon?: IconName;
  num?: number;
  title: string;
  sub?: string;
  onPress: () => void;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.row,
        { backgroundColor: c.card, borderColor: c.line, opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] },
        style,
      ]}
    >
      {icon ? <IconBadge name={icon} /> : null}
      {num !== undefined ? (
        <View style={{ width: 34, alignItems: 'flex-start' }}>
          <T w="b" size={16} color={c.gold} style={{ lineHeight: 20, letterSpacing: 0.5 }}>
            {String(num).padStart(2, '0')}
          </T>
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <T w="b" size={17} style={{ lineHeight: 22 }}>
          {title}
        </T>
        {sub ? (
          <T size={14} color={c.textDim} style={{ lineHeight: 18, marginTop: 2 }} numberOfLines={2}>
            {sub}
          </T>
        ) : null}
      </View>
      {right}
      <Icon name="chevron" size={18} color={c.textDim} />
    </Pressable>
  );
}

/** Подпись над группой. */
export function SectionLabel({ children, style }: { children: string; style?: StyleProp<TextStyle> }) {
  return <Caps style={[{ marginTop: 14, marginBottom: 2, marginLeft: 4 }, style]}>{children}</Caps>;
}

/** Карточка (вопрос, тезис, задание). gold — тонкая золотая рамка. */
export function Card({
  children, style, gold = false,
}: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gold?: boolean }) {
  const c = useColors();
  return <View style={[s.card, { backgroundColor: c.card, borderColor: gold ? c.goldLine : c.line }, style]}>{children}</View>;
}

/** Группа строк в одной карточке с разделителями (настройки, рекорды, лента). */
export function Group({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[{ backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: R.lg, overflow: 'hidden' }, style]}>
      {items.map((ch, i) => (
        <View key={i} style={{ borderTopWidth: i ? StyleSheet.hairlineWidth * 2 : 0, borderTopColor: c.line }}>
          {ch}
        </View>
      ))}
    </View>
  );
}

/** Сцена со словом посередине экрана тренажёра: тонкие золотые засечки по углам. */
export function Band({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const corner = (pos: ViewStyle) => (
    <View pointerEvents="none" style={[{ position: 'absolute', width: 22, height: 22, borderColor: c.gold }, pos]} />
  );
  return (
    <View style={[s.band, { backgroundColor: c.band, borderColor: c.line }, style]}>
      {corner({ top: 12, left: 12, borderTopWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 8 })}
      {corner({ top: 12, right: 12, borderTopWidth: 2, borderRightWidth: 2, borderTopRightRadius: 8 })}
      {corner({ bottom: 12, left: 12, borderBottomWidth: 2, borderLeftWidth: 2, borderBottomLeftRadius: 8 })}
      {corner({ bottom: 12, right: 12, borderBottomWidth: 2, borderRightWidth: 2, borderBottomRightRadius: 8 })}
      {children}
    </View>
  );
}

/** Подсказка мелким текстом внизу экрана. */
export function Hint({ children, style, icon }: { children: string; style?: StyleProp<ViewStyle>; icon?: IconName }) {
  const c = useColors();
  return (
    <View style={[{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 6 }, style]}>
      {icon ? <Icon name={icon} size={14} color={c.textDim} /> : null}
      <T size={14} color={c.textDim} style={{ textAlign: 'center', lineHeight: 18 }}>
        {children}
      </T>
    </View>
  );
}

/** Чип: маленькая «таблетка» с иконкой и текстом (серия, рекорд, счёт слов). */
export function Chip({ label, icon, style, strong }: { label: string; icon?: IconName; style?: StyleProp<ViewStyle>; strong?: boolean }) {
  const c = useColors();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: strong ? c.gold : c.goldSoft, borderRadius: 999, paddingHorizontal: 12, height: 32 }, style]}>
      {icon ? <Icon name={icon} size={15} color={strong ? c.onGold : c.gold} stroke={2.2} /> : null}
      <T w="b" size={14} color={strong ? c.onGold : c.gold} style={{ lineHeight: 18 }}>
        {label}
      </T>
    </View>
  );
}

/**
 * Размер шрифта, чтобы слово влезло в полосу по ширине (в браузере adjustsFontSizeToFit не работает).
 * lines — сколько строк можно занять.
 */
export function fitSize(text: string, base: number, lines = 1): number {
  const avail = Math.min(Dimensions.get('window').width, MAX_W) - 2 * SP - 56;
  const longest = Math.max(1, ...text.split(/\s+/).map((w) => w.length));
  const perLine = Math.max(longest, Math.ceil(text.length / lines));
  return Math.max(20, Math.min(base, Math.floor(avail / (perLine * 0.64))));
}

/** Золотой круглый «+» со свечением. */
export function PlusButton({ onPress, size = 64 }: { onPress: () => void; size?: number }) {
  const c = useColors();
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Glow size={size * 2.2} />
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
        <View style={{ position: 'absolute', width: size * 0.36, height: size * 0.08, borderRadius: 3, backgroundColor: c.onGold }} />
        <View style={{ position: 'absolute', width: size * 0.08, height: size * 0.36, borderRadius: 3, backgroundColor: c.onGold }} />
      </Pressable>
    </View>
  );
}

/** Степпер «− значение +» в общей «таблетке». */
export function Stepper({ value, onMinus, onPlus, width = 92 }: { value: string; onMinus: () => void; onPlus: () => void; width?: number }) {
  const c = useColors();
  const b = (minus: boolean, f: () => void) => (
    <Pressable
      onPress={f}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={minus ? 'Меньше' : 'Больше'}
      style={({ pressed }) => [s.stepBtn, { backgroundColor: pressed ? c.raised : 'transparent' }]}
    >
      <View style={{ width: 12, height: 2, borderRadius: 1, backgroundColor: c.text }} />
      {!minus ? <View style={{ position: 'absolute', width: 2, height: 12, borderRadius: 1, backgroundColor: c.text }} /> : null}
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.card2, borderRadius: 14, padding: 3 }}>
      {b(true, onMinus)}
      <T w="b" size={15} color={c.gold} numberOfLines={1} adjustsFontSizeToFit style={{ width, textAlign: 'center' }}>
        {value}
      </T>
      {b(false, onPlus)}
    </View>
  );
}

const s = StyleSheet.create({
  topBar: { height: 56, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center' },
  barSide: { width: 96, justifyContent: 'center' },
  roundBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  btn: { borderRadius: R.md, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10 },
  goldShadow: { shadowOpacity: 0.28, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  tile: { borderWidth: 1, borderRadius: R.lg, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderRadius: R.lg, paddingVertical: 14, paddingHorizontal: 14 },
  card: { borderWidth: 1, borderRadius: R.lg, padding: 20 },
  band: { borderWidth: 1, borderRadius: R.xl, paddingVertical: 34, paddingHorizontal: 26, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  stepBtn: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});

export const styles = s;
export const fill: TextStyle = { textAlign: 'center' };
