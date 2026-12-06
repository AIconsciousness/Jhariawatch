import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, Pill, ScreenHeader, SectionHeader } from '@/src/components/ui/primitives';
import { EmptyState } from '@/src/components/ui/states';
import { useMyReports } from '@/src/hooks/useJhariaWatch';
import { api, getApiErrorMessage } from '@/src/services/api';
import { useLanguage, useT } from '@/src/i18n';
import { layout, palette, radii, spacing, typography } from '@/src/theme/tokens';
import type { ApiResponse } from '@/src/types/api';

const reportTypes = [
  { key: 'crack', label: 'Crack' },
  { key: 'sinkhole', label: 'Sinkhole' },
  { key: 'ground_movement', label: 'Ground movement' },
  { key: 'other', label: 'Other' },
];

const urgencyLevels = [
  { key: 'low', label: 'Low' },
  { key: 'medium', label: 'Medium' },
  { key: 'high', label: 'High' },
  { key: 'critical', label: 'Critical' },
];

type Photo = { uri: string; name: string; type: string };

export default function ReportScreen() {
  const t = useT();
  const language = useLanguage();
  const reportsQuery = useMyReports();

  const [reportType, setReportType] = useState('crack');
  const [urgency, setUrgency] = useState('medium');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);

  const pickPhoto = async () => {
    setError(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    const response = permission.granted
      ? await ImagePicker.launchCameraAsync({ quality: 0.6 })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.6,
        });

    if (response.canceled || !response.assets?.length) return;
    const asset = response.assets[0];
    setPhoto({
      uri: asset.uri,
      name: asset.fileName ?? `report-${Date.now()}.jpg`,
      type: asset.mimeType ?? 'image/jpeg',
    });
  };

  const useMyLocation = async () => {
    setError(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setError('Location permission is needed to map the report to a zone.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoordinates({ lat: position.coords.latitude, lng: position.coords.longitude });
    } catch {
      setError('Your location could not be read. Move to an open area and try again.');
    }
  };

  const submit = async () => {
    setError(null);
    setMessage(null);

    if (!photo) {
      setError('The backend requires at least one photo with the report.');
      return;
    }
    if (!coordinates) {
      setError('Attach the location of the damage before submitting.');
      return;
    }

    setBusy(true);
    try {
      const form = new FormData();
      form.append('reportType', reportType);
      form.append('urgencyLevel', urgency);
      form.append('description', description.trim());
      form.append('latitude', String(coordinates.lat));
      form.append('longitude', String(coordinates.lng));
      form.append('photos', photo as unknown as Blob);

      const response = await api.post<ApiResponse<SubmitResult>>('/reports', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (response.data.data) {
        setResult(response.data.data);
        setPhoto(null);
        setDescription('');
        void reportsQuery.refetch();
      } else {
        setError('The report was not accepted by the server.');
      }
    } catch (submitError) {
      setError(getApiErrorMessage(submitError, 'The report could not be submitted.'));
    } finally {
      setBusy(false);
    }
  };


type SubmitResult = { reportId: string; status: string };

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <ScreenHeader
          eyebrow={t('home.eyebrow')}
          title={t('report.title')}
          subtitle={t('report.subtitle')}
        />

        {result ? (
          <Card style={styles.successCard}>
            <EmptyState
              icon="check"
              tone="success"
              title={t('report.submitted')}
              message={`${t('report.submittedHint')} (${result.reportId})`}
              action={
                <Button
                  label="Submit another report"
                  variant="secondary"
                  onPress={() => setResult(null)}
                />
              }
            />
          </Card>
        ) : (
          <>
            <SectionHeader title={t('report.type')} />
            <View style={styles.chipRow}>
              {reportTypes.map((item) => (
                <Chip
                  key={item.key}
                  label={item.label}
                  active={reportType === item.key}
                  onPress={() => setReportType(item.key)}
                />
              ))}
            </View>

            <SectionHeader title={t('report.urgency')} />
            <View style={styles.chipRow}>
              {urgencyLevels.map((item) => (
                <Chip
                  key={item.key}
                  label={item.label}
                  active={urgency === item.key}
                  onPress={() => setUrgency(item.key)}
                />
              ))}
            </View>

            <SectionHeader title={t('report.description')} />
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder={t('report.descriptionPlaceholder')}
              placeholderTextColor={palette.textFaint}
              multiline
              style={styles.textArea}
            />

            <SectionHeader title="Evidence & location" />
            <View style={styles.row}>
              <Button
                label={photo ? 'Replace photo' : 'Add photo'}
                variant="secondary"
                icon="camera"
                onPress={pickPhoto}
                style={styles.flex}
              />
              <Button
                label={coordinates ? 'Location set' : 'Use my location'}
                variant={coordinates ? 'primary' : 'secondary'}
                icon="pin"
                onPress={useMyLocation}
                style={styles.flex}
              />
            </View>

            {photo ? <Image source={{ uri: photo.uri }} style={styles.preview} /> : null}

            {coordinates ? (
              <View style={styles.coordRow}>
                <Pill label={`${coordinates.lat.toFixed(5)}, ${coordinates.lng.toFixed(5)}`} tone="teal" />
              </View>
            ) : null}

            <Text style={styles.note}>{t('report.photoNote')}</Text>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Button
              label={t('report.submit')}
              onPress={() => void submit()}
              loading={busy}
              disabled={busy}
              style={styles.submit}
            />
          </>
        )}

        <SectionHeader title={t('report.myReports')} hint={`${reportsQuery.data?.pagination.totalItems ?? 0}`} />

        {reportsQuery.isPending ? null : reportsQuery.data && reportsQuery.data.reports.length > 0 ? (
          <View style={styles.list}>
            {reportsQuery.data.reports.map((report) => (
              <View key={report.reportId} style={styles.listRow}>
                <View style={styles.flex}>
                  <Text style={styles.listTitle}>
                    {report.reportType?.replace(/_/g, ' ') ?? 'Report'}
                  </Text>
                  <Text style={styles.listMeta}>
                    {report.reportId} · {new Date(report.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                <Pill
                  label={report.status.replace(/_/g, ' ').toUpperCase()}
                  tone={
                    report.status === 'verified' || report.status === 'resolved'
                      ? 'success'
                      : report.status === 'rejected'
                        ? 'danger'
                        : 'neutral'
                  }
                />
              </View>
            ))}
          </View>
        ) : (
          <EmptyState
            icon="camera"
            title={t('report.none')}
            message={t('report.noneHint')}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{label}</Text>
    </Pressable>
  );
}


const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.md,
    paddingBottom: layout.tabBarClearance,
  },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.md },
  successCard: { padding: 0 },

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.lineStrong,
    backgroundColor: palette.surface,
  },
  chipActive: { backgroundColor: palette.teal, borderColor: palette.teal },
  chipLabel: { ...typography.caption, fontWeight: '600', color: palette.textMuted },
  chipLabelActive: { color: palette.white },

  textArea: {
    minHeight: 116,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.lineStrong,
    backgroundColor: palette.surface,
    padding: spacing.md,
    ...typography.body,
    color: palette.ink,
    textAlignVertical: 'top',
  },
  preview: {
    height: 168,
    borderRadius: radii.md,
    marginTop: spacing.md,
    backgroundColor: palette.canvasAlt,
  },
  coordRow: { marginTop: spacing.md },
  note: {
    ...typography.caption,
    fontSize: 11.5,
    color: palette.textFaint,
    marginTop: spacing.md,
  },
  error: {
    ...typography.caption,
    color: palette.danger,
    backgroundColor: palette.dangerSoft,
    borderRadius: radii.sm,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  submit: { marginTop: spacing.lg },

  list: {
    backgroundColor: palette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.line,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  listTitle: { ...typography.bodyStrong, color: palette.ink, textTransform: 'capitalize' },
  listMeta: { ...typography.caption, fontSize: 11, color: palette.textFaint, marginTop: 2 },
});

