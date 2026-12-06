import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/src/components/ui/Icon';
import { PressableScale, Reveal } from '@/src/components/ui/Motion';
import {
  Card,
  Divider,
  KeyValueRow,
  Pill,
  ScreenHeader,
  SectionHeader,
} from '@/src/components/ui/primitives';
import { useSubscriptionStatus } from '@/src/hooks/useJhariaWatch';
import { useLanguage, useT } from '@/src/i18n';
import { useAuthStore } from '@/src/stores/authStore';
import { useSettingsStore } from '@/src/stores/settingsStore';
import type { Language } from '@/src/stores/settingsStore';
import { layout, palette, radii, spacing, typography } from '@/src/theme/tokens';
import { localizedText } from '@/src/utils/localized';

const languages: { key: Language; label: string }[] = [
  { key: 'en', label: 'English' },
  { key: 'hi', label: 'हिन्दी' },
];

export default function ProfileScreen() {
  const t = useT();
  const language = useLanguage();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const currentLanguage = useSettingsStore((state) => state.language);
  const setLanguage = useSettingsStore((state) => state.setLanguage);
  const statusQuery = useSubscriptionStatus(Boolean(user));

  if (!user) return null;

  const initial = (user.name ?? 'J').trim().charAt(0).toUpperCase();
  const version = Constants.expoConfig?.version ?? '1.2.0';
  const subscription = statusQuery.data?.subscription;
  const planName = subscription ? localizedText(subscription.planName, language) : 'Community';
  const occupationLabel = user.occupation ? t(`occupation.${user.occupation}` as never) : null;

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader eyebrow={t('profile.account')} title={t('profile.title')} />

        <Reveal>
          <View style={styles.identity}>
            {user.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initial}</Text>
              </View>
            )}
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.role}>
              {occupationLabel ?? (user.role === 'admin' ? 'Administrator' : 'Community member')}
              {user.organization ? ` · ${user.organization}` : ''}
            </Text>

            <PressableScale
              onPress={() => router.push('/edit-profile')}
              style={styles.editButton}
              accessibilityLabel={t('profile.edit')}>
              <Icon name="edit" size={15} color={palette.forest} />
              <Text style={styles.editLabel}>{t('profile.edit')}</Text>
            </PressableScale>
          </View>
        </Reveal>

        <Reveal delay={70}>
          <PressableScale onPress={() => router.push('/pro')} style={styles.planCard}>
            <View style={styles.planIcon}>
              <Icon name="award" size={19} color={palette.cream} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.planEyebrow}>{t('profile.plan')}</Text>
              <Text style={styles.planName}>{planName}</Text>
              {subscription?.expiresAt && subscription.isPro ? (
                <Text style={styles.planMeta}>
                  {t('pro.activeUntil')}{' '}
                  {new Date(subscription.expiresAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </Text>
              ) : (
                <Text style={styles.planMeta}>{t('home.proHint')}</Text>
              )}
            </View>
            <View style={styles.planCta}>
              <Text style={styles.planCtaLabel}>{t('profile.managePlan')}</Text>
            </View>
          </PressableScale>
        </Reveal>
        <SectionHeader title={t('profile.personal')} />
        <Card>
          <KeyValueRow label={t('profile.email')} value={user.email} />
          <Divider />
          <KeyValueRow label={t('profile.phone')} value={user.phone || t('common.unavailable')} />
          <Divider />
          <KeyValueRow
            label={t('profile.area')}
            value={
              [user.addressDetails?.area, user.addressDetails?.street]
                .filter(Boolean)
                .join(', ') || t('common.unavailable')
            }
          />
          <Divider />
          <KeyValueRow
            label={t('profile.organization')}
            value={user.organization || t('common.unavailable')}
          />
        </Card>

        <SectionHeader title={t('profile.language')} />
        <View style={styles.languageRow}>
          {languages.map((item) => {
            const active = currentLanguage === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => void setLanguage(item.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.languageChip, active && styles.languageChipActive]}>
                <Text style={[styles.languageLabel, active && styles.languageLabelActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <SectionHeader title={t('profile.account')} />
        <Card padded={false}>
          <PressableScale
            onPress={() => router.push('/change-password')}
            style={styles.actionRow}
            accessibilityLabel={t('profile.changePassword')}>
            <View style={styles.actionIcon}>
              <Icon name="lock" size={18} color={palette.teal} />
            </View>
            <Text style={styles.actionLabel}>{t('profile.changePassword')}</Text>
            <Icon name="chevronRight" size={18} color={palette.textFaint} />
          </PressableScale>
          <Divider />
          <PressableScale
            onPress={() => router.push('/news')}
            style={styles.actionRow}
            accessibilityLabel={t('news.title')}>
            <View style={styles.actionIcon}>
              <Icon name="news" size={18} color={palette.teal} />
            </View>
            <Text style={styles.actionLabel}>{t('news.title')}</Text>
            <Icon name="chevronRight" size={18} color={palette.textFaint} />
          </PressableScale>
        </Card>

        <SectionHeader title={t('profile.about')} />
        <Card>
          <View style={styles.aboutRow}>
            <View style={styles.actionIcon}>
              <Icon name="shield" size={19} color={palette.teal} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.aboutTitle}>JhariaWatch</Text>
              <Text style={styles.aboutText}>
                Land-subsidence monitoring for the Jharia Coalfield, by CHAKRAVEGA TECHNOLOGIES
                PRIVATE LIMITED.
              </Text>
            </View>
          </View>
          <Divider style={styles.aboutDivider} />
          <KeyValueRow label={t('profile.version')} value={version} />
        </Card>

        <Text style={styles.limitation}>{t('home.limitation')}</Text>

        <View style={styles.statusRow}>
          <Pill label={planName} tone={subscription?.isPro ? 'success' : 'neutral'} />
        </View>

        <PressableScale onPress={() => void logout()} style={styles.signOut}>
          <Icon name="logout" size={18} color={palette.danger} />
          <Text style={styles.signOutLabel}>{t('profile.signOut')}</Text>
        </PressableScale>

      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.md,
    paddingBottom: layout.tabBarClearance,
  },
  identity: { alignItems: 'center', marginBottom: spacing.xl },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: palette.forest,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: palette.tealSoft,
  },
  avatarImage: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: palette.tealSoft,
  },
  avatarText: { color: palette.white, fontSize: 30, fontWeight: '800' },
  name: { ...typography.title, color: palette.ink, marginTop: spacing.md },
  role: { ...typography.caption, color: palette.textMuted, marginTop: 2, textAlign: 'center' },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: palette.tealSoft,
  },
  editLabel: { ...typography.caption, fontWeight: '700', color: palette.forest },

  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: palette.forest,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.sm,
  },
  planIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planEyebrow: { ...typography.micro, fontSize: 9.5, color: '#B9D3B7' },
  planName: { ...typography.subheading, color: palette.cream },
  planMeta: { ...typography.caption, fontSize: 11, color: '#C9DCC9', marginTop: 2, lineHeight: 15 },
  planCta: {
    backgroundColor: palette.cream,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
  },
  planCtaLabel: { ...typography.caption, fontSize: 11, fontWeight: '700', color: palette.forestDeep },

  languageRow: { flexDirection: 'row', gap: spacing.sm },
  languageChip: {
    paddingHorizontal: spacing.xl,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.lineStrong,
    backgroundColor: palette.surface,
  },
  languageChipActive: { backgroundColor: palette.teal, borderColor: palette.teal },
  languageLabel: { ...typography.caption, fontWeight: '600', color: palette.textMuted },
  languageLabelActive: { color: palette.white },

  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    minHeight: layout.minTouchTarget + 12,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: palette.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { ...typography.bodyStrong, color: palette.ink, flex: 1 },

  aboutRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  aboutTitle: { ...typography.bodyStrong, color: palette.ink },
  aboutText: { ...typography.caption, color: palette.textMuted, marginTop: 3, lineHeight: 17 },
  aboutDivider: { marginVertical: spacing.md },
  limitation: {
    ...typography.caption,
    fontSize: 11.5,
    lineHeight: 17,
    color: palette.textFaint,
    marginTop: spacing.xl,
  },
  statusRow: { marginTop: spacing.lg, alignItems: 'flex-start' },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
  },
  signOutLabel: { ...typography.bodyStrong, color: palette.danger },
});

