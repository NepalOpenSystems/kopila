import { ART } from '@kopila/content/art/art.ts';
import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { AppText } from '../components/ui';
import { useLanguage } from '../lib/language';
import { nativeDriver, useReducedMotion } from '../lib/motion';
import { COLORS } from '../lib/theme';

const HOP_TIME = 450;
const HINT_HOP_TIME = 1000;

type ItemProps = {
  /** An id in packages/content/art/art.ts. */
  kind: string;
  index: number;
  size: number;
  onPress: () => void;
  /** The number this thing got when the child counted it. */
  counted?: number;
  /** Each new value above 0 makes it hop, to show a stuck child what to touch. */
  hint?: number;
  /** It has just been moved here, so it hops once and keeps the keyboard focus. */
  hasArrived?: boolean;
  isHidden?: boolean;
};

/** One thing to touch. */
export function Item({ kind, index, size, onPress, counted, hint = 0, hasArrived, isHidden }: ItemProps) {
  const { t, num } = useLanguage();
  const isReduced = useReducedMotion();
  const up = useRef(new Animated.Value(0)).current;
  const button = useRef<ComponentRef<typeof View>>(null);
  const xml = useMemo(() => `<svg viewBox="0 0 100 100">${ART[kind].svg}</svg>`, [kind]);

  const hop = (iterations: number, ms: number) => {
    if (isReduced) return;
    const step = (toValue: number, share: number) =>
      Animated.timing(up, { toValue, duration: ms * share, useNativeDriver: nativeDriver });
    up.setValue(0);
    Animated.loop(Animated.sequence([step(1, 0.4), step(0, 0.6)]), { iterations }).start();
  };
  useEffect(() => {
    if (hint) hop(2, HINT_HOP_TIME);
  }, [hint]);
  useEffect(() => {
    if (!hasArrived) return;
    hop(1, HOP_TIME);
    if (Platform.OS === 'web') (button.current as unknown as HTMLElement | null)?.focus({ preventScroll: true });
  }, []);

  const translateY = up.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.14] });
  const scale = up.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  return (
    <Pressable
      ref={button}
      accessibilityRole="button"
      accessibilityLabel={`${t(ART[kind])} ${num(counted ?? index + 1)}`}
      onPress={() => {
        hop(1, HOP_TIME);
        onPress();
      }}
      style={{ width: size, height: size, opacity: isHidden ? 0 : 1 }}
    >
      <Animated.View style={{ transform: [{ translateY }, { scale }] }}>
        <SvgXml xml={xml} width={size} height={size} />
      </Animated.View>
      {counted !== undefined && (
        <View style={styles.badge}>
          <AppText bold size={28} line={1.5} color={COLORS.red} allowFontScaling={false}>
            {num(counted)}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    right: -6,
    top: -6,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 6px rgba(27,33,69,0.35)',
  },
});
