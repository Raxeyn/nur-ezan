import { Icon } from './Icon';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { Txt } from './Txt';

/** Alttan açılan panel. İçerik yalnızca açıkken kurulur (ör. pusula sensörü kapalıyken çalışmaz). */
export function BottomSheet({ visible, title, onClose, children, scroll = true }: { visible: boolean; title: string; onClose: () => void; children: ReactNode; /** false: içerik kendi listesini kaydırır */ scroll?: boolean }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View className="flex-1 justify-end" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
        <Pressable className="flex-1" onPress={onClose} accessibilityRole="button" accessibilityLabel="Kapat" />
        <View style={{ maxHeight: '86%', backgroundColor: theme.gradient[1], borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderBottomWidth: 0, borderColor: theme.glassBorder }}>
          <View className="flex-row items-center justify-between px-5 pb-2 pt-4">
            <Txt variant="h2">{title}</Txt>
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Kapat">
              <Icon name="close" size={24} color={theme.textMuted} />
            </Pressable>
          </View>
          {scroll ? (
            <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: insets.bottom + 20 }}>{visible ? children : null}</ScrollView>
          ) : (
            <View style={{ flexShrink: 1, paddingHorizontal: 18, paddingBottom: insets.bottom }}>{visible ? children : null}</View>
          )}
        </View>
      </View>
    </Modal>
  );
}
