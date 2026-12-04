import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useColors } from '../store';
import { BubbleScreen } from './Bubble';
import { Btn, Caps, Chip, T, useLayout } from './ui';

/**
 * Итог раунда: Оля в облачке говорит «РЕЗУЛЬТАТ: N» или «ВРЕМЯ!».
 * В МЕНЮ — назад; ЕЩЁ РАЗ / свайп влево — новый раунд.
 * record — показать золотой чип «Новый рекорд».
 */
export function ResultScreen({
  title, value, sub, onAgain, record, label,
}: {
  title: string;
  value?: string | number;
  sub?: string;
  onAgain: () => void;
  record?: boolean;
  label?: string;
}) {
  const c = useColors();
  const { k } = useLayout();
  const nav = useNavigation();
  const back = () => nav.canGoBack() && nav.goBack();
  const big = Math.round(120 * k);
  return (
    <BubbleScreen
      who="olya"
      label={label}
      onOk={onAgain}
      okLabel="ЕЩЁ РАЗ"
      okKind="fill"
      onBack={back}
      extra={<Btn label="В МЕНЮ" onPress={back} kind="frame" size={18} />}
    >
      <View style={{ alignItems: 'center', gap: 6 }}>
        {value !== undefined ? (
          <>
            <Caps size={13} style={{ textAlign: 'center' }}>{title.replace(/:$/, '')}</Caps>
            <T w="b" size={big} color={c.gold} style={{ lineHeight: Math.round(big * 1.08), letterSpacing: -2 }}>
              {String(value)}
            </T>
          </>
        ) : (
          <T w="b" size={Math.round(44 * k)} color={c.gold} style={{ lineHeight: Math.round(52 * k), textAlign: 'center' }}>
            {title}
          </T>
        )}
        {record ? <Chip icon="star" label="Новый рекорд!" strong style={{ marginTop: 6 }} /> : null}
        {sub ? (
          <T size={20} style={{ textAlign: 'center', marginTop: 10, lineHeight: 28 }}>
            {sub}
          </T>
        ) : null}
      </View>
    </BubbleScreen>
  );
}
