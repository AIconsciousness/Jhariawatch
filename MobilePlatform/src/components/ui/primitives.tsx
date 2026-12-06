import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { Icon } from '@/src/components/ui/Icon';
import type { IconName } from '@/src/components/ui/Icon';
import {
  elevation,
  layout,
  palette,
  radii,
  riskColors,
  riskSoftColors,
  spacing,
  typography,
} from '@/src/theme/tokens';
import type { RiskLevelKey } from '@/src/theme/tokens';

/* Surfaces ---------------------------------------------------------------- */

export function Card({
  children,
  style,
  padded = true,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  return <View style={[styles.card, padded && styles.cardPadded, style]}>{children}</View>;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

/* Headers ----------------------------------------------------------------- */

export function ScreenHeader({
  eyebrow,
  title,
  subtitle,
  right,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right ? <View>{right}</View> : null}
    </View>
  );
}

export function SectionHeader({
  title,
  action,
  hint,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ?? (hint ? <Text style={styles.sectionHint}>{hint}</Text> : null)}
    </View>
  );
}

/* Buttons ----------------------------------------------------------------- */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const buttonTones: Record<ButtonVariant, { background: string; border: string; text: string }> = {
  primary: { background: palette.teal, border: palette.teal, text: palette.white },
  secondary: { background: palette.surface, border: palette.lineStrong, text: palette.ink },
  ghost: { background: 'transparent', border: 'transparent', text: palette.teal },
  danger: { background: palette.danger, border: palette.danger, text: palette.white },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  fullWidth = true,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const isInert = disabled || loading;
  const tone = buttonTones[variant];
  const iconColor = variant === 'primary' || variant === 'danger' ? palette.white : tone.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isInert, busy: loading }}
      onPress={onPress}
      disabled={isInert}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: tone.background, borderColor: tone.border },
        fullWidth && styles.buttonFull,
        isInert && styles.buttonDisabled,
        pressed && !isInert && styles.buttonPressed,
        style,
      ]}>
      <View style={styles.buttonInner}>
        {loading ? null : icon ? <Icon name={icon} size={18} color={iconColor} /> : null}
        <Text style={[styles.buttonLabel, { color: tone.text }]}>{loading ? 'Please wait…' : label}</Text>
      </View>
    </Pressable>
  );
}

/* Chips & badges ---------------------------------------------------------- */

export function RiskBadge({
  level,
  label,
  compact = false,
}: {
  level: RiskLevelKey;
  label: string;
  compact?: boolean;
}) {
  const color = riskColors[level] ?? palette.textFaint;
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: riskSoftColors[level] ?? palette.canvas, borderColor: color },
        compact && styles.badgeCompact,
      ]}>
      <View style={[styles.badgeDot, { backgroundColor: color }]} />
      <Text style={[styles.badgeLabel, { color }, compact && styles.badgeLabelCompact]}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

export function Pill({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'teal' | 'warning' | 'danger' | 'success';
}) {
  const tones = {
    neutral: { bg: palette.canvasAlt, text: palette.textMuted },
    teal: { bg: palette.tealSoft, text: palette.tealDeep },
    warning: { bg: palette.warningSoft, text: palette.warning },
    danger: { bg: palette.dangerSoft, text: palette.danger },
    success: { bg: palette.successSoft, text: palette.success },
  }[tone];

  return (
    <View style={[styles.pill, { backgroundColor: tones.bg }]}>
      <Text style={[styles.pillLabel, { color: tones.text }]}>{label}</Text>
    </View>
  );
}

/* Metrics ----------------------------------------------------------------- */

export function MetricTile({
  label,
  value,
  unit,
  accent = 'neutral',
}: {
  label: string;
  value: string;
  unit?: string;
  accent?: 'neutral' | 'danger' | 'warning' | 'teal';
}) {
  const accentColor = {
    neutral: palette.line,
    danger: palette.danger,
    warning: palette.warning,
    teal: palette.teal,
  }[accent];

  return (
    <View style={[styles.metric, { borderTopColor: accentColor }]}>
      <View style={styles.metricValueRow}>
        <Text style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
        {unit ? <Text style={styles.metricUnit}>{unit}</Text> : null}
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

export function KeyValueRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.kvRow}>
      <Text style={styles.kvLabel}>{label}</Text>
      <Text style={styles.kvValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

/* Styles ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.line,
    ...elevation.card,
  },
  cardPadded: { padding: spacing.lg },
  divider: { height: 1, backgroundColor: palette.line },

  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  headerText: { flex: 1 },
  eyebrow: { ...typography.micro, color: palette.teal, marginBottom: spacing.xs },
  title: { ...typography.display, color: palette.ink },
  subtitle: { ...typography.caption, color: palette.textMuted, marginTop: spacing.xs },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    marginTop: spacing.xl,
  },
  sectionTitle: { ...typography.heading, color: palette.ink },
  sectionHint: { ...typography.caption, color: palette.textFaint },

  button: {
    minHeight: layout.minTouchTarget + 4,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  buttonFull: { alignSelf: 'stretch' },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  buttonLabel: { ...typography.bodyStrong, fontWeight: '700' },
  buttonPressed: { opacity: 0.85 },
  buttonDisabled: { opacity: 0.5 },

  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 1,
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
  },
  badgeCompact: { paddingHorizontal: spacing.sm, paddingVertical: 3 },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeLabel: { ...typography.micro, fontSize: 10 },
  badgeLabelCompact: { fontSize: 9, letterSpacing: 0.8 },

  pill: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    alignSelf: 'flex-start',
  },
  pillLabel: { ...typography.micro, fontSize: 10, letterSpacing: 0.6 },

  metric: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 140,
    backgroundColor: palette.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.line,
    borderTopWidth: 3,
    padding: spacing.md + 2,
    ...elevation.card,
  },
  metricValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  metricValue: { ...typography.title, color: palette.ink, fontSize: 26 },
  metricUnit: { ...typography.caption, color: palette.textFaint },
  metricLabel: { ...typography.caption, color: palette.textMuted, marginTop: spacing.xs + 2 },

  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  kvLabel: { ...typography.caption, color: palette.textMuted },
  kvValue: { ...typography.caption, color: palette.ink, flexShrink: 1, textAlign: 'right', fontWeight: '600' },
});
