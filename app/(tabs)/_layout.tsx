import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { Platform, useWindowDimensions, View, type ColorValue } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { MiniPlayer } from '@/components/MiniPlayer';
import { Glass, tint } from '@/components/Glass';
import { opaque } from '@/constants/theme';
import { useMotion } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';

const TAB_HEIGHT = 66;

const icon = (name: IconName) =>
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    const motion = useMotion();
    const v = useSharedValue(focused ? 1 : 0);
    useEffect(() => {
      const to = focused ? 1 : 0;
      v.value = motion ? withSpring(to, { damping: 11, stiffness: 240 }) : to;
    }, [focused, motion, v]);
    // Seçilen sekmenin simgesi hafifçe yükselir
    const lift = useAnimatedStyle(() => ({ transform: [{ translateY: v.value * -1 }] }));
    const theme = useTheme();
    const pill = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scaleX: 0.6 + v.value * 0.4 }] }));
    return (
      <Animated.View style={[{ width: 44, height: 28, alignItems: 'center', justifyContent: 'center' }, lift]}>
        <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: tint(theme.accent, 0.35) }, pill]}>
          <Glass radius={14} tone={theme.accent} strength={0.22} />
        </Animated.View>
        <Icon name={name} color={typeof color === 'string' ? color : undefined} size={22} strokeWidth={focused ? 2.2 : 1.8} />
      </Animated.View>
    );
  };

export default function TabsLayout() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const bottom = Math.max(insets.bottom, 10);
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          // Görünmeyen sekmeler yeniden çizilmez (sayaç, pusula, listeler)
          freezeOnBlur: true,
          tabBarActiveTintColor: theme.accent,
          tabBarInactiveTintColor: theme.textMuted,
          tabBarLabelStyle: { fontSize: width < 360 ? 8.5 : 10, fontWeight: '600' },
          // 7 sekme: büyük sistem yazı boyutunda etiketler kesilmesin
          tabBarAllowFontScaling: false,
          tabBarHideOnKeyboard: true,
          tabBarItemStyle: { paddingHorizontal: 0 },
          tabBarStyle: {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom,
            marginHorizontal: 10,
            height: TAB_HEIGHT,
            paddingTop: 6,
            paddingBottom: Platform.OS === 'ios' ? 10 : 8,
            borderRadius: 26,
            borderTopWidth: 0,
            borderWidth: 1,
            borderColor: theme.glassBorder,
            backgroundColor: opaque(theme.surface),
            elevation: 0,
          },
          tabBarBackground: () => (
            <View style={{ flex: 1, borderRadius: 25, overflow: 'hidden' }}>
              <Glass radius={26} />
            </View>
          ),
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Vakitler', tabBarIcon: icon('mosque') }} />
        <Tabs.Screen name="takip" options={{ title: 'Takip', tabBarIcon: icon('checkmark-circle-outline') }} />
        <Tabs.Screen name="benimle-kil" options={{ title: 'Namaz', tabBarIcon: icon('person') }} />
        <Tabs.Screen name="dualar-ramazan" options={{ title: 'Dualar', tabBarIcon: icon('pray') }} />
        <Tabs.Screen name="kuran" options={{ title: 'Kur’an', tabBarIcon: icon('book-outline') }} />
        <Tabs.Screen name="radyo" options={{ title: 'Radyo', tabBarIcon: icon('radio-outline') }} />
        <Tabs.Screen name="ayarlar" options={{ title: 'Ayarlar', tabBarIcon: icon('settings-outline') }} />
      </Tabs>
      <MiniPlayer bottom={bottom + TAB_HEIGHT + 8} />
    </View>
  );
}
