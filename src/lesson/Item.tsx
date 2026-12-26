import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { ART } from '../../content/art/art';
import { useLanguage } from '../lib/language';
import { C, nativeDriver, useReducedMotion } from '../lib/theme';
import { T } from '../lib/ui';

type Props = {
  kind: string; index: number; size: number; onPress: () => void;
  /** The number this thing got when the child counted it. */
  counted?: number;
  /** Each new value above 0 makes it hop, to show a stuck child what to touch. */
  hint?: number;
  /** It has just been moved here, so it hops once and keeps the keyboard focus. */
  arrived?: boolean;
  hidden?: boolean;
};

export function Item({ kind, index, size, onPress, counted, hint = 0, arrived, hidden }: Props) {
  const { t, num } = useLanguage();
  const reduced = useReducedMotion();
  const up = useRef(new Animated.Value(0)).current;
  const button = useRef<ComponentRef<typeof View>>(null);
  const xml = useMemo(() => `<svg viewBox="0 0 100 100">${ART[kind].svg}</svg>`, [kind]);

  const hop = (times: number, ms: number) => {
    if (reduced) return;
    const step = (toValue: number, part: number) => Animated.timing(up, { toValue, duration: ms * part, useNativeDriver: nativeDriver });
    up.setValue(0);
    Animated.loop(Animated.sequence([step(1, 0.4), step(0, 0.6)]), { iterations: times }).start();
  };
  useEffect(() => { if (hint) hop(2, 1000); }, [hint]);
  useEffect(() => {
    if (!arrived) return;
    hop(1, 450);
    if (Platform.OS === 'web') (button.current as unknown as HTMLElement | null)?.focus({ preventScroll: true });
  }, []);

  return (
    <Pressable ref={button} accessibilityRole="button" accessibilityLabel={`${t(ART[kind])} ${num(counted ?? index + 1)}`}
      onPress={() => { hop(1, 450); onPress(); }} style={{ width: size, height: size, opacity: hidden ? 0 : 1 }}>
      <Animated.View style={{ transform: [
        { translateY: up.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.14] }) },
        { scale: up.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
      ] }}>
        <SvgXml xml={xml} width={size} height={size} />
      </Animated.View>
      {counted !== undefined && <View style={styles.badge}><T bold size={28} line={1.5} color={C.red} allowFontScaling={false}>{num(counted)}</T></View>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: { position: 'absolute', right: -6, top: -6, width: 44, height: 44, borderRadius: 22, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(27,33,69,0.35)' },
});
