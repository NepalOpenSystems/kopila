import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** The web has no native animation driver. */
export const nativeDriver = Platform.OS !== 'web';

export function useReducedMotion(): boolean {
  const [isReduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced, () => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => listener?.remove();
  }, []);
  return isReduced;
}
