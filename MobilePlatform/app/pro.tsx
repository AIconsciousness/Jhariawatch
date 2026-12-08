import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/src/components/ui/Icon';
import { PressableScale, Reveal } from '@/src/components/ui/Motion';
import { Button, Card, Divider, Pill } from '@/src/components/ui/primitives';
import { LoadingBlock } from '@/src/components/ui/states';
import { env } from '@/src/config/env';
import { useInvoices, usePlanCatalog, useSubscriptionStatus } from '@/src/hooks/useJhariaWatch';
import { useLanguage, useT } from '@/src/i18n';
import { api, getApiErrorMessage } from '@/src/services/api';
import { useAuthStore } from '@/src/stores/authStore';
import { layout, palette, radii, spacing, typography } from '@/src/theme/tokens';
import type { ApiResponse, CheckoutSession, Invoice, PlanCatalogEntry, PlanId } from '@/src/types/api';
import { localizedText } from '@/src/utils/localized';

type Period = 'monthly' | 'yearly';

export default function ProScreen() {
  const t = useT();
  const language = useLanguage();
  const user = useAuthStore((state) => state.user);
  const catalogQuery = usePlanCatalog();
  const statusQuery = useSubscriptionStatus(Boolean(user));
  const invoicesQuery = useInvoices(Boolean(user));
  const [period, setPeriod] = useState<Period>('monthly');
  const [busyPlan, setBusyPlan] = useState<PlanId | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [emailing, setEmailing] = useState(false);

  const subscription = statusQuery.data?.subscription;
  const configured = statusQuery.data?.configured ?? catalogQuery.data?.configured ?? false;
  const plans = catalogQuery.data?.plans ?? [];
  const invoices = invoicesQuery.data?.invoices ?? [];

  const startCheckout = async (plan: PlanCatalogEntry) => {
    setError(null);
    setMessage(null);
    setBusyPlan(plan.id);
    try {
      const response = await api.post<ApiResponse<CheckoutSession>>('/subscription/checkout', {
        plan: plan.id,
        period,
      });
      const session = response.data.data;
      if (!session?.shortUrl) throw new Error('Payment link missing');

      await WebBrowser.openBrowserAsync(session.shortUrl, { toolbarColor: palette.forest });
      setMessage(t('pro.pending'));
      await confirmPayment(session.paymentLinkId);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, t('pro.notConfigured')));
    } finally {
      setBusyPlan(null);
    }
  };

  const confirmPayment = async (paymentLinkId?: string) => {
    setError(null);
    try {
      const response = await api.post<ApiResponse<{ invoice?: Invoice }>>('/subscription/verify', {
        paymentLinkId,
      });
      if (!response.data.success) throw new Error('not paid');
      const invoiceNo = response.data.data?.invoice?.invoiceNo;
      setMessage(invoiceNo ? `${t('pro.success')} · ${invoiceNo}` : t('pro.success'));
      await Promise.all([statusQuery.refetch(), invoicesQuery.refetch()]);
    } catch (verifyError) {
      setError(getApiErrorMessage(verifyError, t('pro.pending')));
    }
  };

  /** Opens the printable invoice on the website (signed link — no login needed). */
  const openReceipt = async (invoice: Invoice) => {
    const url =
      invoice.receiptUrl ||
      (invoice.invoiceNo ? `${env.webUrl}/receipt/${encodeURIComponent(invoice.invoiceNo)}` : '');
    if (!url) return;
    setError(null);
    try {
      await WebBrowser.openBrowserAsync(url, { toolbarColor: palette.forest });
    } catch {
      setError(t('pro.receiptFailed'));
    }
  };

  const sendDigest = async () => {
    setError(null);
    setMessage(null);
    setEmailing(true);
    try {
      const response = await api.post<ApiResponse<{ sent: boolean; email: string }>>(
        '/subscription/digest'
      );
      if (!response.data.success) throw new Error('digest failed');
      setMessage(`${t('pro.emailSent')} · ${response.data.data?.email ?? ''}`);
    } catch (digestError) {
      setError(getApiErrorMessage(digestError, t('pro.proOnly')));
    } finally {
      setEmailing(false);
    }
  };

  const cancelPlan = () => {
    Alert.alert(t('pro.cancelPlan'), t('pro.cancelConfirm'), [
      { text: t('common.back'), style: 'cancel' },
      {
        text: t('pro.cancelPlan'),
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await api.post('/subscription/cancel');
              setMessage(t('pro.cancelled'));
              await statusQuery.refetch();
            } catch (cancelError) {
              setError(getApiErrorMessage(cancelError, t('profile.saveFailed')));
            }
          })();
        },
      },
    ]);
  };

  const activePlanName = subscription
    ? localizedText(subscription.planName, language)
    : t('pro.monthly');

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
          <Text style={styles.eyebrow}>{t('pro.eyebrow')}</Text>
          <Text style={styles.title}>{t('pro.title')}</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Reveal>
          <View style={styles.hero}>
            <View style={styles.heroTop}>
              <View style={styles.heroBadge}>
                <Icon name="award" size={16} color={palette.cream} />
                <Text style={styles.heroBadgeText}>{t('pro.currentPlan')}</Text>
              </View>
              {subscription?.isPro ? <Pill label={activePlanName} tone="success" /> : null}
            </View>
            <Text style={styles.heroPlan}>{activePlanName}</Text>
            <Text style={styles.heroSubtitle}>{t('pro.subtitle')}</Text>
            {subscription?.isPro && subscription.expiresAt ? (
              <Text style={styles.heroMeta}>
                {t('pro.activeUntil')}{' '}
                {new Date(subscription.expiresAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </Text>
            ) : null}
          </View>
        </Reveal>

        <View style={styles.periodRow}>
          {(['monthly', 'yearly'] as Period[]).map((option) => {
            const active = period === option;
            return (
              <PressableScale
                key={option}
                onPress={() => setPeriod(option)}
                style={[styles.periodChip, active && styles.periodChipActive]}>
                <Text style={[styles.periodText, active && styles.periodTextActive]}>
                  {option === 'monthly' ? t('pro.monthly') : t('pro.yearly')}
                </Text>
                {option === 'yearly' ? (
                  <View style={styles.saveTag}>
                    <Text style={styles.saveTagText}>{t('pro.yearlySave')}</Text>
                  </View>
                ) : null}
              </PressableScale>
            );
          })}
        </View>

        {!configured ? (
          <View style={styles.notice}>
            <Icon name="info" size={16} color={palette.warning} />
            <Text style={styles.noticeText}>{t('pro.notConfigured')}</Text>
          </View>
        ) : null}

        {message ? (
          <View style={styles.successBox}>
            <Icon name="check" size={15} color={palette.success} />
            <Text style={styles.successText}>{message}</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorBox}>
            <Icon name="alert" size={15} color={palette.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
        {catalogQuery.isPending ? (
          <LoadingBlock label={t('common.loading')} />
        ) : (
          plans.map((plan, index) => {
            const isCurrent = (subscription?.plan ?? 'free') === plan.id;
            const price = plan.price[period];
            return (
              <Reveal key={plan.id} delay={60 * index}>
                <View style={[styles.planCard, plan.id !== 'free' && styles.planCardPaid]}>
                  <View style={styles.planTop}>
                    <View style={styles.flex}>
                      <Text style={styles.planName}>{localizedText(plan.name, language)}</Text>
                      <Text style={styles.planTagline}>{localizedText(plan.tagline, language)}</Text>
                    </View>
                    <View style={styles.priceBlock}>
                      <Text style={styles.priceValue}>{price === 0 ? '₹0' : `₹${price}`}</Text>
                      <Text style={styles.priceUnit}>
                        {price === 0
                          ? ''
                          : period === 'monthly'
                            ? t('pro.perMonth')
                            : t('pro.perYear')}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.audience}>
                    <Text style={styles.audienceLabel}>{t('pro.bestFor')}: </Text>
                    {localizedText(plan.audience, language)}
                  </Text>

                  <Divider style={styles.planDivider} />

                  {plan.features.map((feature) => (
                    <View key={feature.en} style={styles.featureRow}>
                      <Icon name="check" size={14} color={palette.teal} />
                      <Text style={styles.featureText}>{localizedText(feature, language)}</Text>
                    </View>
                  ))}

                  {plan.id === 'free' ? (
                    <View style={styles.currentRow}>
                      <Icon name="check" size={15} color={palette.success} />
                      <Text style={styles.currentText}>{t('pro.currentPlan')}</Text>
                    </View>
                  ) : (
                    <Button
                      label={isCurrent ? t('pro.currentPlan') : t('pro.choose')}
                      onPress={() => void startCheckout(plan)}
                      loading={busyPlan === plan.id}
                      disabled={isCurrent}
                      icon="lock"
                      style={styles.planButton}
                    />
                  )}
                </View>
              </Reveal>
            );
          })
        )}
        <Card style={styles.emailCard}>
          <View style={styles.emailRow}>
            <View style={styles.emailIcon}>
              <Icon name="mail" size={18} color={palette.teal} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.emailTitle}>{t('pro.emailReport')}</Text>
              <Text style={styles.emailHint}>{t('pro.emailReportHint')}</Text>
            </View>
          </View>
          <Button
            label={t('pro.emailReport')}
            variant="secondary"
            onPress={() => void sendDigest()}
            loading={emailing}
            style={styles.emailButton}
          />
          {subscription?.isPro ? (
            <Text style={styles.cancelLink} onPress={cancelPlan}>
              {t('pro.cancelPlan')}
            </Text>
          ) : (
            <Text style={styles.cancelLinkMuted}>{t('pro.proOnly')}</Text>
          )}
        </Card>

        <Card style={styles.receiptCard}>
          <View style={styles.emailRow}>
            <View style={styles.emailIcon}>
              <Icon name="receipt" size={18} color={palette.teal} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.emailTitle}>{t('pro.receipts')}</Text>
              <Text style={styles.emailHint}>{t('pro.receiptsHint')}</Text>
            </View>
          </View>
          {invoices.length === 0 ? (
            <Text style={styles.cancelLinkMuted}>{t('pro.noReceipts')}</Text>
          ) : (
            invoices.slice(0, 4).map((invoice) => (
              <PressableScale
                key={invoice.invoiceNo || invoice.paymentId || String(invoice.paidAt)}
                onPress={() => void openReceipt(invoice)}
                style={styles.receiptRow}
                accessibilityLabel={`${t('pro.viewReceipt')} ${invoice.invoiceNo ?? ''}`}>
                <View style={styles.flex}>
                  <Text style={styles.receiptNo}>{invoice.invoiceNo ?? '—'}</Text>
                  <Text style={styles.receiptMeta}>
                    {localizedText(invoice.planName, language)} ·{' '}
                    {invoice.paidAt
                      ? new Date(invoice.paidAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      : '—'}
                  </Text>
                </View>
                <Text style={styles.receiptAmount}>{`\u20B9${invoice.amount}`}</Text>
                <Icon name="chevronRight" size={16} color={palette.textFaint} />
              </PressableScale>
            ))
          )}
        </Card>

        <Text style={styles.faqTitle}>{t('pro.faqTitle')}</Text>
        <Card>
          <FaqRow text={t('pro.faqCancel')} />
          <Divider style={styles.faqDivider} />
          <FaqRow text={t('pro.faqInvoice')} />
          <Divider style={styles.faqDivider} />
          <FaqRow text={t('pro.faqData')} />
        </Card>

        <Text style={styles.support}>{t('pro.support')}</Text>

      </ScrollView>

    </SafeAreaView>
  );
}

