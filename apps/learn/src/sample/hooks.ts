import { useCallback, useEffect, useRef, useState } from 'react';

const HINT_EVERY = 6000;

/** Like setTimeout, but everything still waiting is dropped when the round ends. */
export function useLater() {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>()).current;
  useEffect(
    () => () => {
      timers.forEach(clearTimeout);
      timers.clear();
    },
    [timers],
  );
  return useCallback((action: () => void, ms: number) => void timers.add(setTimeout(action, ms)), [timers]);
}

/**
 * After six quiet seconds the next thing to touch hops, and again every six seconds.
 * `target` is null when nothing is waiting to be touched.
 */
export function useHint(target: number | null, activity: unknown) {
  const [hint, setHint] = useState({ id: -1, times: 0 });
  const showHint = useCallback((id: number) => setHint(({ times }) => ({ id, times: times + 1 })), []);
  useEffect(() => {
    if (target === null) return;
    const timer = setInterval(() => showHint(target), HINT_EVERY);
    return () => clearInterval(timer);
  }, [target, activity, showHint]);
  return { showHint, hintFor: (id: number) => (hint.id === id ? hint.times : 0) };
}
