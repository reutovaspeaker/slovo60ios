import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Text as SvgText } from 'react-native-svg';

import { useColors } from '../store';
import { FONT } from '../theme';
import { Glow } from './ui';

/**
 * Кольцо таймера: свечение, дорожка с делениями, золотая дуга оставшегося времени и число в центре.
 * Число рисуется внутри SVG по базовой линии (центр по высоте цифр, cap height 0.70 em у ProbaPro),
 * поэтому стоит ровно посередине на любом устройстве — не зависит от межстрочных метрик шрифта.
 */
export function TimerRing({
  left, total, size = 150, label, color, fontSize, stroke, caption, glow = true,
}: {
  left: number;
  total: number;
  size?: number;
  label?: string;
  color?: string;
  fontSize?: number;
  stroke?: number;
  /** мелкая подпись под числом («секунд», «осталось») */
  caption?: string;
  glow?: boolean;
}) {
  const c = useColors();
  const sw = stroke ?? Math.max(4, Math.round(size * 0.045));
  const cx = size / 2;
  const r = cx - sw / 2 - size * 0.04;
  const len = 2 * Math.PI * r;
  const warn = left <= 10 && total > 10 && left > 0;
  const frac = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
  const text = label ?? String(Math.max(0, Math.ceil(left)));
  const fs = fontSize ?? (text.length <= 2 ? size * 0.4 : text.length <= 3 ? size * 0.32 : size * 0.24);
  const arc = warn ? c.warn : c.gold;

  // деления: 60 штрихов по внутреннему краю
  const ticks = size >= 120 ? 60 : 0;
  const tIn = r - sw / 2 - size * 0.035;
  const tOut = tIn - size * 0.022;
  const capH = 0.7 * fs; // высота цифр ProbaPro
  const capFs = Math.round(Math.min(14, Math.max(10, size * 0.055)));
  const capY = caption ? cx + capH / 2 - fs * 0.1 : cx + capH / 2;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {glow ? <Glow size={size * 1.45} color={warn ? c.warn : undefined} /> : null}
      <Svg width={size} height={size}>
        <Circle cx={cx} cy={cx} r={r} stroke={c.track} strokeWidth={sw} fill="none" />
        {ticks ? (
          <G>
            {Array.from({ length: ticks }, (_, i) => {
              const a = (i / ticks) * 2 * Math.PI - Math.PI / 2;
              const big = i % 5 === 0;
              const o = big ? tOut - size * 0.012 : tOut;
              return (
                <Line
                  key={i}
                  x1={cx + Math.cos(a) * tIn}
                  y1={cx + Math.sin(a) * tIn}
                  x2={cx + Math.cos(a) * o}
                  y2={cx + Math.sin(a) * o}
                  stroke={c.track}
                  strokeWidth={big ? 2 : 1}
                  strokeLinecap="round"
                />
              );
            })}
          </G>
        ) : null}
        {frac > 0 ? (
          <Circle
            cx={cx}
            cy={cx}
            r={r}
            stroke={arc}
            strokeWidth={sw}
            fill="none"
            strokeDasharray={`${len} ${len}`}
            strokeDashoffset={len * (1 - frac)}
            strokeLinecap="round"
            rotation={-90}
            origin={`${cx}, ${cx}`}
          />
        ) : null}
        <SvgText
          x={cx}
          y={capY}
          textAnchor="middle"
          fontFamily={FONT.bold}
          fontSize={fs}
          fill={color ?? (warn ? c.warn : c.text)}
        >
          {text}
        </SvgText>
        {caption ? (
          <SvgText
            x={cx}
            y={capY + capFs + size * 0.06}
            textAnchor="middle"
            fontFamily={FONT.medium}
            fontSize={capFs}
            letterSpacing={1.5}
            fill={c.textDim}
          >
            {caption.toUpperCase()}
          </SvgText>
        ) : null}
      </Svg>
    </View>
  );
}
