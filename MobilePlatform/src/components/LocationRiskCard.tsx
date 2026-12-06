import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/src/components/ui/Icon';
import { Button, RiskBadge } from '@/src/components/ui/primitives';
import { InlineError, Skeleton } from '@/src/components/ui/states';
import type { DeviceLocation, DeviceLocationStatus } from '@/src/hooks/useDeviceLocation';
import { useLanguage, useT } from '@/src/i18n';
import { palette, radii, riskColors, spacing, typography } from '@/src/theme/tokens';
import type { RiskLevelKey } from '@/src/theme/tokens';
import type { RiskCheckResponse } from '@/src/types/domain';
import { formatNumber, localizedText } from '@/src/utils/localized';

function recommendationList(
  value: RiskCheckResponse['safetyRecommendations'],
  language: 'en' | 'hi'
): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'object') {
    const scoped = (value as { en?: string[]; hi?: string[] })[language];
    if (Array.isArray(scoped) && scoped.length) return scoped;
    const fallback = (value as { en?: string[] }).en;
    if (Array.isArray(fallback)) return fallback;
    return [];
  }
  const text = localizedText(value, language);
  return text ? [text] : [];
}

export function LocationRiskCard({
  coords,
  status,
  onRequest,
  data,
  isPending,
  isError,
  onRetry,
}: {
  coords: DeviceLocation | null;
  status: DeviceLocationStatus;
  onRequest: () => void;
  data?: RiskCheckResponse;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  const t = useT();
  const language = useLanguage();

  const assessment = data?.riskAssessment;
  const level = (assessment?.zone?.riskLevel ?? assessment?.riskLevel ?? 'stable') as RiskLevelKey;
  const insideZone = assessment?.isInRiskZone === true;
  const zoneName = localizedText(assessment?.zone?.zoneName, language);
  const nearest = assessment?.nearestRiskZone;
  const recommendations = recommendationList(data?.safetyRecommendations, language);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.headIcon}>
          <Icon name="crosshair" size={19} color={palette.teal} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title}>{t('risk.checkTitle')}</Text>
          <Text style={styles.hint}>{t('risk.checkHint')}</Text>
        </View>
      </View>

      {!coords ? (
        <>
          <Button
            label={status === 'locating' ? t('risk.checking') : t('risk.check')}
            icon="pin"
            onPress={onRequest}
            loading={status === 'locating'}
            style={styles.action}
          />
          {status === 'denied' ? <Text style={styles.warn}>{t('risk.permissionDenied')}</Text> : null}
          {status === 'error' ? <Text style={styles.warn}>{t('risk.gpsFailed')}</Text> : null}
        </>
      ) : isPending ? (
        <View style={styles.loading}>
          <Skeleton height={20} width="55%" />
          <View style={styles.gap} />
          <Skeleton height={14} width="85%" />
          <View style={styles.gap} />
          <Skeleton height={14} width="70%" />
        </View>
      ) : isError ? (
        <InlineError message="The zone assessment could not be loaded." onRetry={onRetry} />
      ) : (
        <LocationResult
          assessment={assessment}
          level={level}
          insideZone={insideZone}
          zoneName={zoneName}
          nearest={nearest}
          recommendations={recommendations}
          safeZone={data?.nearestSafeZone}
          coords={coords}
          onRequest={onRequest}
          locating={status === 'locating'}
        />
      )}
    </View>
  );
}

