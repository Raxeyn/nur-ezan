import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { GlassCard } from '@/components/GlassCard';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { SettingRow } from '@/components/SettingRow';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { PRAYER_ICONS, PRAYER_LABELS, PRAYER_ORDER, type PrayerKey } from '@/constants/prayers';
import { ADHAN_SOUNDS, shortSoundLabel, type AdhanSoundId } from '@/constants/sounds';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';
import { playAdhan, stopSound } from '@/services/audioService';
import { requestNotificationPermission, sendTestNotification } from '@/services/notificationService';
import type { NotifMode, PrayerNotif } from '@/services/settings';

const MODES: { id: NotifMode; label: string }[] = [
  { id: 'ezan', label: 'Ezan sesi' },
  { id: 'sessiz', label: 'Sessiz' },
  { id: 'gorsel', label: 'Sadece görsel' },
];

const MODE_NOTE: Record<NotifMode, string> = {
  ezan: 'Vakit girince seçili ezan MP3’ü, dosyanın kendi uzunluğunda çalar.',
  sessiz: 'Ses çalmaz; bildirim görünür, titreşim ayarına uyar.',
  gorsel: 'Ses ve titreşim yok; yalnızca bildirim kartı görünür.',
};

function PrayerCard({ prayer }: { prayer: PrayerKey }) {
  const { settings, update } = useSettings();
  const theme = useTheme();
  const cfg = settings.prayerNotifs[prayer];
  const sunrise = prayer === 'gunes';
  const [playing, setPlaying] = useState<AdhanSoundId | null>(null);
  const [tested, setTested] = useState(false);

  useEffect(() => () => stopSound(), []);

  const set = (patch: Partial<PrayerNotif>) => update({ prayerNotifs: { ...settings.prayerNotifs, [prayer]: { ...cfg, ...patch } } });

  const effectiveSound: AdhanSoundId = cfg.sound === 'varsayilan' ? settings.adhanSound : cfg.sound;

  const preview = async (id: AdhanSoundId) => {
    if (playing === id) {
      stopSound();
      setPlaying(null);
      return;
    }
    const res = await playAdhan(settings, id);
    setPlaying(res.ok ? id : null);
  };

  const applyToAll = () => {
    const next = { ...settings.prayerNotifs };
    for (const k of PRAYER_ORDER) {
      if (k === 'gunes') continue; // Güneş'te ezan olmadığı için ayrı kalır
      next[k] = { ...cfg, enabled: next[k].enabled };
    }
    update({ prayerNotifs: next });
  };

  const modes = sunrise ? MODES.filter((m) => m.id !== 'ezan') : MODES;

  return (
    <Section title={PRAYER_LABELS[prayer]}>
      <View className="flex-row items-center">
        <View className="mr-3 h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: theme.accent + '22' }}>
          <Ionicons name={PRAYER_ICONS[prayer] as keyof typeof Ionicons.glyphMap} size={18} color={theme.accent} />
        </View>
        <View className="flex-1 pr-2">
          <Txt className="text-base font-medium">{PRAYER_LABELS[prayer]} bildirimi</Txt>
          <Txt variant="small" className="mt-0.5">
            {!cfg.enabled ? 'Kapalı' : sunrise ? 'Güneş doğuş hatırlatması' : cfg.mode === 'ezan' ? `Ezan · ${effectiveSound === 'custom' ? 'Özel MP3' : shortSoundLabel(ADHAN_SOUNDS.find((s) => s.id === effectiveSound) ?? ADHAN_SOUNDS[0])}` : cfg.mode === 'sessiz' ? 'Sessiz bildirim' : 'Sadece görsel'}
          </Txt>
        </View>
        <Switch
          value={cfg.enabled}
          onValueChange={async (v) => {
            if (v) await requestNotificationPermission();
            set({ enabled: v });
          }}
          trackColor={{ true: theme.accent, false: theme.fillStrong }}
          thumbColor="#fff"
          accessibilityLabel={`${PRAYER_LABELS[prayer]} bildirimi`}
        />
      </View>

      {cfg.enabled ? (
        <>
          <Txt variant="small" className="mb-2 mt-3">
            Bildirim türü
          </Txt>
          <Segmented<NotifMode> options={modes} value={cfg.mode} onChange={(m) => set({ mode: m })} />
          <Txt variant="small" className="mt-2">
            {MODE_NOTE[cfg.mode]}
          </Txt>

          {cfg.mode === 'ezan' ? (
            <>
              <Txt variant="small" className="mb-2 mt-4">
                Ezan sesi
              </Txt>
              <View className="flex-row flex-wrap gap-2">
                <Chip label={`Genel (${shortSoundLabel(ADHAN_SOUNDS.find((s) => s.id === settings.adhanSound) ?? { label: settings.adhanSound === 'custom' ? 'Özel MP3' : 'İstanbul Makamı' })})`} active={cfg.sound === 'varsayilan'} onPress={() => set({ sound: 'varsayilan' })} />
                {ADHAN_SOUNDS.map((s) => (
                  <Chip key={s.id} label={shortSoundLabel(s)} active={cfg.sound === s.id} onPress={() => set({ sound: s.id as PrayerNotif['sound'] })} />
                ))}
              </View>
              <Pressable onPress={() => void preview(effectiveSound)} className="mt-3 flex-row items-center self-start" hitSlop={8} accessibilityRole="button">
                <Ionicons name={playing === effectiveSound ? 'stop-circle' : 'play-circle'} size={30} color={theme.accent} />
                <Txt variant="accent" className="ml-2">
                  {playing === effectiveSound ? 'Durdur' : 'Seçili sesi dinle'}
                </Txt>
              </Pressable>
            </>
          ) : null}

          <View className="mt-3">
            <SettingRow icon="time-outline" title="Tam vaktinde" subtitle={sunrise ? 'Güneş doğduğu anda bildir' : cfg.mode === 'ezan' ? 'Vakit girdiği anda ezan okunur' : 'Vakit girdiği anda bildir'} value={cfg.atTime} onValueChange={(v) => set({ atTime: v })} />
            <SettingRow icon="alarm-outline" title="5 dakika önce uyar" subtitle={cfg.mode === 'ezan' ? 'Kısa sistem sesiyle ön uyarı' : 'Vakitten 5 dk önce ön uyarı'} value={cfg.preAlert} onValueChange={(v) => set({ preAlert: v })} />
            {cfg.mode !== 'gorsel' ? <SettingRow icon="phone-portrait-outline" title="Titreşim" subtitle="Bildirim geldiğinde titret" value={cfg.vibrate} onValueChange={(v) => set({ vibrate: v })} /> : null}
          </View>

          <View className="mt-2 flex-row gap-2">
            <Button
              className="flex-1"
              variant="ghost"
              icon="paper-plane-outline"
              label={tested ? 'Gönderildi (5 sn)' : 'Test et'}
              onPress={() => {
                void sendTestNotification(settings, prayer);
                setTested(true);
                setTimeout(() => setTested(false), 5000);
              }}
            />
            {!sunrise ? <Button className="flex-1" variant="ghost" icon="copy-outline" label="Tüm vakitlere uygula" onPress={applyToAll} /> : null}
          </View>
        </>
      ) : null}
    </Section>
  );
}

