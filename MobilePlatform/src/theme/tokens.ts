/**
 * JhariaWatch design tokens — single source of truth for colour, spacing,
 * typography, radii and elevation. Screens must never hardcode raw values.
 *
 * Palette rationale (from the product brief):
 *  - deep navy/charcoal = structure and trust
 *  - teal/cyan         = data + navigation accent
 *  - amber/red         = meaningful warning states only
 */

export const palette = {
  // Structure
  ink: '#0B1F2A',
  inkSoft: '#14313F',
  inkMuted: '#274A59',

  // Surfaces
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  canvas: '#F4F7F9',
  canvasAlt: '#EAF0F4',

  // Lines
  line: '#E1E9EE',
  lineStrong: '#C8D6DE',

  // Brand accent
  teal: '#0E7C86',
  tealDeep: '#075E66',
  tealSoft: '#E4F3F4',
  cyan: '#22B8CF',

  // Brand greens (sampled from the official JhariaWatch badge)
  forest: '#1B4332',
  forestDeep: '#0F2A1E',
  leaf: '#4E8C52',
  leafSoft: '#E9F2E6',
  soil: '#6B4A2B',
  cream: '#F6F1E3',

  // Semantic
  danger: '#D92D20',
  dangerSoft: '#FEF1F0',
  warning: '#C2700B',
  warningSoft: '#FFF5E6',
  success: '#12805C',
  successSoft: '#E7F5EF',
  info: '#2563EB',
  infoSoft: '#EDF2FE',

  // Text
  text: '#0B1F2A',
  textMuted: '#546A76',
  textFaint: '#8598A2',
  textOnDark: '#F2F7F9',
  textOnDarkMuted: '#A9BFC9',

  white: '#FFFFFF',
  black: '#000000',
} as const;

/** Risk-level → colour mapping. Mirrors the backend `getRiskColor` contract. */
export const riskColors: Record<RiskLevelKey, string> = {
  critical: '#D92D20',
  high: '#EA580C',
  moderate: '#C2700B',
  low: '#5E9B12',
  stable: '#12805C',
  uplifting: '#2563EB',
  unknown: '#8598A2',
};

export const riskSoftColors: Record<RiskLevelKey, string> = {
  critical: '#FEF1F0',
  high: '#FFF3EA',
  moderate: '#FFF6E6',
  low: '#F2F8E7',
  stable: '#E7F5EF',
  uplifting: '#EDF2FE',
  unknown: '#F1F5F7',
};

export type RiskLevelKey =
  | 'critical'
  | 'high'
  | 'moderate'
  | 'low'
  | 'stable'
  | 'uplifting'
  | 'unknown';

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 44,
} as const;

export const radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 32, lineHeight: 38, fontWeight: '800' as const, letterSpacing: -0.6 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '800' as const, letterSpacing: -0.3 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '700' as const },
  subheading: { fontSize: 15, lineHeight: 21, fontWeight: '700' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: '600' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '700' as const, letterSpacing: 1.2 },
} as const;

/** Elevation presets — deliberately soft; no neon or heavy drop shadows. */
export const elevation = {
  none: {},
  card: {
    shadowColor: '#0B1F2A',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#0B1F2A',
    shadowOpacity: 0.1,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
} as const;

export const layout = {
  screenPadding: spacing.xl,
  /** Bottom inset used so scroll content clears the floating tab bar. */
  tabBarClearance: 108,
  minTouchTarget: 44,
} as const;
