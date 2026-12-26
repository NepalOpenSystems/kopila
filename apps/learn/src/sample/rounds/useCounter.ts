import { useRef, useState } from 'react';
import { useLanguage } from '../../lib/language';
import { speak } from '../../lib/speech';
import { playTone, type Tone } from '../../lib/tones';
import { upTo } from './round';

/** Touch each thing once and it gets the next number. Touching it again never counts it twice. */
export function useCounter(total: number, onCount?: (n: number) => void) {
  const { lang, word } = useLanguage();
  const order = useRef<number[]>([]); // a ref, so that two fingers at once both count
  const [counted, setCounted] = useState<number[]>([]);
  const setOrder = (items: number[]) => {
    order.current = items;
    setCounted(items);
  };
  const tap = (item: number) => {
    const at = order.current.indexOf(item);
    if (at >= 0) {
      speak(word(at + 1), lang);
      return;
    }
    setOrder([...order.current, item]);
    const n = order.current.length;
    playTone(n as Tone);
    speak(word(n), lang);
    onCount?.(n);
  };
  return {
    counted,
    /** The first thing that is not counted yet. */
    next: upTo(total).find(item => !counted.includes(item)),
    tap,
    reset: () => setOrder([]),
    numberOf: (item: number) => (counted.includes(item) ? counted.indexOf(item) + 1 : undefined),
  };
}
