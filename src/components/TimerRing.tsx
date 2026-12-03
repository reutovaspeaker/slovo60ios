import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useColors } from '../store';
import { T } from './ui';

/** Кольцо таймера: дорожка и золотая дуга оставшегося времени, число в центре. */
export function TimerRing({
  left, total, size = 150, label, color, fontSize, stroke = 6,
}: {
  left: number;
  total: number;
  size?: number;
  label?: string;
  color?: string;
  fontSize?: number;
  stroke?: number;
}) {
  const c = useColors();
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const warn = left <= 10 && total > 10;
  const frac = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
    return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.track} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={warn ? c.warn : c.gold}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${len} ${len}`}
          strokeDashoffset={len * (1 - frac)}
          strokeLinecap="round"
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <T w="b" size={fontSize ?? size * 0.36} color={color ?? (warn ? c.warn : c.text)} style={{ lineHeight: (fontSize ?? size * 0.36) * 1.1 }}>
        {label ?? String(Math.max(0, Math.ceil(left)))}
      </T>
    </View>
  );
}
