import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useColors } from '../store';
import { BubbleScreen } from './Bubble';
import { Btn, T } from './ui';

/**
 * Итог раунда: Оля в облачке говорит «РЕЗУЛЬТАТ: N» или «ВРЕМЯ!».
 * OK — в меню; ЕЩЁ / свайп влево — новый раунд.
 */
export function ResultScreen({
  title, value, sub, onAgain,
}: {
  title: string;
  value?: string | number;
  sub?: string;
  onAgain: () => void;
}) {
  const c = useColors();
  const nav = useNavigation();
  const back = () => nav.canGoBack() && nav.goBack();
  return (
    <BubbleScreen
      who="olya"
      onOk={back}
      onBack={back}
      extra={<Btn label="ЕЩЁ" onPress={onAgain} kind="fill" size={20} style={{ minWidth: 130 }} />}
    >
      <View style={{ alignItems: 'center', paddingVertical: 12 }}>
        <T w="b" size={30}>
          {title}
        </T>
        {value !== undefined ? (
          <T w="b" size={84} color={c.gold} style={{ lineHeight: 96, marginTop: 6 }}>
            {String(value)}
          </T>
        ) : null}
        {sub ? (
          <T size={21} style={{ textAlign: 'center', marginTop: 10, lineHeight: 29 }}>
            {sub}
          </T>
        ) : null}
      </View>
    </BubbleScreen>
  );
}
