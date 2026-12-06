import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

export function ScreenLoader() {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color="#17352B" />
      <Text style={styles.caption}>Loading JhariaWatch</Text>
    </View>
  );
}

export function ScreenError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.center}>
      <Text style={styles.errorTitle}>We couldn’t load this view</Text>
      <Text style={styles.message}>{message}</Text>
      <Pressable onPress={onRetry} style={styles.button}>
        <Text style={styles.buttonText}>Try again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, minHeight: 220, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#F4F7F2' },
  caption: { marginTop: 12, color: '#667068', fontSize: 14 },
  errorTitle: { color: '#17352B', fontSize: 20, fontWeight: '800', marginBottom: 8 },
  message: { color: '#667068', textAlign: 'center', lineHeight: 21, marginBottom: 18 },
  button: { backgroundColor: '#17352B', borderRadius: 10, paddingHorizontal: 18, height: 48, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#FFFFFF', fontWeight: '800' },
});
