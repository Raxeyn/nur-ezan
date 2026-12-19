import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';

type IconName = keyof typeof Ionicons.glyphMap;

const icon = (name: IconName, active: IconName) =>
  function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    return <Ionicons name={focused ? active : name} color={typeof color === "string" ? color : undefined} size={size - 2} />;
  };

export default function TabsLayout() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: 'rgba(247,241,227,0.5)',
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
        tabBarStyle: {
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: Math.max(insets.bottom, 10),
          marginHorizontal: 14,
          height: 64,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 10 : 8,
          borderRadius: 24,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.12)',
          backgroundColor: 'rgba(16,19,34,0.92)',
          elevation: 0,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Vakitler', tabBarIcon: icon('time-outline', 'time') }} />
      <Tabs.Screen name="benimle-kil" options={{ title: 'Namaz', tabBarIcon: icon('walk-outline', 'walk') }} />
      <Tabs.Screen name="dualar-ramazan" options={{ title: 'Dualar', tabBarIcon: icon('moon-outline', 'moon') }} />
      <Tabs.Screen name="kuran" options={{ title: 'Kur’an', tabBarIcon: icon('book-outline', 'book') }} />
      <Tabs.Screen name="radyo" options={{ title: 'Radyo', tabBarIcon: icon('radio-outline', 'radio') }} />
      <Tabs.Screen name="ayarlar" options={{ title: 'Ayarlar', tabBarIcon: icon('settings-outline', 'settings') }} />
    </Tabs>
  );
}
