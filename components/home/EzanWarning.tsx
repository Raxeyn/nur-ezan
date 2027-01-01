import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { Txt } from '@/components/Txt';
import { useSettings } from '@/context/SettingsContext';
import { useEzanHealth, type EzanIssue } from '@/hooks/useEzanHealth';
import { useTheme } from '@/hooks/useTheme';
import { openExactAlarmSettings } from '@/services/batteryService';

const TEXT: Record<Exclude<EzanIssue, 'pil'>, string> = {
  konum: 'Konumun bilinmiyor, İstanbul’un vakitleri gösteriliyor.',
  bildirim: 'Bildirim izni kapalı, ezan çalmaz.',
  ses: 'Telefonun alarm sesi kapalı, ezan duyulmaz.',
  sessizlik: 'Telefon tam sessizlikte, ezan duyulmaz.',
  kanal: 'Seçtiğin ezan sesi telefon ayarlarından kapatılmış.',
  kesin: 'Ezan 10 dakika kadar gecikebilir.',
};

/** Ana ekranda yalnızca gerçek bir engel varsa görünür. */
export function EzanWarning() {
  const theme = useTheme();
  const { settings } = useSettings();
  const { issues } = useEzanHealth();
  const first = (['konum', 'bildirim', 'ses', 'sessizlik', 'kanal', 'kesin'] as const).find((x) => issues.includes(x) && (x === 'konum' || settings.adhanEnabled));
  if (!first) return null;
  return (
    <Pressable className="active:opacity-80" onPress={() => (first === 'kesin' ? void openExactAlarmSettings() : router.push(first === 'konum' ? '/konum' : '/ezan-kontrol'))} accessibilityRole="button">
      <GlassCard highlight dense>
        <View className="flex-row items-center py-3">
          <Icon name={first === 'konum' ? 'location-outline' : 'warning'} size={22} color={theme.accent} />
          <View className="ml-3 flex-1 pr-2">
            <Txt className="font-semibold">{TEXT[first]}</Txt>
            <Txt variant="small">{first === 'kesin' ? 'Dokun, açılan sayfada Taha’nın alarm iznini aç' : 'Düzeltmek için dokun'}</Txt>
          </View>
          <Icon name="chevron-forward" size={18} color={theme.textMuted} />
        </View>
      </GlassCard>
    </Pressable>
  );
}