function LocationResult({
  assessment,
  level,
  insideZone,
  zoneName,
  nearest,
  recommendations,
  safeZone,
  coords,
  onRequest,
  locating,
}: {
  assessment: RiskCheckResponse['riskAssessment'] | undefined;
  level: RiskLevelKey;
  insideZone: boolean;
  zoneName: string;
  nearest: RiskCheckResponse['riskAssessment']['nearestRiskZone'];
  recommendations: string[];
  safeZone: RiskCheckResponse['nearestSafeZone'];
  coords: DeviceLocation;
  onRequest: () => void;
  locating: boolean;
}) {
  const t = useT();
  const language = useLanguage();
  const subsidence = assessment?.subsidenceData;
  const period =
    subsidence?.measurementPeriod?.start && subsidence?.measurementPeriod?.end
      ? `${subsidence.measurementPeriod.start.slice(0, 4)}–${subsidence.measurementPeriod.end.slice(0, 4)}`
      : null;

  return (
    <>
      <View style={styles.resultHead}>
        <RiskBadge level={level} label={level} />
        <Text style={styles.resultState}>
          {insideZone ? t('risk.insideZone') : t('risk.outsideZone')}
        </Text>
      </View>

      {insideZone && zoneName ? <Text style={styles.zoneName}>{zoneName}</Text> : null}

      {assessment?.riskDescription ? (
        <Text style={styles.description}>
          {localizedText(assessment.riskDescription, language)}
        </Text>
      ) : null}

      {assessment?.subsidenceData ? (
        <View style={styles.metrics}>
          <Metric
            label={t('risk.avgRate')}
            value={`${formatNumber(assessment.subsidenceData.averageRate, 1)} ${t('common.mmPerYear')}`}
          />
          <Metric
            label={t('risk.maxRate')}
            value={`${formatNumber(assessment.subsidenceData.maxRate, 1)} ${t('common.mmPerYear')}`}
          />
          <Metric
            label={t('risk.cumulative')}
            value={`${formatNumber(assessment.subsidenceData.cumulativeDisplacement, 1)} mm`}
          />
        </View>
      ) : null}

      {subsidence?.dataSource ? (
        <View style={styles.provenance}>
          <Icon name="pulse" size={13} color={palette.textFaint} />
          <Text style={styles.provenanceText}>
            {subsidence.dataSource}
            {period ? ` · ${period}` : ''}
          </Text>
        </View>
      ) : null}

      {nearest ? (
        <View style={styles.nearest}>
          <View
            style={[
              styles.nearestDot,
              { backgroundColor: riskColors[nearest.riskLevel] ?? palette.textFaint },
            ]}
          />
          <View style={styles.flex}>
            <Text style={styles.nearestLabel}>{t('risk.nearestZone')}</Text>
            <Text style={styles.nearestName} numberOfLines={2}>
              {localizedText(nearest.zoneName, language)}
            </Text>
          </View>
          <Text style={styles.nearestDistance}>
            {formatNumber(nearest.distance, 1)} {nearest.unit ?? t('common.km')}
          </Text>
        </View>
      ) : null}

      {safeZone?.name ? (
        <View style={styles.safeZone}>
          <Icon name="shield" size={15} color={palette.success} />
          <View style={styles.flex}>
            <Text style={styles.safeZoneLabel}>Nearest safe area</Text>
            <Text style={styles.safeZoneName} numberOfLines={2}>
              {localizedText(safeZone.name, language)}
            </Text>
          </View>
          {typeof safeZone.distance === 'number' ? (
            <Text style={styles.safeZoneDistance}>
              {formatNumber(safeZone.distance, 1)} {safeZone.unit ?? t('common.km')}
            </Text>
          ) : null}
        </View>
      ) : null}

      {recommendations.length > 0 ? (
        <View style={styles.reco}>
          <Text style={styles.recoLabel}>{t('risk.recommendations')}</Text>
          {recommendations.map((item, index) => (
            <View key={`${index}-${item.slice(0, 12)}`} style={styles.recoRow}>
              <View style={styles.recoBullet} />
              <Text style={styles.recoText}>{item}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {t('risk.yourPosition')}: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
          {coords.accuracy ? ` · ±${Math.round(coords.accuracy)} m` : ''}
        </Text>
        <Button
          label={t('risk.refresh')}
          variant="ghost"
          fullWidth={false}
          icon="refresh"
          onPress={onRequest}
          loading={locating}
        />
      </View>
    </>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}


const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.line,
    padding: spacing.lg,
    marginTop: spacing.lg,
  },
  flex: { flex: 1 },
  gap: { height: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  headIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    backgroundColor: palette.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...typography.subheading, color: palette.ink },
  hint: { ...typography.caption, color: palette.textMuted, marginTop: 2 },
  action: { marginTop: spacing.lg },
  warn: {
    ...typography.caption,
    color: palette.warning,
    backgroundColor: palette.warningSoft,
    borderRadius: radii.sm,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  loading: { marginTop: spacing.lg },

  resultHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  resultState: { ...typography.caption, color: palette.textMuted, flex: 1 },
  zoneName: { ...typography.heading, color: palette.ink, marginTop: spacing.sm },
  description: { ...typography.body, color: palette.inkMuted, marginTop: spacing.sm },

  metrics: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
  metric: { flex: 1 },
  metricValue: { ...typography.bodyStrong, color: palette.ink, fontSize: 14 },
  metricLabel: { ...typography.caption, fontSize: 10.5, color: palette.textMuted, marginTop: 2 },

  nearest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: palette.canvas,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  nearestDot: { width: 8, height: 8, borderRadius: 4 },
  nearestLabel: { ...typography.micro, fontSize: 9.5, color: palette.textFaint },
  nearestName: { ...typography.caption, fontWeight: '600', color: palette.ink, marginTop: 2 },
  nearestDistance: { ...typography.caption, fontWeight: '700', color: palette.inkMuted },

  provenance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: spacing.sm,
  },
  provenanceText: { ...typography.caption, fontSize: 10.5, color: palette.textFaint, flex: 1 },

  safeZone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: palette.successSoft,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  safeZoneLabel: { ...typography.micro, fontSize: 9.5, color: palette.success },
  safeZoneName: { ...typography.caption, fontWeight: '600', color: palette.ink, marginTop: 2 },
  safeZoneDistance: { ...typography.caption, fontWeight: '700', color: palette.success },

  reco: { marginTop: spacing.lg },
  recoLabel: { ...typography.micro, fontSize: 9.5, color: palette.textFaint, marginBottom: spacing.sm },
  recoRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: 6 },
  recoBullet: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: palette.teal,
    marginTop: 7,
  },
  recoText: { ...typography.caption, color: palette.inkMuted, flex: 1, lineHeight: 19 },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
  footerText: { ...typography.caption, fontSize: 10.5, color: palette.textFaint, flex: 1 },
});

