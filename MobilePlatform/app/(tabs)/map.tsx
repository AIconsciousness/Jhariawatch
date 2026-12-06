import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LocationRiskCard } from '@/src/components/LocationRiskCard';
import { SubsidenceTrendChart } from '@/src/components/SubsidenceTrendChart';
import { ZoneMap } from '@/src/components/ZoneMap';
import type { MapFocus } from '@/src/components/ZoneMap';
import { Icon } from '@/src/components/ui/Icon';
import {
  Card,
  KeyValueRow,
  Pill,
  RiskBadge,
  ScreenHeader,
  SectionHeader,
} from '@/src/components/ui/primitives';
import { EmptyState, InlineError, LoadingBlock } from '@/src/components/ui/states';
import { useDeviceLocation } from '@/src/hooks/useDeviceLocation';
import { useRiskCheck, useRiskZones, useZoneHistory } from '@/src/hooks/useJhariaWatch';
import { useLanguage, useT } from '@/src/i18n';
import { layout, palette, radii, riskColors, spacing, typography } from '@/src/theme/tokens';
import type { RiskLevelKey } from '@/src/theme/tokens';
import { nearestZone } from '@/src/utils/geo';
import { formatNumber, localizedText } from '@/src/utils/localized';

const legendLevels: RiskLevelKey[] = ['critical', 'high', 'moderate', 'low', 'stable'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Seasonal shape used only for the modelled projection fallback. */
const SEASONAL = [1.15, 1.2, 1.05, 1.25, 0.8, 0.7, 0.65, 0.7, 0.85, 1.1, 1.2, 1.15];

function monthLabels(count: number) {
  const now = new Date();
  const labels: string[] = [];
  for (let index = count - 1; index >= 0; index -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    labels.push(`${MONTHS[date.getMonth()]} ${String(date.getFullYear()).slice(2)}`);
  }
  return labels;
}

export default function MapScreen() {
  const t = useT();
  const language = useLanguage();
  const params = useLocalSearchParams<{ zone?: string; focus?: string }>();

  const zonesQuery = useRiskZones();
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(params.zone ?? null);
  const [focus, setFocus] = useState<MapFocus>(params.focus === 'me' ? 'me' : 'region');

  const { coords, status: locationStatus, request: requestLocation } = useDeviceLocation();
  const riskCheck = useRiskCheck(coords);
  const historyQuery = useZoneHistory(selectedZoneId);

  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const detailY = useRef(0);
  const autoSelected = useRef(false);

  const features = zonesQuery.data?.features ?? [];
  const selected = features.find((item) => item.properties.zoneId === selectedZoneId) ?? null;

  // Keep the screen in sync when it is opened from another screen, e.g. the
  // home cards push `?zone=...` or `?focus=me` while this tab may already exist.
  useEffect(() => {
    if (params.zone) setSelectedZoneId(String(params.zone));
  }, [params.zone]);

  useEffect(() => {
    if (params.focus === 'me') {
      setFocus('me');
      void requestLocation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.focus]);

  useEffect(() => {
    if (autoSelected.current || !coords || features.length === 0) return;
    const nearest = nearestZone(features, coords);
    if (nearest) {
      setSelectedZoneId(nearest.zoneId);
      autoSelected.current = true;
    }
  }, [coords, features]);

  const nearestDistance = useMemo(() => {
    if (!coords || features.length === 0) return null;
    return nearestZone(features, coords);
  }, [coords, features]);

  const trend = useMemo(() => {
    const records = historyQuery.data ?? [];
    const measured = records
      .filter((record) => typeof record.subsidence?.rate === 'number')
      .map((record) => {
        const date = new Date(record.processingDate);
        return {
          label: `${MONTHS[date.getMonth()]} ${String(date.getFullYear()).slice(2)}`,
          value: record.subsidence?.rate ?? 0,
        };
      })
      .reverse();

    if (measured.length >= 2) return { points: measured, modelled: false };

    const rate = selected?.properties.subsidenceRate ?? 0;
    const labels = monthLabels(12);
    return {
      points: labels.map((label, index) => ({
        label,
        value: Math.round(rate * SEASONAL[index] * 10) / 10,
      })),
      modelled: true,
    };
  }, [historyQuery.data, selected]);

  const selectZone = (zoneId: string) => {
    setSelectedZoneId(zoneId);
    if (detailY.current > 0) {
      scrollRef.current?.scrollTo({ y: Math.max(detailY.current - 20, 0), animated: true });
    }
  };

  const showMyArea = () => {
    setFocus('me');
    if (!coords) void requestLocation();
  };

  const insideSelectedZone =
    !!selected && riskCheck.data?.riskAssessment?.zone?.zoneId === selected.properties.zoneId;

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <ScreenHeader
          eyebrow={t('home.eyebrow')}
          title={t('map.title')}
          subtitle={t('map.subtitle')}
          right={<Pill label={`${features.length} zones`} tone="teal" />}
        />

        <LocationRiskCard
          coords={coords}
          status={locationStatus}
          onRequest={() => void requestLocation()}
          data={riskCheck.data}
          isPending={riskCheck.isPending && !!coords}
          isError={riskCheck.isError}
          onRetry={() => void riskCheck.refetch()}
        />

        {zonesQuery.isPending ? (
          <LoadingBlock label={t('common.loading')} />
        ) : zonesQuery.isError ? (
          <InlineError
            message="Zone geometry could not be loaded from the backend."
            onRetry={() => void zonesQuery.refetch()}
          />
        ) : features.length === 0 ? (
          <Card>
            <EmptyState icon="map" title={t('alerts.none')} message={t('map.selectZone')} />
          </Card>
        ) : (
          <>
            <View style={styles.mapHeader}>
              <Text style={styles.mapHint}>{t('map.selectZone')}</Text>
              <View style={styles.focusRow}>
                <FocusChip
                  label={t('map.wholeField')}
                  active={focus === 'region'}
                  onPress={() => setFocus('region')}
                />
                <FocusChip label={t('map.myArea')} active={focus === 'me'} onPress={showMyArea} />
              </View>
            </View>

            <ZoneMap
              features={features}
              selectedZoneId={selectedZoneId}
              userLocation={coords}
              focus={focus}
              accuracy={coords?.accuracy}
              onSelect={selectZone}
              height={400}
            />

            <View style={styles.legend}>
              {legendLevels.map((level) => (
                <View key={level} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: riskColors[level] }]} />
                  <Text style={styles.legendLabel}>{level}</Text>
                </View>
              ))}
            </View>

            {!coords ? (
              <Pressable style={styles.locateRow} onPress={showMyArea}>
                <Icon name="crosshair" size={16} color={palette.teal} />
                <Text style={styles.locateText}>{t('map.locate')}</Text>
              </Pressable>
            ) : nearestDistance ? (
              <View style={styles.locateRow}>
                <Icon name="pin" size={16} color={palette.teal} />
                <Text style={styles.locateText}>
                  {t('risk.nearestZone')} · {formatNumber(nearestDistance.distanceKm, 1)}{' '}
                  {t('common.km')} {t('risk.distanceAway')}
                </Text>
              </View>
            ) : null}
          </>
        )}

        <View
          onLayout={(event) => {
            detailY.current = event.nativeEvent.layout.y;
          }}>
          {selected ? (
            <View style={styles.detailCard}>
              <View style={styles.detailHeader}>
                <View style={styles.flex}>
                  <Text style={styles.detailEyebrow}>{t('map.detailsFor')}</Text>
                  <Text style={styles.detailTitle}>
                    {localizedText(selected.properties.zoneName, language)}
                  </Text>
                </View>
                <RiskBadge
                  level={selected.properties.riskLevel}
                  label={selected.properties.riskLevel}
                />
              </View>

              {insideSelectedZone ? (
                <View style={styles.insideBanner}>
                  <Icon name="crosshair" size={15} color={palette.tealDeep} />
                  <Text style={styles.insideText}>{t('map.insideZoneBanner')}</Text>
                </View>
              ) : null}

              <View style={styles.detailMetrics}>
                <DetailMetric
                  label={t('map.reportedRate')}
                  value={`${formatNumber(selected.properties.subsidenceRate, 1)} ${t('common.mmPerYear')}`}
                />
                <DetailMetric
                  label={t('map.affectedArea')}
                  value={`${formatNumber(selected.properties.affectedArea, 2)} ${t('map.sqm')}`}
                />
                <DetailMetric
                  label={t('map.population')}
                  value={formatNumber(selected.properties.estimatedPopulation, 0)}
                />
              </View>

              <View style={styles.detailRows}>
                <KeyValueRow
                  label={t('map.riskScore')}
                  value={formatNumber(selected.properties.riskScore, 0)}
                />
                {selected.properties.cumulativeDisplacement !== undefined ? (
                  <KeyValueRow
                    label="Cumulative displacement"
                    value={`${formatNumber(selected.properties.cumulativeDisplacement, 1)} mm`}
                  />
                ) : null}
                <KeyValueRow label="Zone ID" value={selected.properties.zoneId} />
              </View>

              {selected.properties.description ? (
                <Text style={styles.detailDescription}>
                  {localizedText(selected.properties.description, language)}
                </Text>
              ) : null}

              <SubsidenceTrendChart
                title={t('map.trendTitle')}
                points={trend.points}
                color={riskColors[selected.properties.riskLevel] ?? palette.leaf}
                caption={trend.modelled ? t('map.trendModelled') : t('map.trendMeasured')}
              />
            </View>
          ) : (
            <Text style={styles.hint}>{t('map.selectZone')}</Text>
          )}
        </View>

        <SectionHeader title={t('alerts.title')} hint={`${features.length} zones`} />

        <View style={styles.list}>
          {[...features]
            .sort(
              (a, b) => (b.properties.subsidenceRate ?? 0) - (a.properties.subsidenceRate ?? 0)
            )
            .map((feature) => {
              const properties = feature.properties;
              const isActive = properties.zoneId === selectedZoneId;
              return (
                <Pressable
                  key={properties.zoneId}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  onPress={() => selectZone(properties.zoneId)}
                  style={({ pressed }) => [
                    styles.listRow,
                    isActive && styles.listRowActive,
                    pressed && styles.listRowPressed,
                  ]}>
                  <View
                    style={[
                      styles.levelBar,
                      { backgroundColor: riskColors[properties.riskLevel] ?? palette.textFaint },
                    ]}
                  />
                  <View style={styles.flex}>
                    <Text style={styles.listName} numberOfLines={2}>
                      {localizedText(properties.zoneName, language)}
                    </Text>
                    <Text style={styles.listMeta}>
                      {formatNumber(properties.subsidenceRate, 1)} {t('common.mmPerYear')}
                    </Text>
                  </View>
                  <RiskBadge level={properties.riskLevel} label={properties.riskLevel} compact />
                  <Icon name="chevronRight" size={18} color={palette.textFaint} />
                </Pressable>
              );
            })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function FocusChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function DetailMetric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailMetric}>
      <Text style={styles.detailMetricValue}>{value}</Text>
      <Text style={styles.detailMetricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.md,
    paddingBottom: layout.tabBarClearance,
  },
  flex: { flex: 1 },

  mapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  mapHint: { ...typography.caption, color: palette.textFaint, flex: 1 },
  focusRow: { flexDirection: 'row', gap: spacing.xs + 2 },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.lineStrong,
    backgroundColor: palette.surface,
  },
  chipActive: { backgroundColor: palette.teal, borderColor: palette.teal },
  chipLabel: { ...typography.caption, fontSize: 11, fontWeight: '700', color: palette.textMuted },
  chipLabelActive: { color: palette.white },

  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: {
    ...typography.caption,
    fontSize: 11,
    color: palette.textMuted,
    textTransform: 'capitalize',
  },

  locateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    backgroundColor: palette.tealSoft,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  locateText: { ...typography.caption, color: palette.tealDeep, fontWeight: '600', flex: 1 },

  detailCard: {
    marginTop: spacing.lg,
    backgroundColor: palette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.line,
    borderLeftWidth: 4,
    borderLeftColor: palette.teal,
    padding: spacing.lg,
  },
  detailHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  detailEyebrow: { ...typography.micro, fontSize: 9.5, color: palette.teal, marginBottom: 3 },
  detailTitle: { ...typography.subheading, color: palette.ink, fontSize: 17 },
  insideBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: palette.tealSoft,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.md,
  },
  insideText: { ...typography.caption, color: palette.tealDeep, fontWeight: '700' },
  detailMetrics: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
  detailMetric: { flex: 1 },
  detailMetricValue: { ...typography.bodyStrong, color: palette.ink },
  detailMetricLabel: {
    ...typography.caption,
    fontSize: 10.5,
    color: palette.textMuted,
    marginTop: 2,
  },
  detailRows: { marginTop: spacing.sm },
  detailDescription: {
    ...typography.caption,
    color: palette.textMuted,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
  hint: {
    ...typography.caption,
    color: palette.textFaint,
    marginTop: spacing.lg,
    textAlign: 'center',
  },

  list: {
    backgroundColor: palette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.line,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingRight: spacing.lg,
    paddingVertical: spacing.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
    minHeight: layout.minTouchTarget + 20,
  },
  listRowActive: { backgroundColor: palette.tealSoft },
  listRowPressed: { backgroundColor: palette.canvasAlt },
  levelBar: { width: 4, alignSelf: 'stretch', marginLeft: 0 },
  listName: { ...typography.bodyStrong, color: palette.ink, paddingLeft: spacing.md },
  listMeta: {
    ...typography.caption,
    color: palette.textMuted,
    marginTop: 2,
    paddingLeft: spacing.md,
  },
});
