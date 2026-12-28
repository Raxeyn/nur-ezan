import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform, useWindowDimensions, type ColorValue } from 'react-native';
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
  const { width } = useWindowDimensions();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarLabelStyle: { fontSize: width < 360 ? 8.5 : 10, fontWeight: '600' },
        // 7 sekme: büyük sistem yazı boyutunda etiketler kesilmesin
        tabBarAllowFontScaling: false,
        tabBarItemStyle: { paddingHorizontal: 0 },
        tabBarStyle: {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: Math.max(insets.bottom, 10),
          marginHorizontal: 10,
          height: 64,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 10 : 8,
          borderRadius: 24,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: theme.glassBorder,
          backgroundColor: theme.surface,
          elevation: 0,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Vakitler', tabBarIcon: icon('time-outline', 'time') }} />
      <Tabs.Screen name="takip" options={{ title: 'Takip', tabBarIcon: icon('checkmark-circle-outline', 'checkmark-circle') }} />
      <Tabs.Screen name="benimle-kil" options={{ title: 'Namaz', tabBarIcon: icon('walk-outline', 'walk') }} />
      <Tabs.Screen name="dualar-ramazan" options={{ title: 'Dualar', tabBarIcon: icon('moon-outline', 'moon') }} />
      <Tabs.Screen name="kuran" options={{ title: 'Kur’an', tabBarIcon: icon('book-outline', 'book') }} />
      <Tabs.Screen name="radyo" options={{ title: 'Radyo', tabBarIcon: icon('radio-outline', 'radio') }} />
      <Tabs.Screen name="ayarlar" options={{ title: 'Ayarlar', tabBarIcon: icon('settings-outline', 'settings') }} />
    </Tabs>
  );
}
