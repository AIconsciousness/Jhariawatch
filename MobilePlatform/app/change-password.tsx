import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Field } from '@/src/components/ui/Field';
import { Icon } from '@/src/components/ui/Icon';
import { PressableScale } from '@/src/components/ui/Motion';
import { Button, Card } from '@/src/components/ui/primitives';
import { useT } from '@/src/i18n';
import { useAuthStore } from '@/src/stores/authStore';
import { layout, palette, spacing, typography } from '@/src/theme/tokens';

export default function ChangePasswordScreen() {
  const t = useT();
  const changePassword = useAuthStore((state) => state.changePassword);
  const profileBusy = useAuthStore((state) => state.profileBusy);
  const storeError = useAuthStore((state) => state.error);

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async () => {
    setLocalError(null);
    if (next.length < 6) {
      setLocalError(t('reset.shortPassword'));
      return;
    }
    if (next !== confirm) {
      setLocalError(t('reset.mismatch'));
      return;
    }

    const ok = await changePassword(current, next);
    if (ok) {
      setDone(true);
      setTimeout(() => router.back(), 1200);
    }
  };

  return (
    <SafeAreaView style={styles.page} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <PressableScale
            onPress={() => router.back()}
            style={styles.backButton}
            accessibilityLabel={t('common.back')}>
            <Icon name="chevronLeft" size={22} color={palette.ink} />
          </PressableScale>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>{t('profile.account')}</Text>
            <Text style={styles.title}>{t('profile.changePassword')}</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Card>
            <Field
              label={t('profile.currentPassword')}
              value={current}
              onChangeText={setCurrent}
              placeholder="••••••"
              secureTextEntry
            />
            <Field
              label={t('profile.newPassword')}
              value={next}
              onChangeText={setNext}
              placeholder="••••••"
              secureTextEntry
              hint={t('auth.passwordRule')}
            />
            <Field
              label={t('reset.confirmPassword')}
              value={confirm}
              onChangeText={setConfirm}
              placeholder="••••••"
              secureTextEntry
            />
          </Card>

          {localError || storeError ? (
            <Text style={styles.error}>{localError ?? storeError}</Text>
          ) : null}
          {done ? (
            <View style={styles.successRow}>
              <Icon name="check" size={15} color={palette.success} />
              <Text style={styles.success}>{t('profile.passwordChanged')}</Text>
            </View>
          ) : null}

          <Button
            label={t('profile.changePassword')}
            icon="lock"
            onPress={() => void submit()}
            loading={profileBusy}
            disabled={!current || !next || !confirm}
            style={styles.submit}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
  content: { paddingHorizontal: layout.screenPadding, paddingBottom: spacing.huge },
  error: { ...typography.caption, color: palette.danger, marginTop: spacing.md },
  successRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  success: { ...typography.caption, color: palette.success },
  submit: { marginTop: spacing.xl },
});
