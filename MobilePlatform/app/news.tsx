import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/src/components/ui/Icon';
import { PressableScale, Reveal } from '@/src/components/ui/Motion';
import { Pill } from '@/src/components/ui/primitives';
import { InlineError } from '@/src/components/ui/states';
import { useNews } from '@/src/hooks/useJhariaWatch';
import { useT } from '@/src/i18n';
import { layout, palette, radii, spacing, typography } from '@/src/theme/tokens';
import type { NewsItem } from '@/src/types/api';

const heroPhoto = require('../assets/images/photo-opencast.jpg');
const firePhoto = require('../assets/images/photo-coal-fire.jpg');
const villagePhoto = require('../assets/images/photo-village.jpg');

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
  if (minutes < 60) return `${Math.max(minutes, 1)} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d`;
  return `${Math.round(days / 30)} mo`;
}

export default function NewsScreen() {
  const t = useT();
  const newsQuery = useNews(20);
  const [opening, setOpening] = useState<string | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);

  const items = newsQuery.data?.items ?? [];

  const open = async (item: NewsItem) => {
    if (!item.url) return;
    setOpenError(null);
    setOpening(item.id);
    try {
      await WebBrowser.openBrowserAsync(item.url, { toolbarColor: palette.forest });
    } catch {
      setOpenError(t('news.openFailed'));
    } finally {
      setOpening(null);
    }
  };

  return (
    <SafeAreaView style={styles.page} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <PressableScale
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityLabel={t('common.back')}>
          <Icon name="chevronLeft" size={22} color={palette.ink} />
        </PressableScale>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>{t('news.eyebrow')}</Text>
          <Text style={styles.title}>{t('news.title')}</Text>
        </View>
        {newsQuery.isFetching && !newsQuery.isRefetching ? (
          <ActivityIndicator color={palette.teal} />
        ) : null}
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={newsQuery.isRefetching}
            onRefresh={() => void newsQuery.refetch()}
            tintColor={palette.teal}
            colors={[palette.teal]}
          />
        }
        ListHeaderComponent={
          <View>
            <Text style={styles.subtitle}>{t('news.subtitle')}</Text>
            {openError ? <InlineError message={openError} onRetry={() => setOpenError(null)} /> : null}
            {newsQuery.isError ? (
              <InlineError
                message="News feed is unavailable right now."
                onRetry={() => void newsQuery.refetch()}
              />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          newsQuery.isPending ? (
            <View style={styles.loading}>
              <ActivityIndicator color={palette.teal} />
              <Text style={styles.loadingText}>{t('common.loading')}</Text>
            </View>
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Icon name="news" size={26} color={palette.teal} />
              </View>
              <Text style={styles.emptyTitle}>{t('news.empty')}</Text>
              <Text style={styles.emptyHint}>{t('news.emptyHint')}</Text>
            </View>
          )
        }
        renderItem={({ item, index }) => {
          const age = relativeTime(item.publishedAt);
          const categoryKey = `news.cat.${item.category}` as const;
          return (
            <Reveal delay={Math.min(index, 6) * 60}>
              <PressableScale
                onPress={() => void open(item)}
                style={styles.card}
                accessibilityLabel={item.title}>
                <Image
                  source={newsPhotos[item.category] ?? heroPhoto}
                  style={styles.cardImage}
                  resizeMode="cover"
                />
                <View style={styles.cardBody}>
                  <View style={styles.cardTopRow}>
                    <Pill label={t(categoryKey)} tone={item.category === 'fire' ? 'danger' : 'teal'} />
                    {age ? <Text style={styles.cardAge}>{age}</Text> : null}
                  </View>
                  <Text style={styles.cardTitle} numberOfLines={3}>
                    {item.title}
                  </Text>
                  <View style={styles.cardFooter}>
                    <Text style={styles.cardSource} numberOfLines={1}>
                      {item.source}
                    </Text>
                    {opening === item.id ? (
                      <ActivityIndicator size="small" color={palette.teal} />
                    ) : (
                      <View style={styles.readRow}>
                        <Text style={styles.readLabel}>{t('news.readOn')}</Text>
                        <Icon name="chevronRight" size={15} color={palette.teal} />
                      </View>
                    )}
                  </View>
                </View>
              </PressableScale>
            </Reveal>
          );
        }}
        ListFooterComponent={
          newsQuery.data?.cached ? <Text style={styles.cached}>{t('news.cached')}</Text> : undefined
        }
      />
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
  },
  headerText: { flex: 1 },
  eyebrow: { ...typography.micro, fontSize: 10, color: palette.leaf },
  title: { ...typography.title, color: palette.ink },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
  },
  subtitle: {
    ...typography.caption,
    color: palette.textMuted,
    lineHeight: 19,
    marginBottom: spacing.sm,
  },
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: palette.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.line,
    overflow: 'hidden',
    padding: spacing.md,
  },
  cardImage: { width: 84, height: 84, borderRadius: radii.sm },
  cardBody: { flex: 1, gap: 4 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardAge: { ...typography.caption, fontSize: 11, color: palette.textFaint },
  cardTitle: { ...typography.caption, fontWeight: '700', color: palette.ink, lineHeight: 18 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    gap: spacing.sm,
  },
  cardSource: { ...typography.caption, fontSize: 11, color: palette.textFaint, flex: 1 },
  readRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  readLabel: { ...typography.caption, fontSize: 11.5, fontWeight: '700', color: palette.teal },
  loading: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl },
  loadingText: { ...typography.caption, color: palette.textMuted },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.huge },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: palette.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { ...typography.subheading, color: palette.ink },
  emptyHint: { ...typography.caption, color: palette.textMuted, textAlign: 'center' },
  cached: {
    ...typography.caption,
    fontSize: 11,
    color: palette.textFaint,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});

