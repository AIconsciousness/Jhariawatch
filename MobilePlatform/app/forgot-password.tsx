import { Link, router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthHero } from '@/src/components/AuthHero';
import { Field } from '@/src/components/ui/Field';
import { Icon } from '@/src/components/ui/Icon';
import { Button } from '@/src/components/ui/primitives';
import { useT } from '@/src/i18n';
import { useAuthStore } from '@/src/stores/authStore';
import { layout, palette, radii, spacing, typography } from '@/src/theme/tokens';

const heroImage = require('../assets/images/photo-coal-fire.jpg');

type Step = 'request' | 'verify' | 'done';

export default function ForgotPasswordScreen() {
  const t = useT();
  const requestPasswordReset = useAuthStore((state) => state.requestPasswordReset);
  const resetPassword = useAuthStore((state) => state.resetPassword);
  const resetBusy = useAuthStore((state) => state.resetBusy);
  const resetError = useAuthStore((state) => state.resetError);

  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const normalizedEmail = email.trim().toLowerCase();

  const sendCode = async () => {
    setNotice(null);
    if (!normalizedEmail.includes('@')) {
      setNotice('Enter the email registered with JhariaWatch.');
      return;
    }
    const sent = await requestPasswordReset({ email: normalizedEmail });
    if (sent) setStep('verify');
  };

  const submitReset = async () => {
    setNotice(null);
    if (otp.trim().length !== 6) {
      setNotice('Enter the six-digit code from the email.');
      return;
    }
    if (password.length < 6) {
      setNotice(t('reset.shortPassword'));
      return;
    }
    if (password !== confirm) {
      setNotice(t('reset.mismatch'));
      return;
    }
    const done = await resetPassword({
      email: normalizedEmail,
      otp: otp.trim(),
      newPassword: password,
    });
    if (done) setStep('done');
  };

  const message = notice || resetError;

  return (
    <SafeAreaView style={styles.page} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <AuthHero
            image={heroImage}
            eyebrow={t('reset.eyebrow')}
            title={t('reset.title')}
            subtitle={t('reset.heroText')}
            compact
          />

          <View style={styles.sheet}>
            <View style={styles.sheetAccent} />

            {step === 'request' ? (
              <>
                <Text style={styles.formTitle}>{t('auth.email')}</Text>
                <Text style={styles.formSubtitle}>{t('auth.signInSubtitle')}</Text>

                <Field
                  label={t('auth.email')}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@example.com"
                  keyboardType="email-address"
                />

                {message ? <ErrorNote message={message} /> : null}

                <Button
                  label={t('reset.emailStep')}
                  icon="pulse"
                  onPress={() => void sendCode()}
                  loading={resetBusy}
                />
              </>
            ) : null}

            {step === 'verify' ? (
              <>
                <View style={styles.infoBox}>
                  <Icon name="check" size={16} color={palette.success} />
                  <Text style={styles.infoText}>{t('reset.sent')}</Text>
                </View>

                <Field
                  label={t('reset.codeLabel')}
                  value={otp}
                  onChangeText={setOtp}
                  placeholder="000000"
                  keyboardType="number-pad"
                  maxLength={6}
                />
                <Field
                  label={t('reset.newPassword')}
                  value={password}
                  onChangeText={setPassword}
                  placeholder={t('auth.passwordRule')}
                  secureTextEntry
                />
                <Field
                  label={t('reset.confirmPassword')}
                  value={confirm}
                  onChangeText={setConfirm}
                  placeholder={t('auth.passwordRule')}
                  secureTextEntry
                />

                {message ? <ErrorNote message={message} /> : null}

                <Button
                  label={t('reset.submit')}
                  onPress={() => void submitReset()}
                  loading={resetBusy}
                />

                <Pressable style={styles.resendRow} hitSlop={8} onPress={() => void sendCode()}>
                  <Icon name="refresh" size={14} color={palette.teal} />
                  <Text style={styles.resendText}>{t('reset.resend')}</Text>
                </Pressable>
              </>
            ) : null}

            {step === 'done' ? (
              <View style={styles.doneBlock}>
                <View style={styles.doneIcon}>
                  <Icon name="shield" size={26} color={palette.success} />
                </View>
                <Text style={styles.doneTitle}>{t('reset.success')}</Text>
                <Button
                  label={t('reset.backToLogin')}
                  onPress={() => router.replace('/login')}
                  style={styles.doneButton}
                />
              </View>
            ) : null}

            {step !== 'done' ? (
              <Link href="/login" asChild>
                <Pressable hitSlop={8}>
                  <Text style={styles.linkText}>{t('reset.backToLogin')}</Text>
                </Pressable>
              </Link>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ErrorNote({ message }: { message: string }) {
  return (
    <View style={styles.errorBox}>
      <Icon name="alert" size={16} color={palette.danger} />
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: spacing.xxl },

  sheet: {
    marginTop: -spacing.xxl,
    marginHorizontal: layout.screenPadding,
    backgroundColor: palette.surface,
    borderRadius: radii.xl,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    paddingTop: spacing.xl + spacing.xs,
    borderWidth: 1,
    borderColor: palette.line,
    overflow: 'hidden',
  },
  sheetAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: palette.leaf,
  },
  formTitle: { ...typography.heading, color: palette.ink, fontSize: 20 },
  formSubtitle: {
    ...typography.caption,
    color: palette.textMuted,
    marginTop: 3,
    marginBottom: spacing.lg,
  },

  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: palette.successSoft,
    borderRadius: radii.sm,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  infoText: { ...typography.caption, color: palette.success, flex: 1, lineHeight: 18 },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: palette.dangerSoft,
    borderRadius: radii.sm,
    borderLeftWidth: 3,
    borderLeftColor: palette.danger,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  errorText: { ...typography.caption, color: '#8C3A32', flex: 1 },

  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: spacing.lg,
  },
  resendText: { ...typography.caption, fontWeight: '700', color: palette.teal },

  doneBlock: { alignItems: 'center', paddingVertical: spacing.lg },
  doneIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: palette.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneTitle: {
    ...typography.subheading,
    color: palette.ink,
    textAlign: 'center',
    marginTop: spacing.md,
    lineHeight: 22,
  },
  doneButton: { marginTop: spacing.xl, alignSelf: 'stretch' },

  linkText: {
    ...typography.caption,
    fontWeight: '700',
    color: palette.teal,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
});
