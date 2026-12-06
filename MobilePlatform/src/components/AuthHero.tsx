import type { ReactNode } from 'react';
import { ImageBackground, StyleSheet, Text, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';

import { BrandMark } from '@/src/components/ui/BrandMark';
import { layout, palette, spacing, typography } from '@/src/theme/tokens';

/**
 * Photographic masthead shared by the auth screens. Uses real Jharia Coalfield
 * imagery so the app reads as a field tool rather than a generic template.
 */
export function AuthHero({
  image,
  eyebrow,
  title,
  subtitle,
  footer,
  compact = false,
}: {
  image: ImageSourcePropType;
  eyebrow: string;
  title: string;
  subtitle: string;
  footer?: ReactNode;
  compact?: boolean;
}) {
  return (
    <ImageBackground source={image} style={styles.hero} resizeMode="cover">
      <View style={styles.scrim} />
      <View style={styles.scrimDeep} />

      <View style={styles.brandRow}>
        <BrandMark size={compact ? 46 : 54} tone="light" />
        <View style={styles.brandText}>
          <Text style={styles.eyebrow}>{eyebrow}</Text>
          <Text style={compact ? styles.titleCompact : styles.title}>{title}</Text>
        </View>
      </View>

      <Text style={styles.subtitle}>{subtitle}</Text>

      {footer ? <View style={styles.footer}>{footer}</View> : null}
      <View style={styles.fade} />
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.xxl + spacing.md,
    paddingBottom: spacing.huge,
    overflow: 'hidden',
    backgroundColor: palette.forestDeep,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(9,32,21,0.66)',
  },
  scrimDeep: {
    position: 'absolute',
    top: '42%',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(9,32,21,0.28)',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  brandText: { flex: 1 },
  eyebrow: {
    ...typography.micro,
    fontSize: 9.5,
    color: '#D8E7CE',
    letterSpacing: 1.6,
  },
  title: {
    ...typography.display,
    fontSize: 32,
    lineHeight: 38,
    color: palette.white,
    marginTop: 2,
  },
  titleCompact: {
    ...typography.title,
    color: palette.white,
    marginTop: 2,
  },
  subtitle: {
    ...typography.body,
    color: '#E7EFE2',
    marginTop: spacing.md,
    maxWidth: 420,
  },
  footer: { marginTop: spacing.lg },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: spacing.xxl,
    backgroundColor: 'rgba(9,32,21,0.45)',
  },
});
