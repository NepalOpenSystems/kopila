import { GUIDE } from '@kopila/player/pages';
import { memo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

/** Whoever plays the guide in packages/content/cast/cast.json, standing still. */
export const Guide = memo(function Guide({ height }: { height: number }) {
  const [width, tall] = GUIDE.size;
  return (
    <View aria-hidden style={{ pointerEvents: 'none' }}>
      <SvgXml xml={GUIDE.xml} width={(height * width) / tall} height={height} />
    </View>
  );
});
