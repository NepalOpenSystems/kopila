import { SCENE } from '@kopila/content/art/art.ts';
import { memo, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

/** The Himalaya behind every screen. */
export const Scene = memo(function Scene() {
  // Two scenes can be on one web page at once, and gradient names must not clash.
  const id = useId().replace(/\W/g, '');
  const xml = SCENE.replace(/(id="|url\(#)(sky|mist)/g, `$1$2${id}`);
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]} aria-hidden>
      <SvgXml xml={xml} width="100%" height="100%" />
    </View>
  );
});
