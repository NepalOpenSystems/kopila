import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { nativeDriver, useReducedMotion } from '../lib/motion';
import { PETAL_COLORS } from '../lib/theme';

const FALL_TIME = 3500;
const PETALS = Array.from({ length: 28 }, (_, i) => ({
  left: `${(i * 37) % 100}%` as const,
  color: PETAL_COLORS[i % PETAL_COLORS.length],
  delay: (i % 9) * 220,
}));

/** Petals that fall once when a lesson is finished. */
export function Petals({ height }: { height: number }) {
  const isReduced = useReducedMotion();
  const falls = useRef(PETALS.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (isReduced) return;
    const run = Animated.parallel(
      falls.map((fall, i) =>
        Animated.timing(fall, {
          toValue: 1,
          duration: FALL_TIME,
          delay: PETALS[i].delay,
          easing: Easing.linear,
          useNativeDriver: nativeDriver,
        }),
      ),
    );
    run.start();
    return () => run.stop();
  }, [isReduced, falls]);
  if (isReduced) return null;
  return (
    <View aria-hidden style={styles.sky}>
      {PETALS.map(({ left, color }, i) => {
        const translateY = falls[i].interpolate({ inputRange: [0, 1], outputRange: [0, height * 1.1] });
        const rotate = falls[i].interpolate({ inputRange: [0, 1], outputRange: ['0deg', '500deg'] });
        return (
          <Animated.View
            key={i}
            style={[styles.petal, { left, backgroundColor: color, transform: [{ translateY }, { rotate }] }]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  sky: { ...StyleSheet.absoluteFill, overflow: 'hidden', pointerEvents: 'none' },
  petal: { position: 'absolute', top: -30, width: 20, height: 20, borderRadius: 10, borderTopRightRadius: 0 },
});
