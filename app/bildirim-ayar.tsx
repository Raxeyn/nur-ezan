import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { AppState, Linking, Pressable, Switch, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { GlassCard } from '@/components/GlassCard';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { SettingRow } from '@/components/SettingRow';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { PRAYER_ICONS, PRAYER_LABELS, PRAYER_ORDER, type PrayerKey } from '@/constants/prayers';
import { ADHAN_SOUNDS, ALERT_SOUNDS, type UnifiedSoundId } from '@/constants/sounds';
import { notificationAccent } from '@/constants/theme';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { ayetOfDay } from '@/data/ayetler';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { playUnifiedSound, stopSound } from '@/services/audioService';
import { requestNotificationPermission, sendTestNotification } from '@/services/notificationService';
import { getCurrentAndNext } from '@/services/prayerTimeService';
import { PRE_ALERT_MINUTES, type NotifMode, type PreAlertMin, type PrayerNotif, type StickyBarStyle } from '@/services/settings';

const MODES: { id: NotifMode; label: string }[] = [
  { id: 'ezan', label: 'Ortak ses' },
  { id: 'sessiz', label: 'Sessiz' },
  { id: 'gorsel', label: 'Sadece görsel' },
];

const MODE_NOTE: Record<NotifMode, string> = {
  bildirim: 'Eski ayarlardan taşınan mod; ortak ses seçimini kullanır.',
  ezan: 'Seçtiğiniz ortak ses hem vakit geldiğinde hem de ön uyarıda çalar.',
  sessiz: 'Ses çalmaz; bildirim görünür, titreşim ayarına uyar.',
  gorsel: 'Ses ve titreşim yok; yalnızca bildirim kartı görünür.',
};

function MinuteChips({ value, onChange }: { value: PreAlertMin | null; onChange: (m: PreAlertMin) => void }) {
  return (
    <View className="mb-2 flex-row flex-wrap gap-2 pl-12">
      {PRE_ALERT_MINUTES.map((m) => (
        <Chip key={m} label={`${m} dk`} active={value === m} onPress={() => onChange(m)} />
      ))}
    </View>
  );
}

const FIVE = PRAYER_ORDER.filter((k) => k !== 'gunes');

/** Beş vaktin tamamına uygulanan hızlı ayarlar; tek tek vakitler aşağıdaki kartlardan özelleştirilir. */
function SmartSection() {
  const { settings, update } = useSettings();
  const list = FIVE.map((k) => settings.prayerNotifs[k]);
  const setAll = (patch: Partial<PrayerNotif>) => {
    const next = { ...settings.prayerNotifs };
    for (const k of FIVE) next[k] = { ...next[k], ...patch };
    update({ prayerNotifs: next });
  };
  const count = (test: (p: PrayerNotif) => boolean) => list.filter((p) => p.enabled && test(p)).length;
  const label = (n: number, all: string) => (n === 5 ? all : n === 0 ? 'Kapalı' : `${n} vakitte açık`);
  const pre = count((p) => p.preAlert);
  const at = count((p) => p.atTime);
  const adhan = count((p) => p.atTime && p.mode === 'ezan');
  const sameMin = list.every((p) => p.preAlertMin === list[0].preAlertMin) ? list[0].preAlertMin : null;

  return (
    <Section title="Akıllı Bildirimler" hint="Bu anahtarlar beş vakti birlikte değiştirir. Vakitlere özel ayar için aşağıdaki kartları kullan.">
      <SettingRow icon="alarm-outline" title="Namazdan önce" subtitle={label(pre, sameMin ? `${sameMin} dakika önce` : 'Vakitlere göre değişir')} value={pre > 0} onValueChange={(v) => setAll(v ? { preAlert: true, enabled: true } : { preAlert: false })} />
      {pre > 0 ? <MinuteChips value={sameMin} onChange={(m) => setAll({ preAlertMin: m })} /> : null}
      <SettingRow icon="time-outline" title="Vakit girdiğinde" subtitle={label(at, 'Beş vakitte açık')} value={at > 0} onValueChange={(v) => setAll(v ? { atTime: true, enabled: true } : { atTime: false })} />
      <SettingRow icon="volume-high-outline" title="Ezan sesi" subtitle={adhan ? label(adhan, 'Vakit girince ezan okunur') : 'Kapalı: vakit bildirimi sessiz gelir'} value={adhan > 0} onValueChange={(v) => setAll(v ? { mode: 'ezan', atTime: true, enabled: true } : { mode: 'sessiz' })} />
      <SettingRow icon="checkmark-done-outline" title="Namaz sonrası hatırlatma" subtitle="“Kıldım” düğmesiyle takibe ekle (sessiz)" value={settings.prayedReminder} onValueChange={(v) => update({ prayedReminder: v })} />
      <SettingRow icon="calendar-outline" title="Hicrî gün değişimi" subtitle="Her akşam ezanıyla yeni hicrî tarih (sessiz)" value={settings.hijriDayNotif} onValueChange={(v) => update({ hijriDayNotif: v })} />
      <SettingRow icon="sparkles-outline" title="Mübarek günler" subtitle="Cuma, kandil, bayram ve Ramazan tebrikleri (sessiz)" value={settings.specialNotifs} onValueChange={(v) => update({ specialNotifs: v })} />
    </Section>
  );
}

/** Bildirim panelindeki kartın genişletilmiş hâlinin önizlemesi (nur_notification.xml karşılığı, gerçek verilerle). */
function StickyPreview({ style, showHijri }: { style: StickyBarStyle; showHijri: boolean }) {
  const { settings } = useSettings();
  const { days, today, location } = usePrayer();
  const now = useNow(1000);
  const { current, next } = getCurrentAndNext(days, now);
  const accent = notificationAccent(settings.accent, settings.appTheme);
  if (!today || !next) return null;
  const left = Math.max(0, Math.floor((next.at.getTime() - now.getTime()) / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  const clock = `${left >= 3600 ? `${Math.floor(left / 3600)}:` : ''}${two(Math.floor((left % 3600) / 60))}:${two(left % 60)}`;
  const nextIndex = next.day.date === today.date ? PRAYER_ORDER.indexOf(next.key) : -1;
  const from = current ? current.at.getTime() : next.at.getTime() - 6 * 3600000;
  const ratio = Math.min(1, Math.max(0, (now.getTime() - from) / (next.at.getTime() - from)));
  const meta = [showHijri ? `${today.hijri.day} ${today.hijri.monthName} ${today.hijri.year}` : '', location.label].filter(Boolean).join(' · ');
  const ayet = ayetOfDay(now);
  return (
    <View testID="sticky-preview" className="mt-3" style={{ borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#17151F', borderWidth: 1, borderColor: 'rgba(191,168,255,0.15)' }} accessibilityLabel="Bildirim önizlemesi">
      <View className="flex-row items-center">
        <Ionicons name="moon" size={16} color={accent} />
        <Text style={{ marginLeft: 7, fontSize: 13, fontWeight: '700', letterSpacing: 1, color: '#FFFFFF' }}>{settings.appName}</Text>
        <Text numberOfLines={1} style={{ flex: 1, marginLeft: 10, textAlign: 'right', fontSize: 12, color: '#B4B2BD' }}>
          {meta}
        </Text>
      </View>
      <View className="flex-row items-center" style={{ marginTop: 10 }}>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontSize: 18, fontWeight: '700', color: '#FFFFFF' }}>
            {PRAYER_LABELS[next.key]} {next.day.times[next.key]}
          </Text>
          <Text style={{ fontSize: 12, color: '#B4B2BD' }}>{next.key === 'gunes' ? 'Güneşin doğuşuna kalan' : 'Sıradaki vakte kalan'}</Text>
        </View>
        <Text style={{ fontSize: 32, fontWeight: '700', color: accent, fontVariant: ['tabular-nums'] }}>{clock}</Text>
      </View>
      <View style={{ marginTop: 10, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.15)' }}>
        <View style={{ height: 4, borderRadius: 2, width: `${ratio * 100}%`, backgroundColor: '#BFA8FF' }} />
      </View>
      {style !== 'compact' ? (
        <View className="flex-row" style={{ marginTop: 10 }}>
          {PRAYER_ORDER.map((k, i) => {
            const isNext = i === nextIndex;
            const color = isNext ? '#140D26' : nextIndex === -1 || i < nextIndex ? '#7F7D89' : '#E4E2EA';
            return (
              <View key={k} style={{ flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 12, backgroundColor: isNext ? accent : 'transparent' }}>
                <Text numberOfLines={1} style={{ fontSize: 11, color }}>{PRAYER_LABELS[k]}</Text>
                <Text style={{ marginTop: 2, fontSize: 13, fontWeight: '700', color }}>{today.times[k]}</Text>
              </View>
            );
          })}
        </View>
      ) : null}
      {style === 'spiritual' ? (
        <Text numberOfLines={2} style={{ marginTop: 8, fontSize: 12, fontStyle: 'italic', color: '#B4B2BD' }}>
          “{ayet.meaning}” {ayet.ref}
        </Text>
      ) : null}
    </View>
  );
}

function PrayerCard({ prayer }: { prayer: PrayerKey }) {
  const { settings, update } = useSettings();
  const theme = useTheme();
  const cfg = settings.prayerNotifs[prayer];
  const sunrise = prayer === 'gunes';
  const [playing, setPlaying] = useState<UnifiedSoundId | null>(null);
  const [tested, setTested] = useState(false);

  useEffect(() => () => stopSound(), []);

  const set = (patch: Partial<PrayerNotif>) => update({ prayerNotifs: { ...settings.prayerNotifs, [prayer]: { ...cfg, ...patch } } });

  const effectiveSound: UnifiedSoundId = cfg.sound === 'varsayilan' ? settings.adhanSound : cfg.sound;

  const preview = async (id: UnifiedSoundId) => {
    if (playing === id) {
      stopSound();
      setPlaying(null);
      return;
    }
    const res = await playUnifiedSound(settings, id);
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
            {!cfg.enabled ? 'Kapalı' : sunrise ? 'Güneş doğuş hatırlatması' : cfg.mode === 'ezan' ? `Ortak ses · ${ADHAN_SOUNDS.find((s) => s.id === effectiveSound)?.label ?? ALERT_SOUNDS.find((s) => s.id === effectiveSound)?.label ?? (effectiveSound === 'custom' ? 'Özel MP3' : 'Sistem sesi')}` : cfg.mode === 'sessiz' ? 'Sessiz bildirim' : 'Sadece görsel'}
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
              <Txt variant="small" className="mb-2 mt-4">Ortak ses · Ezan ve bildirim</Txt>
              <View className="flex-row flex-wrap gap-2">
                <Chip label="Genel ses" active={cfg.sound === 'varsayilan'} onPress={() => set({ sound: 'varsayilan' })} />
                {ADHAN_SOUNDS.map((s) => (
                  <Chip key={s.id} label={s.label} active={cfg.sound === s.id} onPress={() => set({ sound: s.id })} />
                ))}
                {ALERT_SOUNDS.map((s) => (
                  <Chip key={s.id} label={s.label} active={cfg.sound === s.id} onPress={() => set({ sound: s.id })} />
                ))}
                <Chip label="Sistem sesi" active={cfg.sound === 'sistem'} onPress={() => set({ sound: 'sistem' })} />
              </View>
              <Pressable onPress={() => void preview(effectiveSound)} className="mt-3 flex-row items-center self-start" hitSlop={8} accessibilityRole="button">
                <Ionicons name={playing === effectiveSound ? 'stop-circle' : 'play-circle'} size={30} color={theme.accent} />
                <Txt variant="accent" className="ml-2">{playing === effectiveSound ? 'Durdur' : 'Seçili ortak sesi dinle'}</Txt>
              </Pressable>
            </>
          ) : null}

          <View className="mt-3">
            <SettingRow icon="time-outline" title="Tam vaktinde" subtitle={sunrise ? 'Güneş doğduğu anda bildir' : cfg.mode === 'ezan' ? 'Vakit girdiği anda ezan okunur' : 'Vakit girdiği anda bildir'} value={cfg.atTime} onValueChange={(v) => set({ atTime: v })} />
            <SettingRow icon="alarm-outline" title="Vakitten önce uyar" subtitle={cfg.preAlert ? `${cfg.preAlertMin} dakika önce` : 'Kapalı'} value={cfg.preAlert} onValueChange={(v) => set({ preAlert: v })} />
            {cfg.preAlert ? <MinuteChips value={cfg.preAlertMin} onChange={(m) => set({ preAlertMin: m })} /> : null}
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
  const theme = useTheme();
  const stickyStyle = settings.stickyBarStyle ?? 'detailed';
  const showHijri = settings.stickyShowHijri ?? true;
  const [permitted, setPermitted] = useState(true);
  useEffect(() => () => stopSound(), []);
  useEffect(() => {
    const read = () => void Notifications.getPermissionsAsync().then((p) => setPermitted(p.granted)).catch(() => {});
    read();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && read());
    return () => sub.remove();
  }, []);

  return (
    <SubScreen title="Bildirimleri Düzenle" subtitle="Her vakit için ortak ses, zamanlama ve titreşim ayarı.">
      <GlassCard className="mt-5">
        <SettingRow
          icon="notifications-outline"
          title="Vakit bildirimleri"
          subtitle="Kapatırsan ezan, uyarı ve hatırlatmaların hiçbiri gelmez"
          value={settings.adhanEnabled}
          onValueChange={async (v) => {
            if (v) await requestNotificationPermission();
            update({ adhanEnabled: v });
          }}
        />
      </GlassCard>

      {!permitted ? (
        <GlassCard className="mt-4" highlight>
          <Txt className="text-base font-semibold">Bildirim izni kapalı</Txt>
          <Txt variant="muted" className="mt-1">
            İzin verilmeden ezan, uyarı ve vakit kartı gösterilemez.
          </Txt>
          <Button
            className="mt-3"
            icon="notifications-outline"
            label="İzin ver"
            onPress={() =>
              void requestNotificationPermission().then((ok) => {
                setPermitted(ok);
                // Daha önce reddedildiyse Android bir daha sormaz: sistem ayarı açılır
                if (!ok) void Linking.openSettings();
              })
            }
          />
        </GlassCard>
      ) : null}

      <Section title="Bildirim Panelindeki Vakit Kartı">
        <SettingRow
          icon="pin-outline"
          title="Vakit kartını göster"
          subtitle="Uygulama kapalıyken de vakitler ve kalan süre bildirim panelinde"
          value={settings.stickyBarEnabled ?? true}
          onValueChange={async (v) => {
            if (v) await requestNotificationPermission();
            update({ stickyBarEnabled: v });
          }}
        />
        {(settings.stickyBarEnabled ?? true) ? (
          <>
            <Txt variant="small" className="mb-2 mt-2">
              Görünüm stili
            </Txt>
            <Segmented<StickyBarStyle>
              options={[
                { id: 'detailed', label: 'Detaylı' },
                { id: 'compact', label: 'Sade' },
                { id: 'spiritual', label: 'Manevî' },
              ]}
              value={stickyStyle}
              onChange={(v) => update({ stickyBarStyle: v })}
            />
            <SettingRow
              icon="calendar-outline"
              title="Hicrî tarihi göster"
              subtitle="Üst satırda Hicrî gün ve ay bilgisini gösterir"
              value={showHijri}
              onValueChange={(v) => update({ stickyShowHijri: v })}
            />
            <StickyPreview style={stickyStyle} showHijri={showHijri} />
          </>
        ) : null}
      </Section>

      {settings.adhanEnabled ? (
        <>
          <SmartSection />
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
      {settings.adhanEnabled || settings.stickyBarEnabled ? (
        <Button className="mt-6" variant="ghost" icon="notifications-off-outline" label="Tüm bildirimleri kapat" onPress={() => update({ adhanEnabled: false, stickyBarEnabled: false })} />
      ) : null}
    </SubScreen>
  );
}
