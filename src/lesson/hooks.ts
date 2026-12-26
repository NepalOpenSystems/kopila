import { useCallback, useEffect, useRef, useState } from 'react';

/** Like setTimeout, but everything still waiting is dropped when the round ends. */
export function useLater() {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>()).current;
  useEffect(() => () => { timers.forEach(clearTimeout); timers.clear(); }, [timers]);
  return useCallback((fn: () => void, ms: number) => { timers.add(setTimeout(fn, ms)); }, [timers]);
}

/** After six quiet seconds the next thing to touch hops, and again every six seconds. `target` is null when nothing is waiting. */
export function useHint(target: number | null, activity: unknown) {
  const [hint, setHint] = useState({ id: -1, n: 0 });
  const show = useCallback((id: number) => setHint(h => ({ id, n: h.n + 1 })), []);
  useEffect(() => {
    if (target === null) return;
    const timer = setInterval(() => show(target), 6000);
    return () => clearInterval(timer);
  }, [target, activity, show]);
  return { show, hintFor: (id: number) => (hint.id === id ? hint.n : 0) };
}
