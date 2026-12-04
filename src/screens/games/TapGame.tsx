// СЛОВО60, АББРЕВИАТУРЫ, КАК СВЯЗАНЫ? — тренажёры со счётом: тап по экрану = +1.
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { BubbleScreen } from '../../components/Bubble';
import { ResultScreen } from '../../components/Result';
import { TimerRing } from '../../components/TimerRing';
import { useAwake, useCountdown, useSession } from '../../components/hooks';
import { Band, Caps, Chip, Hint, PlusButton, Screen, T, fitSize, useLayout } from '../../components/ui';
import { R, SP } from '../../theme';
import { Deck, abbrLetters, fillTime, paced } from '../../logic/core';
import { aggregate } from '../../logic/stats';
import { RULES } from '../../logic/rules';
import { upper, wordsFor } from '../../data/bases';
import { useStore } from '../../store';

type Kind = 'slovo60' | 'abbr' | 'svyaz';

const TITLE: Record<Kind, string> = { slovo60: 'СЛОВО60', abbr: 'Аббревиатуры', svyaz: 'Как связаны?' };

export function makeTapGame(kind: Kind) {
  return function TapGameScreen() {
    const { settings, colors: c, tick, journal } = useStore();
    const L = useLayout();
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

    const title = TITLE[kind];
    if (phase === 'intro') return <BubbleScreen text={fillTime(RULES[kind], seconds)} onOk={start} />;

    if (phase === 'result') {
      const record = score > 0 && score > prevBest;
      return (
        <ResultScreen
          label={title}
          title="РЕЗУЛЬТАТ"
          value={score}
          record={record}
          sub={!record && prevBest > 0 ? `Рекорд: ${prevBest}` : undefined}
          onAgain={start}
        />
      );
    }

    const ring = Math.round(Math.min(L.w * 0.6, L.h * 0.27));
    const plus = Math.round(84 * L.k);
    return (
      <Screen label={title} right={prevBest > 0 ? <Chip icon="star" label={String(prevBest)} /> : undefined}>
        <Pressable onPress={onTap} style={{ flex: 1, paddingHorizontal: SP, paddingBottom: 8 }}>
          <View style={{ alignItems: 'center', paddingVertical: L.compact ? 4 : 14 }}>
            <TimerRing left={timer.left} total={timer.total} size={ring} caption="секунд" />
          </View>
          <Band style={{ flex: 1, minHeight: 150, marginVertical: L.compact ? 8 : 14 }}>
            {kind === 'abbr' ? (
              <View style={{ flexDirection: 'row', gap: 14 }}>
                {content.map((ch, i) => (
                  <View
                    key={i}
                    style={{ width: Math.round(84 * L.k), aspectRatio: 0.86, borderRadius: 20, backgroundColor: c.card2, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <T w="b" size={Math.round(60 * L.k)} style={{ lineHeight: Math.round(70 * L.k) }}>
                      {ch}
                    </T>
                  </View>
                ))}
              </View>
            ) : (
              <View style={{ alignItems: 'center', gap: content.length > 1 ? 4 : 0 }}>
                {content.map((w, i) => (
                  <React.Fragment key={i}>
                    {i > 0 ? <T w="b" size={22} color={c.gold} style={{ lineHeight: 26 }}>+</T> : null}
                    <T w="b" size={fitSize(w, content.length > 1 ? 42 : 54)} adjustsFontSizeToFit numberOfLines={1} style={{ textAlign: 'center' }}>
                      {w}
                    </T>
                  </React.Fragment>
                ))}
              </View>
            )}
          </Band>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.card, borderRadius: R.xl, borderWidth: 1, borderColor: c.line, paddingLeft: 24, paddingRight: 14, paddingVertical: 14 }}>
            <View>
              <Caps>счёт</Caps>
              <T w="b" size={Math.round(64 * L.k)} style={{ lineHeight: Math.round(72 * L.k), letterSpacing: -1 }}>
                {score}
              </T>
            </View>
            <PlusButton onPress={onTap} size={plus} />
          </View>
          <Hint style={{ marginTop: 4 }}>{kind === 'slovo60' ? 'назвал слово — тапни в любом месте' : kind === 'abbr' ? 'расшифровал — тапни' : 'связал — тапни'}</Hint>
        </Pressable>
      </Screen>
    );
  };
}

export const Slovo60Screen = makeTapGame('slovo60');
export const AbbrScreen = makeTapGame('abbr');
export const SvyazScreen = makeTapGame('svyaz');
