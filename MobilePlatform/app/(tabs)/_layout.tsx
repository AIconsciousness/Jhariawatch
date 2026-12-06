import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/src/components/ui/Icon';
import type { IconName } from '@/src/components/ui/Icon';
import { useT } from '@/src/i18n';
import { useAuthStore } from '@/src/stores/authStore';
import { palette, typography } from '@/src/theme/tokens';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const t = useT();
  const user = useAuthStore((state) => state.user);
  const hydrated = useAuthStore((state) => state.hydrated);

  if (hydrated && !user) {
    return <Redirect href="/login" />;
  }

  const bottomInset = Math.max(insets.bottom, 8);

  const options = (label: string, icon: IconName) => ({
    title: label,
    headerShown: false,
    tabBarActiveTintColor: palette.teal,
    tabBarInactiveTintColor: palette.textFaint,
    tabBarLabelStyle: { ...typography.micro, fontSize: 10, letterSpacing: 0.3 },
    tabBarStyle: {
      height: 58 + bottomInset,
      paddingTop: 7,
      paddingBottom: bottomInset,
      backgroundColor: palette.surface,
      borderTopColor: palette.line,
      borderTopWidth: 1,
    },
    tabBarIcon: ({ color }: { color: any }) => (
      <Icon name={icon} size={22} color={typeof color === 'string' ? color : palette.textFaint} />
    ),
  });

  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={options(t('tab.home'), 'home')} />
      <Tabs.Screen name="map" options={options(t('tab.map'), 'map')} />
      <Tabs.Screen name="alerts" options={options(t('tab.alerts'), 'bell')} />
      <Tabs.Screen name="report" options={options(t('tab.report'), 'camera')} />
      <Tabs.Screen name="profile" options={options(t('tab.profile'), 'user')} />
    </Tabs>
  );
}
