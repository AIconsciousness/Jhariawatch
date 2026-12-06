import { Link, Redirect, router } from 'expo-router';
import { useState } from 'react';
import {
  Image,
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
import { elevation, layout, palette, radii, spacing, typography } from '@/src/theme/tokens';

const heroImage = require('../assets/images/photo-mine-face.jpg');
const photoOpencast = require('../assets/images/photo-opencast.jpg');
const photoCoalFire = require('../assets/images/photo-coal-fire.jpg');
const photoVillage = require('../assets/images/photo-village.jpg');

export default function LoginScreen() {
  const t = useT();
  const user = useAuthStore((state) => state.user);
  const login = useAuthStore((state) => state.login);
  const loginWithGoogle = useAuthStore((state) => state.loginWithGoogle);
  const busy = useAuthStore((state) => state.busy);
  const storedError = useAuthStore((state) => state.error);

  const [email, setEmail] = useState('');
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
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setNotice('Email and password are required.');
      return;
    }
    const signedIn = await login({ email: normalizedEmail, password });
    if (signedIn) router.replace('/(tabs)');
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
            eyebrow={t('auth.signInEyebrow')}
            title="JhariaWatch"
            subtitle={t('auth.signInHeroText')}
            footer={
              <View style={styles.factRow}>
                <Fact icon="pulse" label="Sentinel-1 SAR" />
                <Fact icon="map" label="Jharia · Dhanbad" />
                <Fact icon="globe" label="EN · हिंदी" />
              </View>
            }
          />

          <View style={styles.sheet}>
            <View style={styles.sheetAccent} />

            <Text style={styles.formTitle}>{t('auth.signInTitle')}</Text>
            <Text style={styles.formSubtitle}>{t('auth.signInSubtitle')}</Text>

            <GoogleSignInButton
              label={t('auth.google')}
              onPress={startGoogle}
              loading={google.busy}
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerLabel}>{t('auth.orDivider')}</Text>
              <View style={styles.dividerLine} />
            </View>

            <Field
              label={t('auth.email')}
              value={email}
              onChangeText={setEmail}
              placeholder="name@example.com"
              keyboardType="email-address"
            />
            <Field
              label={t('auth.password')}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              secureTextEntry={!showPassword}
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

            <Link href="/forgot-password" asChild>
              <Pressable style={styles.forgotRow} hitSlop={8}>
                <Text style={styles.forgotText}>{t('auth.forgot')}</Text>
              </Pressable>
            </Link>

            {message ? (
              <View style={styles.errorBox}>
                <Icon name="alert" size={16} color={palette.danger} />
                <Text style={styles.errorText}>{message}</Text>
              </View>
            ) : null}

            <Button label={t('auth.signInCta')} onPress={() => void submit()} loading={busy} />

            <Link href="/register" asChild>
              <Pressable hitSlop={8}>
                <Text style={styles.linkText}>{t('auth.newHere')}</Text>
              </Pressable>
            </Link>
          </View>

          <View style={styles.strip}>
            <Image source={photoOpencast} style={styles.stripImage} />
            <Image source={photoCoalFire} style={styles.stripImage} />
            <Image source={photoVillage} style={styles.stripImage} />
          </View>
          <Text style={styles.stripCaption}>
            Jharia Coalfield · open-cast mines, surface coal fires and subsidence-affected housing
          </Text>

          <Text style={styles.limitation}>
            JhariaWatch is a monitoring and information platform. It is not an official emergency
            warning authority.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Fact({ icon, label }: { icon: 'pulse' | 'map' | 'globe'; label: string }) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={13} color="#D8E7CE" />
      <Text style={styles.factLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: spacing.xxl },

  factRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  factLabel: { ...typography.caption, fontSize: 10.5, color: '#EAF3E4', fontWeight: '600' },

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
    ...elevation.raised,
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
    marginVertical: spacing.lg,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: palette.line },
  dividerLabel: { ...typography.caption, fontSize: 11, color: palette.textFaint },

  forgotRow: { alignSelf: 'flex-end', marginTop: -spacing.xs, marginBottom: spacing.md },
  forgotText: { ...typography.caption, fontWeight: '700', color: palette.tealDeep },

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
  linkText: {
    ...typography.caption,
    fontWeight: '700',
    color: palette.teal,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  limitation: {
    ...typography.caption,
    fontSize: 11,
    lineHeight: 16,
    color: palette.textFaint,
    textAlign: 'center',
    paddingHorizontal: layout.screenPadding,
    marginTop: spacing.xl,
  },
  strip: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xl,
    paddingHorizontal: layout.screenPadding,
  },
  stripImage: {
    flex: 1,
    height: 74,
    borderRadius: radii.md,
    backgroundColor: palette.canvasAlt,
  },
  stripCaption: {
    ...typography.caption,
    fontSize: 10.5,
    lineHeight: 15,
    color: palette.textFaint,
    textAlign: 'center',
    paddingHorizontal: layout.screenPadding,
    marginTop: spacing.sm,
  },
});
