import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { C, FONT } from './theme';

/** Text in the app's font. Give `size`; the line height leaves room for Devanagari marks above and below. */
export function T({ size, bold, color = C.ink, line = 1.45, style, ...rest }: TextProps & { size: number; bold?: boolean; color?: string; line?: number }) {
  return <Text maxFontSizeMultiplier={1.25} {...rest} style={[{ fontFamily: FONT[bold ? 800 : 500], fontSize: size, lineHeight: Math.round(size * line), color }, style]} />;
}

const ICONS = {
  play: { d: 'M8 5v14l11-7Z', solid: true },
  next: { d: 'M4 12h15M13 5l7 7-7 7' },
  done: { d: 'm4 13 5 5L20 6' },
  home: { d: 'm3 12 9-8 9 8M6 10v10h12V10' },
  hear: { d: 'M4 9v6h4l5 4V5L8 9ZM17 9q2 3 0 6M20 6q4 6 0 12' },
};
export type IconName = keyof typeof ICONS;
export function Icon({ name, size, color }: { name: IconName; size: number; color: string }) {
  const icon: { d: string; solid?: boolean } = ICONS[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={icon.d} fill={icon.solid ? color : 'none'} stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** A round button that shows only a picture. `label` is what a screen reader says. */
export function RoundButton({ icon, label, size, onPress, kind = 'red', style }: {
  icon: IconName; label: string; size: number; onPress: () => void; kind?: 'red' | 'white'; style?: StyleProp<ViewStyle>;
}) {
  const red = kind === 'red';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={({ pressed }) => [styles.round, { width: size, height: size, borderRadius: size / 2, backgroundColor: red ? C.red : C.white },
        red && { boxShadow: `0 7px 0 ${C.redDark}` }, red && pressed && styles.down, style]}>
      <Icon name={icon} size={size * 0.52} color={red ? C.white : C.ink} />
    </Pressable>
  );
}

export function Pill({ onPress, children, style }: { onPress: () => void; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.pill, pressed && { opacity: 0.8 }, style]}>{children}</Pressable>;
}

const styles = StyleSheet.create({
  round: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  down: { transform: [{ translateY: 5 }] },
  pill: { minHeight: 48, paddingHorizontal: 20, paddingVertical: 4, borderRadius: 99, backgroundColor: C.white, flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start' },
});
