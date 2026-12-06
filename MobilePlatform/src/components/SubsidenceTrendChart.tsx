import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { palette, radii, spacing, typography } from '@/src/theme/tokens';

export type TrendPoint = { label: string; value: number };

const VIEW_WIDTH = 320;
const PAD_LEFT = 30;
const PAD_RIGHT = 10;
const PAD_TOP = 12;
const PAD_BOTTOM = 22;

/**
 * Small area/line chart drawn with react-native-svg (no chart dependency).
 * Values are always supplied by the caller, never generated here, so the same
 * component renders measured satellite history and modelled projections.
 */
export function SubsidenceTrendChart({
  points,
  unit = 'mm/yr',
  color = palette.leaf,
  height = 152,
  title,
  caption,
  emptyHint = 'No measurements recorded for this period yet.',
}: {
  points: TrendPoint[];
  unit?: string;
  color?: string;
  height?: number;
  title?: string;
  caption?: string;
  emptyHint?: string;
}) {
  const gradientId = useMemo(() => `trendFill${Math.random().toString(36).slice(2, 8)}`, []);

  const chart = useMemo(() => {
    const series = points.filter((point) => Number.isFinite(point.value));
    if (series.length < 2) return null;

    const values = series.map((point) => point.value);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const span = rawMax - rawMin || Math.max(Math.abs(rawMax), 1);
    const min = rawMin - span * 0.15;
    const max = rawMax + span * 0.15;

    const innerWidth = VIEW_WIDTH - PAD_LEFT - PAD_RIGHT;
    const innerHeight = height - PAD_TOP - PAD_BOTTOM;

    const x = (index: number) =>
      PAD_LEFT + (series.length === 1 ? 0 : (index / (series.length - 1)) * innerWidth);
    const y = (value: number) => PAD_TOP + (1 - (value - min) / (max - min || 1)) * innerHeight;

    const coordinates = series.map((point, index) => ({
      ...point,
      cx: x(index),
      cy: y(point.value),
    }));

    const line = coordinates
      .map(
        (point, index) =>
          `${index === 0 ? 'M' : 'L'}${point.cx.toFixed(1)},${point.cy.toFixed(1)}`
      )
      .join(' ');
    const baseline = PAD_TOP + innerHeight;
    const lastPoint = coordinates[coordinates.length - 1];
    const firstPoint = coordinates[0];
    const area = `${line} L${lastPoint.cx.toFixed(1)},${baseline} L${firstPoint.cx.toFixed(
      1
    )},${baseline} Z`;

    const average = values.reduce((sum, value) => sum + value, 0) / values.length;

    return {
      coordinates,
      line,
      area,
      baseline,
      average,
      min: rawMin,
      max: rawMax,
      gridValues: [rawMax, (rawMax + rawMin) / 2, rawMin].map((value) => ({
        value,
        y: y(value),
      })),
      firstLabel: series[0].label,
      lastLabel: series[series.length - 1].label,
      middleLabel: series[Math.floor(series.length / 2)].label,
    };
  }, [height, points]);

  return (
    <View style={styles.wrap}>
      {title ? <Text style={styles.title}>{title}</Text> : null}

      {!chart ? (
        <View style={[styles.empty, { height }]}>
          <Text style={styles.emptyText}>{emptyHint}</Text>
        </View>
      ) : (
        <>
          <Svg width="100%" height={height} viewBox={`0 0 ${VIEW_WIDTH} ${height}`}>
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={color} stopOpacity={0.3} />
                <Stop offset="1" stopColor={color} stopOpacity={0.02} />
              </LinearGradient>
            </Defs>

            <Rect
              x={0}
              y={0}
              width={VIEW_WIDTH}
              height={height}
              fill={palette.canvas}
              rx={radii.sm}
            />

            <G>
              {chart.gridValues.map((grid) => (
                <G key={`grid-${grid.value}`}>
                  <Line
                    x1={PAD_LEFT}
                    y1={grid.y}
                    x2={VIEW_WIDTH - PAD_RIGHT}
                    y2={grid.y}
                    stroke={palette.lineStrong}
                    strokeWidth={0.8}
                    strokeDasharray="3,4"
                  />
                  <SvgText
                    x={PAD_LEFT - 5}
                    y={grid.y + 3}
                    fontSize={8}
                    fontWeight="600"
                    fill={palette.textFaint}
                    textAnchor="end">
                    {grid.value.toFixed(1)}
                  </SvgText>
                </G>
              ))}
            </G>

            <Path d={chart.area} fill={`url(#${gradientId})`} />
            <Path
              d={chart.line}
              fill="none"
              stroke={color}
              strokeWidth={2.2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            <Line
              x1={PAD_LEFT}
              y1={chart.baseline}
              x2={VIEW_WIDTH - PAD_RIGHT}
              y2={chart.baseline}
              stroke={palette.lineStrong}
              strokeWidth={1}
            />

            {chart.coordinates.map((point) => (
              <Circle
                key={`${point.label}-${point.cx}`}
                cx={point.cx}
                cy={point.cy}
                r={3.2}
                fill={palette.surface}
                stroke={color}
                strokeWidth={2}
              />
            ))}

            <SvgText
              x={PAD_LEFT}
              y={height - 7}
              fontSize={8.5}
              fontWeight="600"
              fill={palette.textMuted}
              textAnchor="start">
              {chart.firstLabel}
            </SvgText>
            <SvgText
              x={VIEW_WIDTH - PAD_RIGHT}
              y={height - 7}
              fontSize={8.5}
              fontWeight="600"
              fill={palette.textMuted}
              textAnchor="end">
              {chart.lastLabel}
            </SvgText>
            {chart.coordinates.length > 4 ? (
              <SvgText
                x={VIEW_WIDTH / 2}
                y={height - 7}
                fontSize={8.5}
                fontWeight="600"
                fill={palette.textFaint}
                textAnchor="middle">
                {chart.middleLabel}
              </SvgText>
            ) : null}
          </Svg>

          <View style={styles.statsRow}>
            <Stat label="Low" value={`${chart.min.toFixed(1)} ${unit}`} color={palette.success} />
            <Stat
              label="Average"
              value={`${chart.average.toFixed(1)} ${unit}`}
              color={palette.teal}
            />
            <Stat label="Peak" value={`${chart.max.toFixed(1)} ${unit}`} color={palette.danger} />
          </View>
        </>
      )}

      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing.md },
  title: { ...typography.subheading, color: palette.ink, marginBottom: spacing.sm },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: palette.canvas,
    paddingHorizontal: spacing.lg,
  },
  emptyText: { ...typography.caption, color: palette.textFaint, textAlign: 'center' },
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  stat: {
    flex: 1,
    backgroundColor: palette.canvas,
    borderRadius: radii.xs,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  statLabel: { ...typography.caption, fontSize: 10, color: palette.textFaint },
  statValue: { ...typography.caption, fontWeight: '700', marginTop: 1 },
  caption: {
    ...typography.caption,
    fontSize: 10.5,
    lineHeight: 15,
    color: palette.textFaint,
    marginTop: spacing.sm,
  },
});
