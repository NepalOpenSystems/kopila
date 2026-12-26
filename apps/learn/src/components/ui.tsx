import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { COLORS, FONTS } from '../lib/theme';

type AppTextProps = TextProps & {
  size: number;
  bold?: boolean;
  color?: string;
  /** The line height, as a share of the size. It leaves room for Devanagari marks above and below. */
  line?: number;
};

/** Text in the app's font. */
export function AppText({ size, bold, color = COLORS.ink, line = 1.45, style, ...rest }: AppTextProps) {
  const font = {
    fontFamily: bold ? FONTS.bold : FONTS.medium,
    fontSize: size,
    lineHeight: Math.round(size * line),
    color,
  };
  return <Text maxFontSizeMultiplier={1.25} {...rest} style={[font, style]} />;
}

const ICONS = {
  play: { d: 'M8 5v14l11-7Z', isSolid: true },
  next: { d: 'M4 12h15M13 5l7 7-7 7', isSolid: false },
  done: { d: 'm4 13 5 5L20 6', isSolid: false },
  home: { d: 'm3 12 9-8 9 8M6 10v10h12V10', isSolid: false },
  hear: { d: 'M4 9v6h4l5 4V5L8 9ZM17 9q2 3 0 6M20 6q4 6 0 12', isSolid: false },
};
export type IconName = keyof typeof ICONS;

export function Icon({ name, size, color }: { name: IconName; size: number; color: string }) {
  const { d, isSolid } = ICONS[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={d}
        fill={isSolid ? color : 'none'}
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

type RoundButtonProps = {
  icon: IconName;
  /** What a screen reader says, because the button shows only a picture. */
  label: string;
  size: number;
  onPress: () => void;
  kind?: 'main' | 'quiet';
  style?: StyleProp<ViewStyle>;
};

export function RoundButton({ icon, label, size, onPress, kind = 'main', style }: RoundButtonProps) {
  const isMain = kind === 'main';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.round,
        { width: size, height: size, borderRadius: size / 2 },
        isMain && styles.main,
        isMain && pressed && styles.pressed,
        style,
      ]}
    >
      <Icon name={icon} size={size * 0.52} color={isMain ? COLORS.white : COLORS.ink} />
    </Pressable>
  );
}

type PillProps = { onPress: () => void; children: ReactNode; style?: StyleProp<ViewStyle> };

export function Pill({ onPress, children, style }: PillProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.pill, pressed && { opacity: 0.8 }, style]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  round: { alignItems: 'center', justifyContent: 'center', flexShrink: 0, backgroundColor: COLORS.white },
  main: { backgroundColor: COLORS.red, boxShadow: `0 7px 0 ${COLORS.redDark}` },
  pressed: { transform: [{ translateY: 5 }] },
  pill: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 4,
    borderRadius: 99,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
  },
});
