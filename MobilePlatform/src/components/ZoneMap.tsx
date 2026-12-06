import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { palette, radii, riskColors, spacing, typography } from '@/src/theme/tokens';
import type { RiskZoneFeature } from '@/src/types/domain';

type Ring = number[][];
export type MapFocus = 'region' | 'me';

const VIEW_WIDTH = 360;

function ringsOf(feature: RiskZoneFeature): Ring[] {
  const geometry = feature.geometry;
  if (!geometry) return [];
  if (geometry.type === 'Polygon') return geometry.coordinates as Ring[];
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates as Ring[][]).flatMap((polygon) => polygon);
  }
  return [];
}

function toPath(rings: Ring[], project: (lng: number, lat: number) => [number, number]) {
  return rings
    .map((ring) => {
      if (!ring.length) return '';
      const points = ring.map(([lng, lat]) => project(lng, lat));
      return `M${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`;
    })
    .join(' ');
}

function centroidOf(rings: Ring[]): [number, number] | null {
  const outer = rings[0];
  if (!outer?.length) return null;
  const total = outer.reduce<[number, number]>(
    (acc, [lng, lat]) => [acc[0] + lng, acc[1] + lat],
    [0, 0]
  );
  return [total[0] / outer.length, total[1] / outer.length];
}

