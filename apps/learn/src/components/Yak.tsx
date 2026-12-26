import { YAK } from '@kopila/content/art/art.ts';
import { memo, useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { nativeDriver, useReducedMotion } from '../lib/motion';

export const YAK_WIDTH = 240;
export const YAK_HEIGHT = 230;
/** How far down the picture the eyes are. */
const EYES_AT = 98;

const drawing = (...parts: (keyof typeof YAK)[]) =>
  `<svg viewBox="0 0 ${YAK_WIDTH} ${YAK_HEIGHT}">${parts.map(part => YAK[part]).join('')}</svg>`;

const LAYERS = {
  back: drawing('body'),
  smiling: drawing('face', 'smile'),
  eating: drawing('face', 'mouth'),
  eyes: drawing('eyes'),
  hair: drawing('hair'),
  front: drawing('garland'),
};

export type Mood = 'calm' | 'happy' | 'eating';

const animate = (value: Animated.Value, toValue: number, duration: number, easing?: (t: number) => number) =>
  Animated.timing(value, { toValue, duration, easing, useNativeDriver: nativeDriver });

export const Yak = memo(function Yak({ height, mood = 'calm' }: { height: number; mood?: Mood }) {
  const width = (height * YAK_WIDTH) / YAK_HEIGHT;
  const isReduced = useReducedMotion();
  const hop = useRef(new Animated.Value(0)).current;
  const chew = useRef(new Animated.Value(0)).current;
  const lid = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isReduced) return;
    const blink = Animated.loop(Animated.sequence([Animated.delay(4700), animate(lid, 0.1, 90), animate(lid, 1, 120)]));
    blink.start();
    return () => blink.stop();
  }, [isReduced, lid]);

  useEffect(() => {
    if (isReduced || mood === 'calm') return;
    const { value, half, iterations } =
      mood === 'happy' ? { value: hop, half: 280, iterations: 2 } : { value: chew, half: 190, iterations: 5 };
    const soft = Easing.inOut(Easing.quad);
    const run = Animated.loop(Animated.sequence([animate(value, 1, half, soft), animate(value, 0, half, soft)]), {
      iterations,
    });
    run.start();
    return () => {
      run.stop();
      value.setValue(0);
    };
  }, [mood, isReduced, hop, chew]);

  const layer = (xml: string) => <SvgXml xml={xml} width={width} height={height} style={StyleSheet.absoluteFill} />;
  const moveBy = (value: Animated.Value, distance: number) =>
    value.interpolate({ inputRange: [0, 1], outputRange: [0, distance] });
  // The eyes sit above the middle of the picture, so they are moved back after scaling to close in place.
  const eyeShift = lid.interpolate({ inputRange: [0, 1], outputRange: [(EYES_AT / YAK_HEIGHT - 0.5) * height, 0] });
  return (
    <Animated.View
      aria-hidden
      style={{ width, height, pointerEvents: 'none', transform: [{ translateY: moveBy(hop, -height * 0.12) }] }}
    >
      {layer(LAYERS.back)}
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: moveBy(chew, height * 0.025) }] }]}>
        {layer(mood === 'eating' ? LAYERS.eating : LAYERS.smiling)}
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: eyeShift }, { scaleY: lid }] }]}>
          {layer(LAYERS.eyes)}
        </Animated.View>
        {layer(LAYERS.hair)}
      </Animated.View>
      {layer(LAYERS.front)}
    </Animated.View>
  );
});
