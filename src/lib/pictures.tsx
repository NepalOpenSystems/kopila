import { memo, useEffect, useId, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { SCENE, YAK } from '../../content/art/art';
import { GUIDE } from '../generated/player';
import { nativeDriver, useReducedMotion } from './theme';

/** The Himalaya behind every screen. */
export const Scene = memo(function Scene() {
  // Two scenes can be on one web page at once, and gradient names must not clash.
  const id = useId().replace(/\W/g, '');
  const xml = SCENE.replace(/(id="|url\(#)(sky|mist)/g, `$1$2${id}`);
  return <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]} aria-hidden><SvgXml xml={xml} width="100%" height="100%" /></View>;
});

/** Whoever plays the guide in content/cast/cast.json, standing still. */
export const Guide = memo(function Guide({ height }: { height: number }) {
  return <View aria-hidden style={{ pointerEvents: 'none' }}><SvgXml xml={GUIDE.xml} width={(height * GUIDE.size[0]) / GUIDE.size[1]} height={height} /></View>;
});

const yakLayer = (...parts: (keyof typeof YAK)[]) => `<svg viewBox="0 0 240 230">${parts.map(p => YAK[p]).join('')}</svg>`;
const LAYERS = {
  back: yakLayer('body'),
  smiling: yakLayer('face', 'smile'), eating: yakLayer('face', 'mouth'),
  eyes: yakLayer('eyes'), hair: yakLayer('hair'), front: yakLayer('garland'),
};
export type Mood = 'calm' | 'happy' | 'eating';

export const Yak = memo(function Yak({ height, mood = 'calm' }: { height: number; mood?: Mood }) {
  const width = (height * 240) / 230, reduced = useReducedMotion();
  const hop = useRef(new Animated.Value(0)).current;
  const chew = useRef(new Animated.Value(0)).current;
  const lid = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) return;
    const go = (v: Animated.Value, toValue: number, duration: number) => Animated.timing(v, { toValue, duration, useNativeDriver: nativeDriver });
    const blink = Animated.loop(Animated.sequence([Animated.delay(4700), go(lid, 0.1, 90), go(lid, 1, 120)]));
    blink.start();
    return () => blink.stop();
  }, [reduced, lid]);

  useEffect(() => {
    if (reduced || mood === 'calm') return;
    const v = mood === 'happy' ? hop : chew, half = mood === 'happy' ? 280 : 190;
    const step = (toValue: number) => Animated.timing(v, { toValue, duration: half, easing: Easing.inOut(Easing.quad), useNativeDriver: nativeDriver });
    const run = Animated.loop(Animated.sequence([step(1), step(0)]), { iterations: mood === 'happy' ? 2 : 5 });
    run.start();
    return () => { run.stop(); v.setValue(0); };
  }, [mood, reduced, hop, chew]);

  const layer = (xml: string) => <SvgXml xml={xml} width={width} height={height} style={StyleSheet.absoluteFill} />;
  const move = (v: Animated.Value, by: number) => v.interpolate({ inputRange: [0, 1], outputRange: [0, by] });
  // The eyes sit above the middle of the picture, so they are moved back after scaling to close in place.
  const eyeShift = lid.interpolate({ inputRange: [0, 1], outputRange: [((98 - 115) / 230) * height, 0] });
  return (
    <Animated.View aria-hidden style={{ width, height, pointerEvents: 'none', transform: [{ translateY: move(hop, -height * 0.12) }] }}>
      {layer(LAYERS.back)}
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: move(chew, height * 0.025) }] }]}>
        {layer(mood === 'eating' ? LAYERS.eating : LAYERS.smiling)}
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: eyeShift }, { scaleY: lid }] }]}>{layer(LAYERS.eyes)}</Animated.View>
        {layer(LAYERS.hair)}
      </Animated.View>
      {layer(LAYERS.front)}
    </Animated.View>
  );
});

const PETALS = Array.from({ length: 28 }, (_, i) => ({ left: `${(i * 37) % 100}%` as const, color: ['#e5254a', '#ffb800', '#ffffff'][i % 3], delay: (i % 9) * 220 }));

/** Petals that fall once when a lesson is finished. */
export function Petals({ height }: { height: number }) {
  const reduced = useReducedMotion();
  const falls = useRef(PETALS.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (reduced) return;
    const run = Animated.parallel(falls.map((v, i) => Animated.timing(v, { toValue: 1, duration: 3500, delay: PETALS[i].delay, easing: Easing.linear, useNativeDriver: nativeDriver })));
    run.start();
    return () => run.stop();
  }, [reduced, falls]);
  if (reduced) return null;
  return (
    <View aria-hidden style={[StyleSheet.absoluteFill, { overflow: 'hidden', pointerEvents: 'none' }]}>
      {PETALS.map((p, i) => (
        <Animated.View key={i} style={{
          position: 'absolute', top: -30, left: p.left, width: 20, height: 20, backgroundColor: p.color, borderRadius: 10, borderTopRightRadius: 0,
          transform: [
            { translateY: falls[i].interpolate({ inputRange: [0, 1], outputRange: [0, height * 1.1] }) },
            { rotate: falls[i].interpolate({ inputRange: [0, 1], outputRange: ['0deg', '500deg'] }) },
          ],
        }} />
      ))}
    </View>
  );
}
