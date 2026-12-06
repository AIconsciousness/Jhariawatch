import { Link, Redirect, router } from 'expo-router';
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
import { GoogleSignInButton } from '@/src/components/ui/GoogleSignInButton';
import { Icon } from '@/src/components/ui/Icon';
import { Button } from '@/src/components/ui/primitives';
import { useT } from '@/src/i18n';
import { useGoogleSignIn } from '@/src/services/googleAuth';
import { useAuthStore } from '@/src/stores/authStore';
import { layout, palette, radii, spacing, typography } from '@/src/theme/tokens';

const heroImage = require('../assets/images/photo-village.jpg');

export default function RegisterScreen() {
  const t = useT();
  const user = useAuthStore((state) => state.user);
  const register = useAuthStore((state) => state.register);
  const loginWithGoogle = useAuthStore((state) => state.loginWithGoogle);
  const busy = useAuthStore((state) => state.busy);
  const storedError = useAuthStore((state) => state.error);
  const errorCode = useAuthStore((state) => state.errorCode);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [street, setStreet] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const google = useGoogleSignIn({
    onIdToken: (token) => {
      void (async () => {
        const signedIn = await loginWithGoogle(token);
        if (signedIn) router.replace('/(tabs)');
      })();
    },
    onError: (message) => setNotice(message),
  });

  if (user) return <Redirect href="/(tabs)" />;

  const submit = async () => {
    setNotice(null);
    if ([name, email, phone, area, street, password].some((value) => !value.trim())) {
      setNotice('Complete all required fields.');
      return;
    }
    if (password.length < 6) {
      setNotice(t('reset.shortPassword'));
      return;
    }

    const created = await register({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
      preferredLanguage: 'en',
      addressDetails: { area: area.trim(), street: street.trim() },
    });

    if (created) router.replace('/(tabs)');
  };

  const startGoogle = () => {
    setNotice(null);
    if (!google.configured) {
      setNotice(t('auth.googleUnavailable'));
      return;
    }
    void google.signIn();
  };

  const message = notice || storedError;
  const emailExists = !notice && errorCode === 'USER_EXISTS';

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
            eyebrow={t('auth.registerEyebrow')}
            title="JhariaWatch"
            subtitle={t('auth.registerHeroText')}
          />

          <View style={styles.sheet}>
            <View style={styles.sheetAccent} />

            <Text style={styles.formTitle}>{t('auth.registerTitle')}</Text>
            <Text style={styles.formSubtitle}>{t('auth.privacyNote')}</Text>

            <GoogleSignInButton
              label={t('auth.googleSignUp')}
              onPress={startGoogle}
              loading={google.busy}
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerLabel}>{t('auth.orDivider')}</Text>
              <View style={styles.dividerLine} />
            </View>

            <SectionLabel icon="user" label={t('auth.registerSectionIdentity')} />
            <Field
              label={t('auth.name')}
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              autoCapitalize="words"
            />
            <Field
              label={t('auth.email')}
              value={email}
              onChangeText={setEmail}
              placeholder="name@example.com"
              keyboardType="email-address"
            />
            <Field
              label={t('auth.phone')}
              value={phone}
              onChangeText={setPhone}
              placeholder="10-digit Indian mobile number"
              keyboardType="phone-pad"
              maxLength={10}
            />

            <SectionLabel icon="pin" label={t('auth.registerSectionAddress')} />
            <Field
              label={t('auth.area')}
              value={area}
              onChangeText={setArea}
              placeholder="e.g. Alkusa, Jharia"
              autoCapitalize="words"
            />
            <Field
              label={t('auth.street')}
              value={street}
              onChangeText={setStreet}
              placeholder="House or street details"
              autoCapitalize="words"
            />

            <Field
              label={t('auth.password')}
              value={password}
              onChangeText={setPassword}
              placeholder={t('auth.passwordRule')}
              secureTextEntry={!showPassword}
              hint={t('auth.passwordRule')}
              right={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  hitSlop={10}
                  onPress={() => setShowPassword((current) => !current)}>
                  <Icon
                    name={showPassword ? 'eyeOff' : 'eye'}
                    size={20}
                    color={palette.textMuted}
                  />
                </Pressable>
              }
            />
            <StrengthMeter password={password} />

            {message ? (
              emailExists ? (
                <View style={styles.existsBox}>
                  <View style={styles.existsHeader}>
                    <Icon name="alert" size={16} color={palette.warning} />
                    <Text style={styles.existsTitle}>{t('auth.emailExistsTitle')}</Text>
                  </View>
                  <Text style={styles.existsBody}>{message}</Text>
                  <View style={styles.existsActions}>
                    <Pressable
                      onPress={() => router.push('/login')}
                      accessibilityRole="button"
                      style={styles.existsPrimary}>
                      <Text style={styles.existsPrimaryLabel}>{t('auth.signInInstead')}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => router.push('/forgot-password')}
                      accessibilityRole="button"
                      style={styles.existsSecondary}>
                      <Text style={styles.existsSecondaryLabel}>{t('auth.resetInstead')}</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={styles.errorBox}>
                  <Icon name="alert" size={16} color={palette.danger} />
                  <Text style={styles.errorText}>{message}</Text>
                </View>
              )
            ) : null}

            <Button label={t('auth.createCta')} onPress={() => void submit()} loading={busy} />

            <Link href="/login" asChild>
              <Pressable hitSlop={8}>
                <Text style={styles.linkText}>{t('auth.haveAccount')}</Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function SectionLabel({ icon, label }: { icon: 'user' | 'pin'; label: string }) {
  return (
    <View style={styles.sectionLabel}>
      <Icon name={icon} size={14} color={palette.leaf} />
      <Text style={styles.sectionLabelText}>{label}</Text>
    </View>
  );
}

