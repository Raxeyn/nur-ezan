import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { readSoundHealth, type SoundHealth } from '@/modules/nur-widget';
import { planFor } from '@/services/notificationService';

export type EzanIssue = 'bildirim' | 'kesin' | 'ses' | 'sessizlik' | 'kanal' | 'konum' | 'pil';

/** Ezanın çalmasını kesin engelleyen ya da geciktirenler; pil kısıtlaması yalnızca öneridir. */
export function issuesOf(h: SoundHealth | null, locationUnknown: boolean): EzanIssue[] {
  const out: EzanIssue[] = [];
  if (h) {
    if (!h.notifications) out.push('bildirim');
    if (!h.exact) out.push('kesin');
    if (h.alarmVolume === 0) out.push('ses');
    if (h.totalSilence) out.push('sessizlik');
    if (h.channelOn === false || h.channelSound === false) out.push('kanal');
  }
  if (locationUnknown) out.push('konum');
  if (h && !h.battery) out.push('pil');
  return out;
}

/** Telefonun ezanı etkileyen ayarları; uygulamaya her dönüşte yeniden okunur. */
export function useEzanHealth() {
  const { settings } = useSettings();
  const { locationUnknown } = usePrayer();
  // Beş vaktin çoğunda çalan ses: genel ses
  const { channelId } = planFor({ ...settings.prayerNotifs.aksam, mode: 'ezan', sound: 'varsayilan' }, settings, 'at');
  const [health, setHealth] = useState<SoundHealth | null>(null);
  const read = useCallback(() => setHealth(readSoundHealth(channelId)), [channelId]);
  useEffect(() => {
    read();
    // Kanallar açılışta kurulur; biraz sonra bir kez daha bakılır
    const t = setTimeout(read, 2500);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && read());
    return () => {
      clearTimeout(t);
      sub.remove();
    };
  }, [read]);
  return { health, channelId, issues: issuesOf(health, locationUnknown), refresh: read };
}
