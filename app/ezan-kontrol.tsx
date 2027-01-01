import * as IntentLauncher from 'expo-intent-launcher';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { Section } from '@/components/Section';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useEzanHealth, type EzanIssue } from '@/hooks/useEzanHealth';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { raiseAlarmVolume } from '@/modules/nur-widget';
import { getBrandTip, openAppDetails, openAutoStart, openBatteryOptimization, openExactAlarmSettings } from '@/services/batteryService';
import { requestNotificationPermission, scheduleAdhanTrial } from '@/services/notificationService';
import { PRAYER_LABELS, PRAYER_ORDER } from '@/constants/prayers';
import { flattenMoments, pad } from '@/services/prayerTimeService';
import * as Application from 'expo-application';

const clock = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

interface Row {
  id: EzanIssue;
  title: string;
  ok: string;
  bad: string;
  fix: () => void;
}

/** Ezan neden çalmadı? Telefonun ayarlarını tek tek denetler, bozuk olanı düzeltmeye götürür. */
export default function EzanKontrolScreen() {
  const { settings, update } = useSettings();
  const { days, location } = usePrayer();
  const theme = useTheme();
  const now = useNow(10000);
  const { health, issues, channelId, refresh } = useEzanHealth();
  const [trial, setTrial] = useState<Date | null>(null);
  const tip = getBrandTip();

  const next = flattenMoments(days).find((m) => m.at > now && PRAYER_ORDER.includes(m.key) && settings.prayerNotifs[m.key].enabled && settings.prayerNotifs[m.key].atTime);

  const rows: Row[] = [
    { id: 'konum', title: 'Yer', ok: location.label, bad: 'Konumun bilinmiyor; İstanbul’un vakitleri kullanılıyor', fix: () => router.push('/konum') },
    {
      id: 'bildirim',
      title: 'Bildirim izni',
      ok: 'Açık',
      bad: 'Kapalı: ezan çalmaz',
      fix: () =>
        void requestNotificationPermission().then((ok) => {
          if (!ok) void Linking.openSettings();
          refresh();
        }),
    },
    { id: 'kesin', title: 'Tam zamanlı alarm', ok: 'Açık', bad: 'Kapalı: ezan birkaç dakika gecikebilir', fix: () => void openExactAlarmSettings() },
    {
      id: 'ses',
      title: 'Alarm sesi',
      ok: health ? `Açık, ${health.alarmVolume}/${health.alarmMax}` : '',
      bad: 'Sıfırda: ezan duyulmaz',
      fix: () => {
        if (!raiseAlarmVolume()) Alert.alert('Ses açılamadı', 'Telefonun ses tuşuna bas, açılan çubuktan alarm sesini yükselt.');
        refresh();
      },
    },
    { id: 'sessizlik', title: 'Rahatsız Etmeyin', ok: 'Ezanı engellemiyor', bad: '“Tam sessizlik” açık: ezan duyulmaz', fix: () => void IntentLauncher.startActivityAsync('android.settings.ZEN_MODE_SETTINGS').catch(() => openAppDetails()) },
    {
      id: 'kanal',
      title: 'Seçtiğin ses',
      ok: 'Telefonda açık',
      bad: 'Telefon ayarlarından kapatılmış',
      fix: () =>
        void IntentLauncher.startActivityAsync('android.settings.CHANNEL_NOTIFICATION_SETTINGS', {
          extra: { 'android.provider.extra.APP_PACKAGE': Application.applicationId ?? 'com.nur.ezan', 'android.provider.extra.CHANNEL_ID': channelId },
        }).catch(() => openAppDetails()),
    },
    { id: 'pil', title: 'Pil kısıtlaması', ok: 'Kapalı', bad: 'Açık: telefon ezanı uyutabilir', fix: () => void openBatteryOptimization() },
  ];
  const blocking = issues.filter((x) => x !== 'pil').length;

  const startTrial = async () => {
    if (!(await requestNotificationPermission())) return void Linking.openSettings();
    const at = await scheduleAdhanTrial(settings);
    setTrial(at);
    if (!at) Alert.alert('Deneme kurulamadı', 'Uygulamayı kapatıp yeniden aç, sonra tekrar dene.');
  };

  return (
    <SubScreen back="Geri" title="Ezan kontrolü" subtitle="Ezan erken, geç ya da sessiz geliyorsa nedeni burada görünür.">
      <GlassCard className="mt-5" highlight>
        <View className="flex-row items-center">
          <Icon name={!settings.adhanEnabled || blocking ? 'warning' : 'checkmark-circle'} size={30} color={theme.accent} />
          <View className="ml-3 flex-1">
            <Txt className="text-lg font-bold">{!settings.adhanEnabled ? 'Ezan kapalı' : blocking ? `${blocking} şeyi düzeltmen gerekiyor` : health ? 'Ezan çalmaya hazır' : 'Denetlenemedi'}</Txt>
            <Txt variant="muted" className="mt-0.5">
              {!settings.adhanEnabled ? 'Vakit bildirimlerini açınca ezan okunur.' : next ? `Sıradaki: ${PRAYER_LABELS[next.key]}, ${clock(next.at)}` : 'Kurulu vakit yok'}
            </Txt>
          </View>
        </View>
        {!settings.adhanEnabled ? <Button className="mt-4" icon="notifications-outline" label="Ezanı aç" onPress={() => update({ adhanEnabled: true })} /> : null}
      </GlassCard>

      {health ? (
        <Section title="Telefonun ayarları" dense>
          {rows.map((r, i) => {
            const bad = issues.includes(r.id);
            const body = (
              <View className="min-h-[60px] flex-row items-center py-2.5" style={{ borderTopWidth: i ? 1 : 0, borderTopColor: theme.line }}>
                <Icon name={bad ? 'warning' : 'checkmark-circle-outline'} size={22} color={bad ? theme.danger : theme.accent} />
                <View className="ml-3 flex-1 pr-2">
                  <Txt className="font-medium">{r.title}</Txt>
                  <Txt variant="small">{bad ? r.bad : r.ok}</Txt>
                </View>
                {bad ? (
                  <Txt variant="accent" className="font-semibold">
                    Düzelt
                  </Txt>
                ) : null}
              </View>
            );
            return bad ? (
              <Pressable key={r.id} onPress={r.fix} className="active:opacity-70" accessibilityRole="button" accessibilityLabel={`${r.title}: ${r.bad}. Düzelt`}>
                {body}
              </Pressable>
            ) : (
              <View key={r.id}>{body}</View>
            );
          })}
        </Section>
      ) : null}

      <Section title="Kendin dene">
        <Txt variant="muted">{trial && trial > now ? `Ezan ${clock(trial)}’de çalacak. Şimdi uygulamayı kapat ve ekranı kilitle.` : 'Bir dakika sonraya gerçek bir ezan kurulur. Uygulamayı kapatıp ekranı kilitle; ses gelirse vaktinde de gelir.'}</Txt>
        <Button className="mt-4" icon="alarm-outline" label="1 dakika sonra ezan çal" onPress={() => void startTrial()} />
      </Section>

      <Section title={`${tip.brand} telefonlar için`}>
        <Txt variant="muted">{tip.steps}</Txt>
        <Button className="mt-4" variant="ghost" icon="rocket-outline" label="Otomatik başlatmayı aç" onPress={() => void openAutoStart()} />
      </Section>
    </SubScreen>
  );
}
