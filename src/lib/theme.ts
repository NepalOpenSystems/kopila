import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** One daylight palette: the scene is always a sunny morning. */
export const C = { ink: '#1b2145', red: '#cf1436', redDark: '#8f0b24', gold: '#ffb800', goldDark: '#b87a00', hill: '#25713f', white: '#ffffff', sun: '#ffd257' };
export const FONT = { 500: 'Baloo2_500Medium', 800: 'Baloo2_800ExtraBold' } as const;

export const clamp = (lo: number, v: number, hi: number) => Math.max(lo, Math.min(v, hi));

/** Screen size without the notch and system bars. `short` is a phone held sideways. */
export function useScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const w = width - insets.left - insets.right, h = height - insets.top - insets.bottom;
  return { w, h, insets, full: height, short: h <= 480, narrow: w <= 600 && h > 480 };
}

/** The web has no native animation driver. */
export const nativeDriver = Platform.OS !== 'web';

export function useReducedMotion() {
  const [reduced, set] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(set, () => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', set);
    return () => sub?.remove();
  }, []);
  return reduced;
}