function StrengthMeter({ password }: { password: string }) {
  const score = passwordScore(password);
  const tones = [palette.lineStrong, palette.danger, palette.warning, palette.success];
  const labels = ['—', 'Weak', 'Fair', 'Strong'];

  return (
    <View style={styles.meterRow}>
      {[0, 1, 2].map((index) => (
        <View
          key={index}
          style={[
            styles.meterBar,
            { backgroundColor: index < score ? tones[score] : palette.line },
          ]}
        />
      ))}
      <Text style={[styles.meterLabel, { color: score > 0 ? tones[score] : palette.textFaint }]}>
        {labels[score]}
      </Text>
    </View>
  );
}

function passwordScore(password: string) {
  if (password.length < 6) return 0;
  const varied = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((pattern) =>
    pattern.test(password)
  ).length;
  if (password.length >= 10 && varied >= 3) return 3;
  if (password.length >= 8 || varied >= 2) return 2;
  return 1;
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
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: palette.line },
  dividerLabel: { ...typography.caption, fontSize: 11, color: palette.textFaint },

  sectionLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  sectionLabelText: {
    ...typography.micro,
    fontSize: 10,
    color: palette.leaf,
    letterSpacing: 1.1,
  },

  meterRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -spacing.sm },
  meterBar: { flex: 1, height: 4, borderRadius: 2 },
  meterLabel: { ...typography.caption, fontSize: 10.5, fontWeight: '700', minWidth: 44 },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: palette.dangerSoft,
    borderRadius: radii.sm,
    borderLeftWidth: 3,
    borderLeftColor: palette.danger,
    padding: spacing.md,
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  errorText: { ...typography.caption, color: '#8C3A32', flex: 1 },
  existsBox: {
    backgroundColor: palette.warningSoft,
    borderRadius: radii.sm,
    borderLeftWidth: 3,
    borderLeftColor: palette.warning,
    padding: spacing.md,
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  existsHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  existsTitle: { ...typography.bodyStrong, color: '#7A4A08', flex: 1 },
  existsBody: { ...typography.caption, color: '#8A5A18', lineHeight: 18 },
  existsActions: { flexDirection: 'row', gap: spacing.sm, marginTop: 2 },
  existsPrimary: {
    backgroundColor: palette.warning,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  existsPrimaryLabel: { ...typography.caption, fontSize: 12, fontWeight: '700', color: palette.white },
  existsSecondary: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: '#E0B77A',
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  existsSecondaryLabel: { ...typography.caption, fontSize: 12, fontWeight: '700', color: '#7A4A08' },
  linkText: {
    ...typography.caption,
    fontWeight: '700',
    color: palette.teal,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
});
