import { Image, StyleSheet, View } from 'react-native';

import { palette } from '@/src/theme/tokens';

const logo = require('../../../assets/images/jw-logo.png');

/**
 * Official JhariaWatch badge. The source artwork is a circular emblem, so it is
 * always rendered inside a circle rather than being tinted or cropped.
 */
export function BrandMark({
  size = 56,
  ring = true,
  tone = 'light',
}: {
  size?: number;
  ring?: boolean;
  /** `light` adds a cream ring, `dark` a forest ring. */
  tone?: 'light' | 'dark';
}) {
  return (
    <View
      style={[
        styles.wrap,
        {
          width: size + 10,
          height: size + 10,
          borderRadius: (size + 10) / 2,
          backgroundColor: tone === 'light' ? palette.cream : palette.forest,
          borderWidth: ring ? 1 : 0,
          borderColor: 'rgba(255,255,255,0.35)',
        },
      ]}>
      <Image source={logo} style={{ width: size, height: size }} resizeMode="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