export default function BildirimAyarScreen() {
  const { settings, update } = useSettings();

  return (
    <SubScreen title="Bildirimleri Düzenle" subtitle="Her vakit için ayrı bildirim, ezan sesi, uyarı ve titreşim ayarı.">
      <GlassCard className="mt-5">
        <SettingRow
          icon="notifications-outline"
          title="Vakit bildirimleri"
          subtitle="Kapatırsanız aşağıdaki hiçbir vakit bildirim göndermez"
          value={settings.adhanEnabled}
          onValueChange={async (v) => {
            if (v) await requestNotificationPermission();
            update({ adhanEnabled: v });
          }}
        />
      </GlassCard>

      {settings.adhanEnabled ? (
        <>
          {PRAYER_ORDER.map((k) => (
            <PrayerCard key={k} prayer={k} />
          ))}
          <Txt variant="small" className="mt-5">
            Android’de ses ve titreşim bildirim kanallarına bağlıdır; bu ekrandaki seçimler uygun kanalı otomatik seçer. Telefon “Rahatsız Etme” modundaysa sistem ayarı geçerli olur. iOS’ta titreşim sistem tarafından yönetilir.
          </Txt>
        </>
      ) : (
        <Txt variant="muted" className="mt-5">
          Vakit bildirimleri kapalı. Açınca her vakti ayrı ayrı düzenleyebilirsiniz.
        </Txt>
      )}
    </SubScreen>
  );
}
