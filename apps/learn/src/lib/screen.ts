import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SHORT = 480;
const NARROW = 600;

export const clamp = (least: number, value: number, most: number) => Math.max(least, Math.min(value, most));

/** The size of the screen without the notch and system bars. `short` is a phone held sideways. */
export function useScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const w = width - insets.left - insets.right;
  const h = height - insets.top - insets.bottom;
  return { w, h, insets, full: height, short: h <= SHORT, narrow: w <= NARROW && h > SHORT };
}
