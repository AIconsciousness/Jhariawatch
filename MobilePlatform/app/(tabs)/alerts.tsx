import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/src/components/ui/Icon';
import { Pill, ScreenHeader } from '@/src/components/ui/primitives';
import { EmptyState, InlineError, LoadingBlock } from '@/src/components/ui/states';
import { useAlerts } from '@/src/hooks/useJhariaWatch';
import { useLanguage, useT } from '@/src/i18n';
import { layout, palette, radii, spacing, typography } from '@/src/theme/tokens';
import { localizedText } from '@/src/utils/localized';

export default function AlertsScreen() {
  const t = useT();
  const language = useLanguage();
  const query = useAlerts();

  const alerts = query.data?.alerts ?? [];
  const severityTone = (severity: string) =>
    severity === 'critical' ? 'danger' : severity === 'warning' ? 'warning' : 'teal';

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader
          eyebrow={t('alerts.eyebrow')}
          title={t('alerts.title')}
          subtitle={`${query.data?.totalActive ?? 0} ${t('alerts.active')}`}
          right={
            <Pill
              label={query.isFetching ? 'Syncing' : 'Live'}
              tone={query.isFetching ? 'neutral' : 'teal'}
            />
          }
        />

        {query.isPending ? (
          <LoadingBlock label={t('common.loading')} />
        ) : query.isError ? (
          <InlineError
            message="Active alerts could not be loaded."
            onRetry={() => void query.refetch()}
          />
        ) : alerts.length === 0 ? (
          <EmptyState
            icon="shield"
            tone="success"
            title={t('alerts.none')}
            message={t('alerts.noneHint')}
          />
        ) : (
          alerts.map((alert) => (
            <View
              key={alert.alertId}
              style={[
                styles.card,
                alert.severity === 'critical' && styles.cardCritical,
              ]}>
              <View style={styles.cardTop}>
                <Pill label={alert.severity.toUpperCase()} tone={severityTone(alert.severity)} />
                {alert.validUntil ? (
                  <Text style={styles.validUntil}>
                    {t('alerts.validUntil')} {new Date(alert.validUntil).toLocaleDateString()}
                  </Text>
                ) : null}
              </View>

              <Text style={styles.title}>{localizedText(alert.title, language)}</Text>
              <Text style={styles.message}>{localizedText(alert.message, language)}</Text>

              {alert.evacuationAdvised ? (
                <View style={styles.evacuation}>
                  <Icon name="alert" size={15} color={palette.danger} />
                  <Text style={styles.evacuationText}>{t('alerts.evacuation')}</Text>
                </View>
              ) : null}

              {alert.instructions ? (
                <View style={styles.instructions}>
                  <Text style={styles.instructionsLabel}>{t('alerts.instructions')}</Text>
                  <Text style={styles.instructionsText}>
                    {localizedText(alert.instructions, language)}
                  </Text>
                </View>
              ) : null}
            </View>
          ))
        )}

        <Text style={styles.footer}>{t('home.limitation')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.md,
    paddingBottom: layout.tabBarClearance,
  },
  card: {
    backgroundColor: palette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.line,
    borderLeftWidth: 4,
    borderLeftColor: palette.warning,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardCritical: { borderLeftColor: palette.danger },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  validUntil: { ...typography.caption, fontSize: 11, color: palette.textFaint },
  title: { ...typography.subheading, color: palette.ink, fontSize: 17 },
  message: { ...typography.body, color: palette.textMuted, marginTop: spacing.sm },
  evacuation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    alignSelf: 'flex-start',
    backgroundColor: palette.dangerSoft,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    marginTop: spacing.md,
  },
  evacuationText: { ...typography.caption, fontWeight: '700', color: palette.danger },
  instructions: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
  instructionsLabel: { ...typography.micro, fontSize: 9.5, color: palette.textFaint },
  instructionsText: { ...typography.body, color: palette.ink, marginTop: spacing.xs },
  footer: {
    ...typography.caption,
    fontSize: 11.5,
    lineHeight: 17,
    color: palette.textFaint,
    marginTop: spacing.lg,
  },
});
