// СЛОВО60, АББРЕВИАТУРЫ, КАК СВЯЗАНЫ? — тренажёры со счётом: тап по экрану = +1.
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { BubbleScreen } from '../../components/Bubble';
import { ResultScreen } from '../../components/Result';
import { TimerRing } from '../../components/TimerRing';
import { useAwake, useCountdown, useSession } from '../../components/hooks';
import { Band, PlusButton, Screen, T } from '../../components/ui';
import { Deck, abbrLetters, fillTime, paced } from '../../logic/core';
import { aggregate } from '../../logic/stats';
import { RULES } from '../../logic/rules';
import { upper, wordsFor } from '../../data/bases';
import { useStore } from '../../store';

type Kind = 'slovo60' | 'abbr' | 'svyaz';

export function makeTapGame(kind: Kind) {
  return function TapGameScreen() {
    const { settings, colors: c, tick, journal } = useStore();
    const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro');
    const [score, setScore] = useState(0);
    const [content, setContent] = useState<string[]>([]);
    const session = useSession(kind);
    const scoreRef = useRef(0);
    const lastTap = useRef(0);

    const seconds =
      kind === 'slovo60' ? 60 : kind === 'abbr' ? paced(60, settings.pace) : paced(settings.svyaz_sec, settings.pace);

    const deck = useMemo(() => new Deck(wordsFor(settings.word_base)), [settings.word_base]);
    const bestRef = useRef(-1); // рекорд до начала раунда
    const prevBest = bestRef.current;

    const nextContent = useCallback(
      (prev: string[]) => {
        if (kind === 'abbr') return abbrLetters(prev);
        if (kind === 'svyaz') {
          const a = deck.next() ?? 'СЛОВО';
          let b = deck.next() ?? 'ДЕЛО';
          if (b === a) b = deck.next() ?? b;
          return [upper(a), upper(b)];
        }
        return [upper(deck.next() ?? 'СЛОВО')];
      },
      [deck],
    );

    const timer = useCountdown(() => {
      session.end(true, scoreRef.current);
      setPhase('result');
    });
    useAwake(phase === 'play');

    const start = () => {
      bestRef.current = aggregate(journal)[kind]?.best ?? -1;
      scoreRef.current = 0;
      setScore(0);
      setContent((p) => nextContent(p));
      session.begin();
      session.setScore(0);
      timer.restart(seconds);
      setPhase('play');
    };

    const onTap = () => {
      const now = Date.now();
      if (now - lastTap.current < (kind === 'slovo60' ? 100 : 300)) return;
      lastTap.current = now;
      tick();
      scoreRef.current++;
      session.setScore(scoreRef.current);
      setScore(scoreRef.current);
      if (kind !== 'slovo60') setContent((p) => nextContent(p));
    };

    if (phase === 'intro') return <BubbleScreen text={fillTime(RULES[kind], seconds)} onOk={start} />;

    if (phase === 'result') {
      const record = score > 0 && score > prevBest;
      return (
        <ResultScreen
          title="РЕЗУЛЬТАТ:"
          value={score}
          sub={record ? 'Новый рекорд!' : prevBest > 0 ? `Рекорд: ${prevBest}` : undefined}
          onAgain={start}
        />
      );
    }

    return (
      <Screen>
        <Pressable onPress={onTap} style={{ flex: 1, justifyContent: 'space-evenly', alignItems: 'center' }}>
          <TimerRing left={timer.left} total={timer.total} size={170} />
          <Band style={{ alignSelf: 'stretch', minHeight: 150 }}>
            {kind === 'abbr' ? (
              <View style={{ flexDirection: 'row', gap: 16 }}>
                {content.map((ch, i) => (
                  <View
                    key={i}
                    style={{ width: 84, height: 96, borderWidth: 3, borderColor: c.gold, borderRadius: 10, backgroundColor: c.tile, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <T w="b" size={60} style={{ lineHeight: 70 }}>
                      {ch}
                    </T>
                  </View>
                ))}
              </View>
            ) : (
              content.map((w, i) => (
                <T key={i} w="b" size={content.length > 1 ? 40 : 52} adjustsFontSizeToFit numberOfLines={1} style={{ textAlign: 'center' }}>
                  {w}
                </T>
              ))
            )}
          </Band>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 36 }}>
            <T w="b" size={64} style={{ lineHeight: 74, minWidth: 80, textAlign: 'right' }}>
              {score}
            </T>
            <PlusButton onPress={onTap} size={76} />
          </View>
          <T size={15} color={c.textDim}>
            {kind === 'slovo60' ? 'назвал слово — тапни' : kind === 'abbr' ? 'расшифровал — тапни' : 'связал — тапни'}
          </T>
        </Pressable>
      </Screen>
    );
  };
}

export const Slovo60Screen = makeTapGame('slovo60');
export const AbbrScreen = makeTapGame('abbr');
export const SvyazScreen = makeTapGame('svyaz');
