import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { downloadAndInstallApk, type ApkRelease } from '@/services/updateService';
import { Button } from './Button';
import { Txt } from './Txt';

export function UpdateModal({ release, onClose }: { release: ApkRelease | null; onClose: () => void }) {
  const theme = useTheme();
  /** null = indirilmiyor, 0–1 = indirme oranı */
  const [progress, setProgress] = useState<number | null>(null);

  const install = async () => {
    if (!release) return;
    setProgress(0);
    try {
      await downloadAndInstallApk(release, setProgress);
    } catch {
      // tarayıcı da açılamadı — pencere kapanır, Ayarlar'dan tekrar denenebilir
    } finally {
      setProgress(null);
      onClose();
    }
  };

  return (
    <Modal visible={!!release} transparent animationType="fade" onRequestClose={() => {
        if (progress === null) onClose();
      }}>
      <View className="flex-1 items-center justify-center px-6" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
        <View className="w-full rounded-3xl p-6" style={{ backgroundColor: theme.gradient[1], borderWidth: 1, borderColor: theme.accent + '66' }}>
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
            label={progress === null ? 'İndir ve Kur' : `İndiriliyor… %${Math.round(progress * 100)}`}
            icon="download-outline"
            disabled={progress !== null}
            onPress={() => void install()}
          />
          {progress === null ? (
            <Button className="mt-2" variant="ghost" label="Daha sonra" onPress={onClose} />
          ) : (
            <Txt variant="small" className="mt-3 text-center">
              İnince Android kurulum ekranı açılacak; "Güncelle"ye dokunman yeterli.
            </Txt>
          )}
        </View>
      </View>
    </Modal>
  );
}
