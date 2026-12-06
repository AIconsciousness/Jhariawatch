import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { Icon } from '@/src/components/ui/Icon';
import type { IconName } from '@/src/components/ui/Icon';
import { palette, radii, spacing, typography } from '@/src/theme/tokens';

export function Skeleton({
  height = 16,
  width = '100%',
  radius = radii.sm,
}: {
  height?: number;
  width?: number | `${number}%`;
  radius?: number;
}) {
  const shimmer = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 0.9, duration: 750, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0.35, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [shimmer]);

  return (
    <Animated.View
      style={{
        height,
        width: width as ViewStyle['width'],
        borderRadius: radius,
        backgroundColor: palette.canvasAlt,
        opacity: shimmer,
      }}
    />
  );
}

export function LoadingBlock({ label = 'Loading JhariaWatch data' }: { label?: string }) {
  return (
    <View style={styles.block}>
      <Skeleton height={110} radius={radii.md} />
      <View style={styles.gap} />
      <Skeleton height={18} width="62%" />
      <View style={styles.gap} />
      <Skeleton height={14} width="86%" />
      <View style={styles.gap} />
      <Skeleton height={14} width="74%" />
      <Text style={styles.loadingLabel}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  icon = 'info',
  title,
  message,
  action,
  tone = 'teal',
}: {
  icon?: IconName;
  title: string;
  message: string;
  action?: ReactNode;
  tone?: 'teal' | 'success' | 'warning';
}) {
  const tint = { teal: palette.teal, success: palette.success, warning: palette.warning }[tone];
  const bg = { teal: palette.tealSoft, success: palette.successSoft, warning: palette.warningSoft }[tone];

  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: bg }]}>
        <Icon name={icon} size={24} color={tint} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
      {action ? <View style={styles.emptyAction}>{action}</View> : null}
    </View>
  );
}

export function InlineError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.errorBox}>
      <Icon name="alert" size={20} color={palette.danger} />
      <View style={styles.errorBody}>
        <Text style={styles.errorTitle}>Could not load live data</Text>
        <Text style={styles.errorMessage}>{message}</Text>
      </View>
      {onRetry ? (
        <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={10} style={styles.errorRetry}>
          <Icon name="refresh" size={18} color={palette.danger} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function OfflineBanner({ label }: { label: string }) {
  return (
    <View style={styles.offline}>
      <Icon name="globe" size={16} color={palette.warning} />
      <Text style={styles.offlineText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { padding: spacing.sm },
  gap: { height: spacing.md },
  loadingLabel: { ...typography.caption, color: palette.textFaint, marginTop: spacing.lg },

  empty: { alignItems: 'center', paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xl },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: { ...typography.subheading, color: palette.ink, textAlign: 'center' },
  emptyMessage: {
    ...typography.caption,
    color: palette.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
    maxWidth: 320,
  },
  emptyAction: { marginTop: spacing.lg, alignSelf: 'stretch' },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: palette.dangerSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#F7C9C4',
    padding: spacing.lg,
  },
  errorBody: { flex: 1 },
  errorTitle: { ...typography.bodyStrong, color: palette.danger },
  errorMessage: { ...typography.caption, color: '#8C3A32', marginTop: spacing.xs },
  errorRetry: { padding: spacing.xs },

  offline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: palette.warningSoft,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  offlineText: { ...typography.caption, color: palette.warning, flex: 1 },
});
