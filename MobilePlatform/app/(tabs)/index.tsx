import { router } from 'expo-router';
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '@/src/components/ui/BrandMark';
import { Icon } from '@/src/components/ui/Icon';
import type { IconName } from '@/src/components/ui/Icon';
import { LiveDot, PressableScale, Reveal } from '@/src/components/ui/Motion';
import { Card, Divider, Pill, RiskBadge, SectionHeader } from '@/src/components/ui/primitives';
import { InlineError, LoadingBlock } from '@/src/components/ui/states';
import { useAlerts, useNews, useRiskStatistics, useRiskZones } from '@/src/hooks/useJhariaWatch';
import { useLanguage, useT } from '@/src/i18n';
import { useAuthStore } from '@/src/stores/authStore';
import { elevation, layout, palette, radii, spacing, typography } from '@/src/theme/tokens';
import type { NewsItem } from '@/src/types/api';
import { formatNumber, localizedText } from '@/src/utils/localized';

const heroPhoto = require('../../assets/images/photo-opencast.jpg');
const firePhoto = require('../../assets/images/photo-coal-fire.jpg');
const villagePhoto = require('../../assets/images/photo-village.jpg');

const newsPhotos: Record<string, number> = {
  fire: firePhoto,
  subsidence: heroPhoto,
  rehabilitation: villagePhoto,
  policy: villagePhoto,
  coalfield: heroPhoto,
};

function relativeTime(iso: string | null): string | null {
  if (!iso) return null;
  const diff = Date.now() - Date.parse(iso);
  if (Number.isNaN(diff)) return null;
  const minutes = Math.round(diff / 60000);
  if (minutes < 60) return `${Math.max(minutes, 1)}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d`;
  return `${Math.round(days / 30)}mo`;
}