function FaqRow({ text }: { text: string }) {
  return (
    <View style={styles.faqRow}>
      <Icon name="info" size={15} color={palette.textFaint} />
      <Text style={styles.faqText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  flex: { flex: 1 },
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
    paddingBottom: spacing.huge,
    gap: spacing.md,
  },

  hero: {
    backgroundColor: palette.forest,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroBadge: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  heroBadgeText: { ...typography.micro, fontSize: 9.5, color: '#B9D3B7' },
  heroPlan: { ...typography.title, color: palette.cream, marginTop: spacing.xs },
  heroSubtitle: { ...typography.caption, color: '#C9DCC9', lineHeight: 18 },
  heroMeta: { ...typography.caption, fontSize: 11.5, color: '#A9C4A6', marginTop: 2 },

  periodRow: { flexDirection: 'row', gap: spacing.sm },
  periodChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.lineStrong,
    backgroundColor: palette.surface,
  },
  periodChipActive: { backgroundColor: palette.teal, borderColor: palette.teal },
  periodText: { ...typography.caption, fontWeight: '700', color: palette.textMuted },
  periodTextActive: { color: palette.white },
  saveTag: {
    backgroundColor: palette.cream,
    borderRadius: radii.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  saveTagText: { fontSize: 9.5, fontWeight: '800', color: palette.forestDeep },

  notice: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: palette.warningSoft,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: '#F3DCB4',
    padding: spacing.md,
  },
  noticeText: { ...typography.caption, fontSize: 11.5, color: palette.warning, flex: 1, lineHeight: 17 },

  successBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    backgroundColor: palette.successSoft,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  successText: { ...typography.caption, fontSize: 11.5, color: palette.success, flex: 1 },
  errorBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    backgroundColor: palette.dangerSoft,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  errorText: { ...typography.caption, fontSize: 11.5, color: palette.danger, flex: 1 },

  planCard: {
    backgroundColor: palette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.line,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  planCardPaid: { borderColor: palette.lineStrong },
  planTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  planName: { ...typography.heading, color: palette.ink },
  planTagline: { ...typography.caption, fontSize: 11.5, color: palette.textMuted },
  priceBlock: { alignItems: 'flex-end' },
  priceValue: { ...typography.title, fontSize: 24, color: palette.ink },
  priceUnit: { ...typography.caption, fontSize: 11, color: palette.textFaint },
  audience: { ...typography.caption, fontSize: 11.5, color: palette.textMuted, lineHeight: 17 },
  audienceLabel: { fontWeight: '700', color: palette.ink },
  planDivider: { marginVertical: spacing.sm },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingVertical: 3 },
  featureText: { ...typography.caption, fontSize: 12, color: palette.ink, flex: 1, lineHeight: 17 },
  currentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  currentText: { ...typography.caption, fontWeight: '700', color: palette.success },
  planButton: { marginTop: spacing.md },

  emailCard: { marginTop: spacing.md, gap: spacing.md },
  emailRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  emailIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emailTitle: { ...typography.bodyStrong, color: palette.ink },
  emailHint: { ...typography.caption, fontSize: 11.5, color: palette.textMuted, lineHeight: 17 },
  emailButton: {},
  cancelLink: { ...typography.caption, fontSize: 12, color: palette.danger, textAlign: 'center' },
  cancelLinkMuted: { ...typography.caption, fontSize: 11.5, color: palette.textFaint, textAlign: 'center' },

  receiptCard: { gap: spacing.md },
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
  receiptNo: { ...typography.caption, fontWeight: '700', color: palette.ink },
  receiptMeta: { ...typography.caption, fontSize: 11, color: palette.textMuted },
  receiptAmount: { ...typography.caption, fontWeight: '800', color: palette.ink },

  faqTitle: { ...typography.heading, color: palette.ink, marginTop: spacing.lg },
  faqRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', paddingVertical: 4 },
  faqText: { ...typography.caption, fontSize: 12, color: palette.textMuted, flex: 1, lineHeight: 18 },
  faqDivider: { marginVertical: spacing.xs },
  support: {
    ...typography.caption,
    fontSize: 11.5,
    color: palette.textFaint,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
});

