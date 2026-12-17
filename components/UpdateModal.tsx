import { Ionicons } from '@expo/vector-icons';
import { Linking, Modal, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import type { ApkRelease } from '@/services/updateService';
import { Button } from './Button';
import { Txt } from './Txt';

export function UpdateModal({ release, onClose }: { release: ApkRelease | null; onClose: () => void }) {
  const theme = useTheme();
  return (
    <Modal visible={!!release} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center px-6" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
        <View className="w-full rounded-3xl p-6" style={{ backgroundColor: '#151a2c', borderWidth: 1, borderColor: theme.accent + '66' }}>
          <View className="mb-3 h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: theme.accent + '22' }}>
            <Ionicons name="cloud-download-outline" size={24} color={theme.accent} />
          </View>
          <Txt variant="h2">Yeni Sürüm Var – Güncelle</Txt>
          <Txt variant="muted" className="mt-1">
            NÛR {release?.version} yayınlandı.
          </Txt>
          {release?.notes ? (
            <Txt variant="small" className="mt-3" numberOfLines={8}>
              {release.notes}
            </Txt>
          ) : null}
          <Button
            className="mt-5"
            label="İndir ve Kur"
            icon="download-outline"
            onPress={() => {
              if (release) void Linking.openURL(release.downloadUrl);
              onClose();
            }}
          />
          <Button className="mt-2" variant="ghost" label="Daha sonra" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}
