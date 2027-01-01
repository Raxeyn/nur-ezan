import { Icon } from './Icon';
import { Image, Modal, ScrollView, View } from 'react-native';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Txt } from '@/components/Txt';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';
import { promptExactAlarmIfNeeded, requestNotificationPermission, updateStickyPrayerBar } from '@/services/notificationService';

export function WelcomeModal({ visible, onDone }: { visible: boolean; onDone: () => void }) {
  const theme = useTheme();
  const { settings, update } = useSettings();
  const { days, location, refresh } = usePrayer();

  const handleAllowAndStart = async () => {
    const granted = await requestNotificationPermission();
    update({ onboardingDone: true, stickyBarEnabled: granted, adhanEnabled: granted });
    if (granted && days.length > 0) {
      await updateStickyPrayerBar(days, { ...settings, stickyBarEnabled: true }, location.label);
    }
    // Sırayla sorulur: bildirim, konum, alarm izni. Pencereler üst üste gelmez.
    await refresh({ relocate: true }).catch(() => {});
    onDone();
    if (granted) void promptExactAlarmIfNeeded({ force: true });
  };

  const handleSkip = () => {
    update({ onboardingDone: true, stickyBarEnabled: false });
    onDone();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent statusBarTranslucent>
      <View className="flex-1 justify-center px-5" style={{ backgroundColor: 'rgba(5, 7, 15, 0.94)' }}>
        <ScrollView contentContainerStyle={{ paddingVertical: 32 }} showsVerticalScrollIndicator={false}>
          <View className="items-center">
            <Image
              source={require('../assets/icon.png')}
              style={{ width: 92, height: 92, borderRadius: 24 }}
              resizeMode="contain"
            />
            <Txt variant="arabic" className="mt-4 text-center text-xl" style={{ color: theme.accentSoft }}>
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </Txt>
            <Txt variant="title" className="mt-2 text-center">
              Taha’ya Hoş Geldiniz
            </Txt>
            <Txt variant="muted" className="mt-1 text-center">
              Adını Tâhâ sûresinden alan, reklamsız ibadet rehberiniz.
            </Txt>
          </View>

          <GlassCard className="mt-6" highlight>
            <View className="flex-row items-center">
              <Icon name="notifications-outline" size={22} color={theme.accent} />
              <View className="ml-3 flex-1">
                <Txt className="font-semibold">Sabit Vakit Çubuğu & Ezan</Txt>
                <Txt variant="small">
                  Bildirim çubuğunuzda günün tüm vakitlerini sabit görmeye ve vakit girdiğinde ezan okunmasına izin veriyor musunuz?
                </Txt>
              </View>
            </View>

            <View className="mt-4 flex-row items-center">
              <Icon name="book-outline" size={22} color={theme.accent} />
              <View className="ml-3 flex-1">
                <Txt className="font-semibold">Kur’an, Elif-Bâ & Benimle Kıl</Txt>
                <Txt variant="small">
                  114 sûre Diyanet Meali, takip modu ve kadın/erkek ayrı sesli namaz rehberi.
                </Txt>
              </View>
            </View>

            <View className="mt-4 flex-row items-center">
              <Icon name="heart-outline" size={22} color={theme.accent} />
              <View className="ml-3 flex-1">
                <Txt className="font-semibold">Ramazan, Kandil & Manevî Mesajlar</Txt>
                <Txt variant="small">
                  Özel günlerde sessiz tebrikler ve namaz sonrası “Allah kabul etsin” hatırlatması.
                </Txt>
              </View>
            </View>
          </GlassCard>

          <Button className="mt-6" icon="checkmark-circle" label="İzin Ver ve Başla" onPress={() => void handleAllowAndStart()} />
          <Button className="mt-3" variant="ghost" label="Şimdilik İzin Vermeden Devam Et" onPress={handleSkip} />
        </ScrollView>
      </View>
    </Modal>
  );
}
