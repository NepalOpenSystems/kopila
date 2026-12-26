import { useLanguage } from '../../lib/language';
import { useHint } from '../hooks';
import { Item } from '../Item';
import { useItemSize } from '../sizes';
import { NextButton, NumberStrip, Stage } from '../Stage';
import { upTo, type RoundProps } from './round';
import { useCounter } from './useCounter';

/** Touch every thing, to count them. */
export function CountRound({ round, lesson, win, next }: RoundProps<'count'>) {
  const { ui } = useLanguage();
  const size = useItemSize();
  const counter = useCounter(round.n, n => {
    if (n === round.n) win(n);
  });
  const { hintFor } = useHint(counter.next ?? null, counter.counted);
  const isWon = counter.next === undefined;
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
          <NumberStrip numbers={lesson.numbers} lit={counter.counted.length} />
          {isWon && <NextButton label={ui.next} onPress={next} />}
        </>
      }
    />
  );
}