export function ZoneMap({
  features,
  selectedZoneId,
  onSelect,
  height = 380,
  userLocation,
  focus = 'region',
  accuracy,
}: {
  features: RiskZoneFeature[];
  selectedZoneId?: string | null;
  onSelect?: (zoneId: string) => void;
  height?: number;
  userLocation?: { lat: number; lng: number } | null;
  /** `me` zooms into the device position so the marker is unmistakable. */
  focus?: MapFocus;
  accuracy?: number | null;
}) {
  const layout = useMemo(() => {
    const groups = features.map((feature) => ({ feature, rings: ringsOf(feature) }));
    const zonePoints = groups.flatMap((item) => item.rings.flat());
    const zoomToMe = focus === 'me' && !!userLocation;

    const points = zoomToMe
      ? ([[userLocation!.lng, userLocation!.lat]] as number[][])
      : userLocation
        ? [...zonePoints, [userLocation.lng, userLocation.lat]]
        : zonePoints;

    if (!points.length) return null;

    let minLng = Math.min(...points.map(([lng]) => lng));
    let maxLng = Math.max(...points.map(([lng]) => lng));
    let minLat = Math.min(...points.map(([, lat]) => lat));
    let maxLat = Math.max(...points.map(([, lat]) => lat));

    if (zoomToMe) {
      minLat = userLocation!.lat - 0.011;
      maxLat = userLocation!.lat + 0.011;
      minLng = userLocation!.lng - 0.013;
      maxLng = userLocation!.lng + 0.013;
    }

    const midLat = (minLat + maxLat) / 2;
    const lngScale = Math.cos((midLat * Math.PI) / 180) || 1;

    const padX = 26;
    const padY = 34;
    const spanX = (maxLng - minLng) * lngScale || 0.0001;
    const spanY = maxLat - minLat || 0.0001;
    const scale = Math.min((VIEW_WIDTH - padX * 2) / spanX, (height - padY * 2) / spanY);

    const project = (lng: number, lat: number): [number, number] => [
      padX + (lng - minLng) * lngScale * scale,
      padY + (maxLat - lat) * scale,
    ];

    const barKm = zoomToMe ? 0.5 : spanY > 0.08 ? 2 : 1;
    const accuracyPx = accuracy ? (accuracy / 111320) * scale : 0;

    return {
      project,
      paths: groups.map(({ feature, rings }) => ({
        feature,
        d: toPath(rings, project),
        center: centroidOf(rings),
      })),
      userPoint: userLocation ? project(userLocation.lng, userLocation.lat) : null,
      accuracyPx: Math.max(accuracyPx, 0),
      scaleBarWidth: (barKm / 111) * scale,
      scaleBarLabel: `${barKm} km`,
    };
  }, [accuracy, features, focus, height, userLocation]);

  if (!layout) {
    return (
      <View style={[styles.placeholder, { height }]}>
        <Text style={styles.placeholderText}>No zone geometry available</Text>
      </View>
    );
  }

  const selectedPoint = (() => {
    const match = layout.paths.find(
      (item) => item.feature.properties.zoneId === selectedZoneId && item.center
    );
    if (!match?.center) return null;
    return layout.project(match.center[0], match.center[1]);
  })();

  return (
    <View style={[styles.wrap, { height }]}>
      <Svg width="100%" height={height} viewBox={`0 0 ${VIEW_WIDTH} ${height}`}>
        <Rect x={0} y={0} width={VIEW_WIDTH} height={height} fill={palette.ink} rx={radii.lg} />

        <G opacity={0.14}>
          {Array.from({ length: 9 }).map((_, index) => (
            <Line
              key={`v-${index}`}
              x1={(VIEW_WIDTH / 9) * index}
              y1={0}
              x2={(VIEW_WIDTH / 9) * index}
              y2={height}
              stroke={palette.cyan}
              strokeWidth={0.6}
            />
          ))}
          {Array.from({ length: Math.ceil(height / 40) }).map((_, index) => (
            <Line
              key={`h-${index}`}
              x1={0}
              y1={index * 40}
              x2={VIEW_WIDTH}
              y2={index * 40}
              stroke={palette.cyan}
              strokeWidth={0.6}
            />
          ))}
        </G>

        {layout.paths.map(({ feature, d, center }) => {
          const level = feature.properties.riskLevel;
          const color = riskColors[level] ?? palette.textFaint;
          const isSelected = feature.properties.zoneId === selectedZoneId;
          const point = center ? layout.project(center[0], center[1]) : null;

          return (
            <G key={feature.properties.zoneId}>
              <Path
                d={d}
                fill={color}
                fillOpacity={isSelected ? 0.5 : 0.22}
                stroke={color}
                strokeWidth={isSelected ? 2.6 : 1.4}
                strokeOpacity={isSelected ? 1 : 0.85}
              />
              {/* Wide invisible stroke so small polygons stay easy to tap. */}
              <Path
                d={d}
                fill="none"
                stroke={color}
                strokeOpacity={0.001}
                strokeWidth={18}
                strokeLinejoin="round"
                onPress={() => onSelect?.(feature.properties.zoneId)}
              />
              {point ? (
                <G onPress={() => onSelect?.(feature.properties.zoneId)}>
                  <Circle cx={point[0]} cy={point[1]} r={16} fill={color} fillOpacity={0.001} />
                  <Circle
                    cx={point[0]}
                    cy={point[1]}
                    r={isSelected ? 6 : 4}
                    fill={color}
                    stroke={palette.ink}
                    strokeWidth={1.8}
                  />
                </G>
              ) : null}
            </G>
          );
        })}

        {selectedPoint ? (
          <Circle
            cx={selectedPoint[0]}
            cy={selectedPoint[1]}
            r={13}
            fill="none"
            stroke={palette.white}
            strokeWidth={1.6}
            strokeDasharray="4,3"
            opacity={0.9}
          />
        ) : null}

        {layout.userPoint ? (
          <G>
            {layout.accuracyPx > 4 ? (
              <Circle
                cx={layout.userPoint[0]}
                cy={layout.userPoint[1]}
                r={layout.accuracyPx}
                fill={palette.cyan}
                fillOpacity={0.1}
                stroke={palette.cyan}
                strokeOpacity={0.35}
                strokeWidth={1}
              />
            ) : null}
            <Circle
              cx={layout.userPoint[0]}
              cy={layout.userPoint[1]}
              r={18}
              fill={palette.cyan}
              fillOpacity={0.16}
            />
            <Circle
              cx={layout.userPoint[0]}
              cy={layout.userPoint[1]}
              r={11}
              fill={palette.cyan}
              fillOpacity={0.22}
            />
            <Circle
              cx={layout.userPoint[0]}
              cy={layout.userPoint[1]}
              r={6}
              fill={palette.cyan}
              stroke={palette.white}
              strokeWidth={2.2}
            />
            <G>
              <Rect
                x={Math.min(Math.max(layout.userPoint[0] - 42, 4), VIEW_WIDTH - 88)}
                y={Math.max(layout.userPoint[1] - 36, 4)}
                width={84}
                height={19}
                rx={9}
                fill="rgba(11,31,42,0.92)"
                stroke={palette.cyan}
                strokeWidth={0.8}
              />
              <SvgText
                x={Math.min(Math.max(layout.userPoint[0] - 42, 4), VIEW_WIDTH - 88) + 42}
                y={Math.max(layout.userPoint[1] - 36, 4) + 13}
                fill={palette.white}
                fontSize={9}
                fontWeight="700"
                textAnchor="middle">
                YOU ARE HERE
              </SvgText>
            </G>
          </G>
        ) : null}

        <G opacity={0.8}>
          <Line
            x1={20}
            y1={height - 26}
            x2={20 + Math.max(layout.scaleBarWidth, 26)}
            y2={height - 26}
            stroke={palette.textOnDark}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <SvgText
            x={20}
            y={height - 33}
            fill={palette.textOnDarkMuted}
            fontSize={9}
            fontWeight="600">
            {layout.scaleBarLabel}
          </SvgText>
        </G>
      </Svg>

      <View style={styles.caption}>
        <View style={styles.captionDot} />
        <Text style={styles.captionText}>
          {features.length} monitored zones · schematic geometry, not survey-grade
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radii.lg, overflow: 'hidden', backgroundColor: palette.ink },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.canvasAlt,
    borderRadius: radii.lg,
  },
  placeholderText: { ...typography.caption, color: palette.textMuted },
  caption: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: 'rgba(11,31,42,0.86)',
  },
  captionDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: palette.cyan },
  captionText: {
    ...typography.caption,
    fontSize: 10.5,
    color: palette.textOnDarkMuted,
    flex: 1,
  },
});