export default function HomeScreen() {
  const t = useT();
  const language = useLanguage();
  const { width } = useWindowDimensions();
  const user = useAuthStore((state) => state.user);
  const statsQuery = useRiskStatistics();
  const zonesQuery = useRiskZones();
  const alertsQuery = useAlerts();
  const newsQuery = useNews(4);

  if (!user) return null;

  const refreshing =
    statsQuery.isRefetching ||
    zonesQuery.isRefetching ||
    alertsQuery.isRefetching ||
    newsQuery.isRefetching;

  const refresh = () => {
    void statsQuery.refetch();
    void zonesQuery.refetch();
    void alertsQuery.refetch();
    void newsQuery.refetch();
  };

  const stats = statsQuery.data;
  const features = zonesQuery.data?.features ?? [];
  const latestAlert = alertsQuery.data?.alerts?.[0];
  const news = (newsQuery.data?.items ?? []).slice(0, 4);

  const topZones = [...features]
    .sort((a, b) => (b.properties.subsidenceRate ?? 0) - (a.properties.subsidenceRate ?? 0))
    .slice(0, 3);

  const firstName = user.name?.split(' ')[0] ?? t('home.greeting');
  const initial = (user.name ?? 'J').trim().charAt(0).toUpperCase();
  const newsCardWidth = Math.min(width - layout.screenPadding * 2 - spacing.xxl, 260);

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={palette.teal}
            colors={[palette.teal]}
          />
        }>
        <Reveal>
          <View style={styles.topRow}>
            <BrandMark size={38} tone="dark" />
            <View style={styles.topText}>
              <Text style={styles.eyebrow}>{t('home.eyebrow')}</Text>
              <Text style={styles.greeting} numberOfLines={1}>
                {t('home.greeting')}, {firstName}
              </Text>
            </View>
            <PressableScale
              accessibilityLabel={t('profile.title')}
              onPress={() => router.push('/(tabs)/profile')}
              style={styles.avatarWrap}>
              {user.avatar ? (
                <Image source={{ uri: user.avatar }} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{initial}</Text>
                </View>
              )}
            </PressableScale>
          </View>
        </Reveal>
        <Reveal delay={70}>
          <PressableScale style={styles.heroPress} onPress={() => router.push('/map')}>
            <View style={styles.hero}>
              <Image source={heroPhoto} style={styles.heroImage} resizeMode="cover" />
              <View style={styles.heroScrim} />

              <View style={styles.heroTop}>
                <View style={styles.heroStatus}>
                  <LiveDot />
                  <Text style={styles.heroStatusText}>{t('home.status')}</Text>
                </View>
                <Text style={styles.heroMeta}>
                  {stats ? `${stats.totalZones} zones` : 'â€”'}
                </Text>
              </View>

              <View style={styles.heroValueBlock}>
                <Text style={styles.heroLabel}>{t('home.maxRate')}</Text>
                <View style={styles.heroValueRow}>
                  <Text style={styles.heroValue}>
                    {stats ? formatNumber(stats.maxSubsidenceRate, 1) : 'â€”'}
                  </Text>
                  <Text style={styles.heroUnit}>{t('common.mmPerYear')}</Text>
                </View>
              </View>

              <View style={styles.heroFooter}>
                <HeroStat
                  label={t('home.criticalZones')}
                  value={stats ? formatNumber(stats.byRiskLevel.critical, 0) : 'â€”'}
                />
                <View style={styles.heroDivider} />
                <HeroStat
                  label={t('home.avgSubsidence')}
                  value={stats ? formatNumber(stats.avgSubsidenceRate, 1) : 'â€”'}
                />
                <View style={styles.heroDivider} />
                <HeroStat
                  label={t('home.peopleAtRisk')}
                  value={stats ? formatNumber(stats.totalPopulationAtRisk, 0) : 'â€”'}
                />
              </View>
            </View>
          </PressableScale>
        </Reveal>
        <Reveal delay={130}>
          {latestAlert ? (
            <PressableScale
              onPress={() => router.push('/(tabs)/alerts')}
              style={[
                styles.alertBanner,
                latestAlert.severity === 'critical' && styles.alertBannerCritical,
              ]}>
              <View style={styles.alertIcon}>
                <Icon name="alert" size={19} color={palette.white} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.alertLabel}>{t('home.activeAlert')}</Text>
                <Text style={styles.alertTitle} numberOfLines={2}>
                  {localizedText(latestAlert.title, language)}
                </Text>
              </View>
              <Icon name="chevronRight" size={20} color={palette.textMuted} />
            </PressableScale>
          ) : (
            <View style={styles.clearBanner}>
              <View style={styles.clearIcon}>
                <Icon name="shield" size={19} color={palette.success} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.clearTitle}>{t('home.areaClear')}</Text>
                <Text style={styles.clearHint}>{t('home.areaClearHint')}</Text>
              </View>
            </View>
          )}
        </Reveal>

        <SectionHeader title={t('home.quickActions')} />

        <Reveal delay={170}>
          <View style={styles.quickGrid}>
            <QuickAction
              icon="crosshair"
              label={t('home.checkRisk')}
              onPress={() => router.push({ pathname: '/map', params: { focus: 'me' } })}
            />
            <QuickAction
              icon="camera"
              label={t('home.reportDamage')}
              onPress={() => router.push('/(tabs)/report')}
            />
            <QuickAction
              icon="map"
              label={t('home.openMap')}
              onPress={() => router.push('/map')}
            />
            <QuickAction
              icon="news"
              label={t('news.title')}
              onPress={() => router.push('/news')}
            />
          </View>
        </Reveal>

        {statsQuery.isError ? (
          <View style={styles.gapXl}>
            <InlineError message="Regional statistics are unavailable." onRetry={refresh} />
          </View>
        ) : null}

        <SectionHeader
          title={t('home.movingZones')}
          action={
            <Text style={styles.linkText} onPress={() => router.push('/map')}>
              {t('common.viewAll')}
            </Text>
          }
        />

        {zonesQuery.isPending ? (
          <LoadingBlock label={t('common.loading')} />
        ) : topZones.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>{t('map.selectZone')}</Text>
          </Card>
        ) : (
          <Card padded={false}>
            {topZones.map((feature, index) => {
              const properties = feature.properties;
              return (
                <View key={properties.zoneId}>
                  {index > 0 ? <Divider /> : null}
                  <PressableScale
                    onPress={() =>
                      router.push({ pathname: '/map', params: { zone: properties.zoneId } })
                    }
                    style={styles.zoneRow}>
                    <View style={styles.zoneRowText}>
                      <Text style={styles.zoneName} numberOfLines={2}>
                        {localizedText(properties.zoneName, language)}
                      </Text>
                      <Text style={styles.zoneMeta}>
                        {formatNumber(properties.subsidenceRate, 1)} {t('common.mmPerYear')}
                      </Text>
                    </View>
                    <RiskBadge
                      level={properties.riskLevel}
                      label={properties.riskLevel}
                      compact
                    />
                    <Icon name="chevronRight" size={18} color={palette.textFaint} />
                  </PressableScale>
                </View>
              );
            })}
          </Card>
        )}
        <SectionHeader
          title={t('home.newsTitle')}
          action={
            <Text style={styles.linkText} onPress={() => router.push('/news')}>
              {t('common.viewAll')}
            </Text>
          }
        />

        {newsQuery.isPending ? (
          <LoadingBlock label={t('common.loading')} />
        ) : news.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>{t('news.emptyHint')}</Text>
          </Card>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.newsRow}>
            {news.map((item, index) => (
              <Reveal key={item.id} delay={70 * index}>
                <NewsCard item={item} width={newsCardWidth} />
              </Reveal>
            ))}
          </ScrollView>
        )}

        <Reveal delay={110}>
          <PressableScale onPress={() => router.push('/pro')} style={styles.proCard}>
            <View style={styles.proIcon}>
              <Icon name="award" size={21} color={palette.cream} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.proTitle}>{t('home.proTitle')}</Text>
              <Text style={styles.proHint} numberOfLines={3}>
                {t('home.proHint')}
              </Text>
            </View>
            <View style={styles.proCta}>
              <Text style={styles.proCtaLabel}>{t('home.proCta')}</Text>
            </View>
          </PressableScale>
        </Reveal>

        <View style={styles.limitation}>
          <Icon name="info" size={16} color={palette.textFaint} />
          <Text style={styles.limitationText}>{t('home.limitation')}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.heroStat}>
      <Text style={styles.heroStatValue}>{value}</Text>
      <Text style={styles.heroStatLabel} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

function QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <PressableScale onPress={onPress} style={styles.quickTile} accessibilityLabel={label}>
      <View style={styles.quickIcon}>
        <Icon name={icon} size={20} color={palette.tealDeep} />
      </View>
      <Text style={styles.quickLabel} numberOfLines={2}>
        {label}
      </Text>
    </PressableScale>
  );
}

function NewsCard({ item, width }: { item: NewsItem; width: number }) {
  const t = useT();
  const photo = newsPhotos[item.category] ?? heroPhoto;
  const age = relativeTime(item.publishedAt);
  const categoryKey = `news.cat.${item.category}` as const;

  return (
    <PressableScale
      onPress={() => router.push('/news')}
      style={[styles.newsCard, { width }]}
      accessibilityLabel={item.title}>
      <View style={styles.newsImageWrap}>
        <Image source={photo} style={styles.newsImage} resizeMode="cover" />
        <View style={styles.newsTag}>
          <Pill label={t(categoryKey)} tone={item.category === 'fire' ? 'danger' : 'teal'} />
        </View>
      </View>
      <View style={styles.newsBody}>
        <Text style={styles.newsTitle} numberOfLines={3}>
          {item.title}
        </Text>
        <View style={styles.newsMetaRow}>
          <Text style={styles.newsSource} numberOfLines={1}>
            {item.source}
          </Text>
          {age ? <Text style={styles.newsAge}>{age}</Text> : null}
        </View>
      </View>
    </PressableScale>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: layout.tabBarClearance,
  },
  flex: { flex: 1 },
  gapXl: { marginTop: spacing.lg },

  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  topText: { flex: 1 },
  eyebrow: { ...typography.micro, fontSize: 10, color: palette.leaf },
  greeting: { ...typography.heading, color: palette.ink, marginTop: 1 },
  avatarWrap: { borderRadius: 26 },
  avatarImage: { width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: palette.surface },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: palette.forest,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: palette.surface,
  },
  avatarText: { color: palette.white, fontSize: 18, fontWeight: '800' },

  heroPress: { borderRadius: radii.xl },
  hero: {
    borderRadius: radii.xl,
    padding: spacing.xl,
    overflow: 'hidden',
    backgroundColor: palette.forestDeep,
    ...elevation.raised,
  },
  heroImage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.55 },
  heroScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(9,26,34,0.55)',
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(34,184,207,0.16)',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  heroStatusText: { ...typography.micro, fontSize: 9.5, color: '#8FE7DD' },
  heroMeta: { ...typography.caption, fontSize: 11.5, color: palette.textOnDarkMuted },
  heroValueBlock: { marginTop: spacing.xl },
  heroLabel: {
    ...typography.micro,
    fontSize: 10,
    color: palette.textOnDarkMuted,
    letterSpacing: 1.3,
  },
  heroValueRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 2 },
  heroValue: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: '800',
    color: palette.textOnDark,
    letterSpacing: -1.4,
  },
  heroUnit: { ...typography.bodyStrong, color: '#8FE7DD', marginBottom: 8 },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.16)',
  },
  heroDivider: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.16)' },
  heroStat: { flex: 1, alignItems: 'center' },
  heroStatValue: { ...typography.subheading, color: palette.textOnDark, fontSize: 17 },
  heroStatLabel: {
    ...typography.caption,
    fontSize: 10,
    color: palette.textOnDarkMuted,
    textAlign: 'center',
    marginTop: 2,
  },

  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: palette.warningSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#F3DCB4',
    padding: spacing.md + 2,
    marginTop: spacing.lg,
  },
  alertBannerCritical: { backgroundColor: palette.dangerSoft, borderColor: '#F7C9C4' },
  alertIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.warning,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertLabel: { ...typography.micro, fontSize: 9.5, color: palette.warning },
  alertTitle: { ...typography.bodyStrong, color: palette.ink, marginTop: 2 },

  clearBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: palette.successSoft,
    borderRadius: radii.md,
    padding: spacing.md + 2,
    marginTop: spacing.lg,
  },
  clearIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#D3EDE1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearTitle: { ...typography.bodyStrong, color: palette.ink },
  clearHint: { ...typography.caption, color: palette.textMuted, marginTop: 2 },
  quickGrid: { flexDirection: 'row', gap: spacing.sm + 2 },
  quickTile: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs + 2,
    backgroundColor: palette.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.line,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    ...elevation.card,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: palette.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    ...typography.caption,
    fontSize: 11.5,
    lineHeight: 15,
    color: palette.ink,
    textAlign: 'center',
    fontWeight: '600',
  },

  linkText: { ...typography.caption, color: palette.teal, fontWeight: '700' },
  emptyText: { ...typography.caption, color: palette.textMuted },

  zoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    minHeight: layout.minTouchTarget + 12,
  },
  zoneRowText: { flex: 1 },
  zoneName: { ...typography.bodyStrong, color: palette.ink },
  zoneMeta: { ...typography.caption, color: palette.textMuted, marginTop: 2 },

  newsRow: { gap: spacing.md, paddingRight: spacing.lg },
  newsCard: {
    backgroundColor: palette.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.line,
    overflow: 'hidden',
    ...elevation.card,
  },
  newsImageWrap: { height: 106 },
  newsImage: { width: '100%', height: '100%' },
  newsTag: { position: 'absolute', top: spacing.sm, left: spacing.sm },
  newsBody: { padding: spacing.md },
  newsTitle: { ...typography.caption, fontWeight: '700', color: palette.ink, lineHeight: 18 },
  newsMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  newsSource: { ...typography.caption, fontSize: 11, color: palette.textFaint, flex: 1 },
  newsAge: { ...typography.caption, fontSize: 11, color: palette.textFaint },

  proCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xxl,
    backgroundColor: palette.forest,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...elevation.card,
  },
  proIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  proTitle: { ...typography.subheading, color: palette.cream },
  proHint: { ...typography.caption, fontSize: 11.5, lineHeight: 16, color: '#C9DCC9', marginTop: 2 },
  proCta: {
    backgroundColor: palette.cream,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  proCtaLabel: { ...typography.caption, fontSize: 11.5, fontWeight: '700', color: palette.forestDeep },

  limitation: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xxl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
  limitationText: {
    ...typography.caption,
    fontSize: 11.5,
    lineHeight: 17,
    color: palette.textFaint,
    flex: 1,
  },
});
