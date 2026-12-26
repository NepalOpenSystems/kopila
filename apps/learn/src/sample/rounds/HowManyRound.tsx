import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { AppText } from '../../components/ui';
import { useLanguage } from '../../lib/language';
import { COLORS } from '../../lib/theme';
import { playTone } from '../../lib/tones';
import { useHint } from '../hooks';
import { Item } from '../Item';
import { useChoiceSize, useItemSize } from '../sizes';
import { NextButton, Stage } from '../Stage';
import { upTo, type RoundProps } from './round';
import { useCounter } from './useCounter';

/** Say how many there are. A wrong answer goes back to counting them together. */
export function HowManyRound({ round, ask, win, next }: RoundProps<'howmany'>) {
  const { ui, num } = useLanguage();
  const size = useItemSize();
  const choice = useChoiceSize(round.choices.length);
  const [wrong, setWrong] = useState<number[]>([]);
  const [isWon, setWon] = useState(false);
  const counter = useCounter(round.n);
  const { showHint, hintFor } = useHint(isWon ? null : (counter.next ?? null), counter.counted);

  const choose = (n: number) => {
    if (isWon) return;
    if (n === round.n) {
      setWon(true);
      win(n);
      return;
    }
    setWrong([...wrong, n]);
    playTone('retry');
    counter.reset();
    ask(ui.retry);
    showHint(0);
  };
  const square = { width: choice, height: choice, borderRadius: choice * 0.23 };
  return (
    <Stage
      mood={isWon ? 'happy' : 'calm'}
      field={upTo(round.n).map(i => (
        <Item
          key={i}
          kind={round.item}
          index={i}
          size={size}
          onPress={() => counter.tap(i)}
          counted={counter.numberOf(i)}
          hint={hintFor(i)}
        />
      ))}
      panel={
        <>
          {round.choices
            .filter(n => !isWon || n === round.n)
            .map(n => (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={num(n)}
                disabled={wrong.includes(n)}
                onPress={() => choose(n)}
                style={({ pressed }) => [
                  styles.choice,
                  square,
                  wrong.includes(n) && styles.wrong,
                  isWon && styles.right,
                  pressed && styles.pressed,
                ]}
              >
                <AppText bold size={choice * 0.62} line={1.35} allowFontScaling={false}>
                  {num(n)}
                </AppText>
              </Pressable>
            ))}
          {isWon && <NextButton label={ui.next} onPress={next} />}
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  choice: {
    backgroundColor: COLORS.white,
    boxShadow: `0 7px 0 ${COLORS.cardEdge}`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrong: { opacity: 0.45, boxShadow: 'none' },
  right: { backgroundColor: COLORS.gold, boxShadow: `0 7px 0 ${COLORS.goldDark}` },
  pressed: { transform: [{ translateY: 5 }] },
});
