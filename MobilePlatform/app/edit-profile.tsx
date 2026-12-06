import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Field } from '@/src/components/ui/Field';
import { Icon } from '@/src/components/ui/Icon';
import { PressableScale } from '@/src/components/ui/Motion';
import { Button, Card, Divider, SectionHeader } from '@/src/components/ui/primitives';
import { useT } from '@/src/i18n';
import { useAuthStore } from '@/src/stores/authStore';
import { layout, palette, radii, spacing, typography } from '@/src/theme/tokens';
import type { Occupation } from '@/src/types/api';

const occupations: { key: Occupation; labelKey: string }[] = [
  { key: 'resident', labelKey: 'occupation.resident' },
  { key: 'builder', labelKey: 'occupation.builder' },
  { key: 'architect', labelKey: 'occupation.architect' },
  { key: 'researcher', labelKey: 'occupation.researcher' },
  { key: 'student', labelKey: 'occupation.student' },
  { key: 'government', labelKey: 'occupation.government' },
  { key: 'mining', labelKey: 'occupation.mining' },
  { key: 'other', labelKey: 'occupation.other' },
];

export default function EditProfileScreen() {
  const t = useT();
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const profileBusy = useAuthStore((state) => state.profileBusy);
  const storeError = useAuthStore((state) => state.error);

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [area, setArea] = useState(user?.addressDetails?.area ?? '');
  const [street, setStreet] = useState(user?.addressDetails?.street ?? '');
  const [pincode, setPincode] = useState(user?.addressDetails?.pincode ?? '');
  const [organization, setOrganization] = useState(user?.organization ?? '');
  const [occupation, setOccupation] = useState<Occupation>(user?.occupation ?? 'resident');
  const [avatar, setAvatar] = useState<string | null>(user?.avatar ?? null);
  const [notifAlerts, setNotifAlerts] = useState(user?.notifications?.emergencyAlerts ?? true);
  const [notifWeekly, setNotifWeekly] = useState(user?.notifications?.weeklyUpdates ?? true);
  const [notifReports, setNotifReports] = useState(user?.notifications?.reportUpdates ?? true);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  if (!user) return null;

  const initial = (name || user.email).trim().charAt(0).toUpperCase();

  const flash = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2400);
  };

  const pickPhoto = async () => {
    setPhotoError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setPhotoError(t('profile.photoPermission'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.4,
      base64: true,
    });

    if (result.canceled || !result.assets?.[0]?.base64) return;

    const uri = `data:image/jpeg;base64,${result.assets[0].base64}`;
    if (uri.length > 850000) {
      setPhotoError('That photo is too large. Please pick a smaller or less detailed image.');
      return;
    }

    setAvatar(uri);
    const ok = await updateProfile({ avatar: uri });
    if (ok) flash();
  };

  const removePhoto = async () => {
    setAvatar(null);
    const ok = await updateProfile({ avatar: null });
    if (ok) flash();
  };

  const save = async () => {
    const ok = await updateProfile({
      name: name.trim(),
      phone: phone.trim(),
      occupation,
      organization: organization.trim(),
      addressDetails: {
        area: area.trim(),
        street: street.trim(),
        pincode: pincode.trim(),
        landmark: user.addressDetails?.landmark ?? '',
      },
      notifications: {
        enabled: true,
        emergencyAlerts: notifAlerts,
        weeklyUpdates: notifWeekly,
        reportUpdates: notifReports,
      },
    });

    if (ok) {
      flash();
      setTimeout(() => router.back(), 700);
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
            <Text style={styles.title}>{t('profile.edit')}</Text>
          </View>
          {saved ? (
            <View style={styles.savedPill}>
              <Icon name="check" size={13} color={palette.success} />
              <Text style={styles.savedLabel}>{t('profile.saved')}</Text>
            </View>
          ) : null}
        </View>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.avatarBlock}>
            <Pressable onPress={() => void pickPhoto()} accessibilityRole="button">
              {avatar ? (
                <Image source={{ uri: avatar }} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitial}>{initial}</Text>
                </View>
              )}
              <View style={styles.avatarBadge}>
                <Icon name="camera" size={14} color={palette.white} />
              </View>
            </Pressable>
            <View style={styles.avatarActions}>
              <Text style={styles.changePhoto} onPress={() => void pickPhoto()}>
                {t('profile.changePhoto')}
              </Text>
              {avatar ? (
                <Text style={styles.removePhoto} onPress={() => void removePhoto()}>
                  {t('profile.removePhoto')}
                </Text>
              ) : null}
            </View>
            <Text style={styles.photoHint}>{t('profile.photoHint')}</Text>
            {photoError ? <Text style={styles.photoError}>{photoError}</Text> : null}
          </View>

          <SectionHeader title={t('profile.personal')} />
          <Card>
            <Field
              label={t('auth.name')}
              value={name}
              onChangeText={setName}
              placeholder="Kamlesh Kumar"
              autoCapitalize="words"
            />
            <Field
              label={t('auth.phone')}
              value={phone}
              onChangeText={setPhone}
              placeholder="98765 43210"
              keyboardType="phone-pad"
            />
            <Field
              label={t('profile.organization')}
              value={organization}
              onChangeText={setOrganization}
              placeholder="BCCL / IIT (ISM) / Self"
              autoCapitalize="words"
            />
            <Text style={styles.chipLabel}>{t('profile.occupation')}</Text>
            <View style={styles.chipRow}>
              {occupations.map((item) => {
                const active = occupation === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setOccupation(item.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {t(item.labelKey as never)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          <SectionHeader title={t('profile.area')} />
          <Card>
            <Field
              label={t('auth.area')}
              value={area}
              onChangeText={setArea}
              placeholder="Alkusa"
              autoCapitalize="words"
            />
            <Field
              label={t('profile.street')}
              value={street}
              onChangeText={setStreet}
              placeholder="Station Road"
              autoCapitalize="words"
            />
            <Field
              label={t('profile.pincode')}
              value={pincode}
              onChangeText={setPincode}
              placeholder="828111"
              keyboardType="number-pad"
              maxLength={6}
            />
          </Card>

          <SectionHeader title={t('profile.notifications')} />
          <Card>
            <ToggleRow label={t('profile.notifAlerts')} value={notifAlerts} onChange={setNotifAlerts} />
            <Divider style={styles.toggleDivider} />
            <ToggleRow label={t('profile.notifWeekly')} value={notifWeekly} onChange={setNotifWeekly} />
            <Divider style={styles.toggleDivider} />
            <ToggleRow label={t('profile.notifReports')} value={notifReports} onChange={setNotifReports} />
          </Card>

          {storeError ? <Text style={styles.errorText}>{storeError}</Text> : null}

          <Button
            label={profileBusy ? t('profile.saving') : t('profile.save')}
            icon="check"
            onPress={() => void save()}
            loading={profileBusy}
            style={styles.saveButton}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: palette.lineStrong, true: palette.teal }}
        thumbColor={palette.white}
      />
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
  savedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: palette.successSoft,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  savedLabel: { ...typography.caption, fontSize: 11, fontWeight: '700', color: palette.success },

  content: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.huge,
  },
  avatarBlock: { alignItems: 'center', marginBottom: spacing.sm },
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: palette.surface,
  },
  avatarFallback: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: palette.forest,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: palette.surface,
  },
  avatarInitial: { color: palette.white, fontSize: 34, fontWeight: '800' },
  avatarBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: palette.teal,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: palette.surface,
  },
  avatarActions: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.md },
  changePhoto: { ...typography.caption, fontWeight: '700', color: palette.teal },
  removePhoto: { ...typography.caption, fontWeight: '600', color: palette.danger },
  photoHint: {
    ...typography.caption,
    fontSize: 11.5,
    color: palette.textFaint,
    textAlign: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  photoError: { ...typography.caption, fontSize: 11.5, color: palette.danger, marginTop: spacing.sm },

  chipLabel: { ...typography.caption, fontWeight: '700', color: palette.ink, marginBottom: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.lineStrong,
    backgroundColor: palette.surface,
  },
  chipActive: { backgroundColor: palette.forest, borderColor: palette.forest },
  chipText: { ...typography.caption, fontSize: 12, color: palette.textMuted },
  chipTextActive: { color: palette.cream, fontWeight: '700' },

  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  toggleLabel: { ...typography.caption, color: palette.ink, flex: 1, fontWeight: '600' },
  toggleDivider: { marginVertical: 2 },

  errorText: { ...typography.caption, color: palette.danger, marginTop: spacing.md },
  saveButton: { marginTop: spacing.xl },
});

