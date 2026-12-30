import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { useRef, useState, type ComponentRef } from 'react';
import { Alert, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { PremiumGate } from '@/components/PremiumGate';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { SettingRow } from '@/components/SettingRow';
import { SubScreen } from '@/components/SubScreen';
import { MarkaCami } from '@/components/taha/Marka';
import { Txt } from '@/components/Txt';
import { APP_NAME } from '@/constants/app';
import { ARABIC_FONT } from '@/constants/typography';
import { AYETLER } from '@/data/ayetler';
import { DUALAR } from '@/data/dualar';
import { HADISLER } from '@/data/hadisler';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { logWarn } from '@/services/http';

type Kind = 'ayet' | 'hadis' | 'dua';
type Shape = 'kare' | 'hikaye';

const ITEMS: Record<Kind, { arabic: string; meaning: string; ref: string }[]> = {
  ayet: AYETLER,
  hadis: HADISLER,
  dua: DUALAR.map((d) => ({ arabic: d.arabic, meaning: d.anlam, ref: d.kaynak ?? '' })),
};

const LOOKS: { id: string; label: string; colors: [string, string, string]; ink: string; gold: string }[] = [
  { id: 'cami', label: 'Yeşil altın', colors: ['#03150F', '#0A3227', '#1B5140'], ink: '#FFF8E8', gold: '#E9C88A' },
  { id: 'gece', label: 'Gece', colors: ['#070B1E', '#132250', '#2C3F7E'], ink: '#F6F7FF', gold: '#F0CF8B' },
  { id: 'safak', label: 'Şafak', colors: ['#2A1440', '#7A3353', '#D9805A'], ink: '#FFF5EA', gold: '#FFDDA6' },
  { id: 'cini', label: 'Çini', colors: ['#04304F', '#0A6A8A', '#2FA7A8'], ink: '#F2FCFF', gold: '#FFE0A0' },
  { id: 'gul', label: 'Gül', colors: ['#FBEDEE', '#F6D8DB', '#EDB9C0'], ink: '#4A1526', gold: '#A33C57' },
  { id: 'kagit', label: 'Kâğıt', colors: ['#FFFFFF', '#F4F6F2', '#E3EADF'], ink: '#15251D', gold: '#1F6B52' },
];

export default function AyetKartiScreen() {
  return (
    <SubScreen title="Ayet kartı" subtitle="Seç, süsle, sevdiklerinle paylaş." back="Geri">
      <PremiumGate feature="kart" pitch="Ayet, hadis ve duaları güzel bir görsele çevir; WhatsApp durumunda ya da hikâyende paylaş.">
        <Studio />
      </PremiumGate>
    </SubScreen>
  );
}

function Studio() {
  const theme = useTheme();
  const h = useHaptics();
  const { width } = useWindowDimensions();
  const [kind, setKind] = useState<Kind>('ayet');
  const [index, setIndex] = useState(0);
  const [shape, setShape] = useState<Shape>('kare');
  const [look, setLook] = useState(LOOKS[0]);
  const [arabic, setArabic] = useState(true);
  const [busy, setBusy] = useState(false);
  const card = useRef<ComponentRef<typeof View>>(null);

  const list = ITEMS[kind];
  const item = list[index % list.length];
  const w = shape === 'kare' ? Math.min(width - 36, 420) : Math.min(width - 110, 300);
  const height = shape === 'kare' ? w : (w * 16) / 9;
  // Yazı, kartın genişliğine ve metnin uzunluğuna göre küçülür; telefonun yazı boyutu ayarından etkilenmez
  const k = w / 360;
  const long = item.meaning.length + (arabic ? item.arabic.length * 0.6 : 0);
  const fit = long > 330 ? 0.66 : long > 230 ? 0.78 : long > 150 ? 0.9 : long > 80 ? 1.12 : 1.35;

  const share = async () => {
    setBusy(true);
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, width: 1080, height: shape === 'kare' ? 1080 : 1920, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Kartı paylaş' });
    } catch (e) {
      logWarn('kart', e);
      Alert.alert('Kart hazırlanamadı', 'Tekrar dene.');
    } finally {
      setBusy(false);
    }
  };
  const step = (d: number) => {
    h.select();
    setIndex((i) => (i + d + list.length) % list.length);
  };

  return (
    <>
      <View className="mt-5 items-center">
        <View ref={card} collapsable={false} style={{ width: w, height }}>
          <LinearGradient colors={look.colors} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ flex: 1, padding: 24 * k, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ position: 'absolute', left: 12 * k, right: 12 * k, top: 12 * k, bottom: 12 * k, borderWidth: 1, borderColor: look.gold + '80', borderRadius: 14 * k }} />
            {shape === 'hikaye' ? (
              <View style={{ marginBottom: 22 * k }}>
                <MarkaCami size={120 * k} />
              </View>
            ) : null}
            {arabic ? (
              <Text allowFontScaling={false} style={{ fontFamily: ARABIC_FONT, writingDirection: 'rtl', textAlign: 'center', color: look.gold, fontSize: 25 * k * fit, lineHeight: 52 * k * fit }}>
                {item.arabic}
              </Text>
            ) : null}
            <Text allowFontScaling={false} style={{ marginTop: arabic ? 12 * k : 0, textAlign: 'center', color: look.ink, fontWeight: '600', fontSize: (arabic ? 18 : 23) * k * fit, lineHeight: (arabic ? 26 : 33) * k * fit }}>
              {item.meaning}
            </Text>
            <Text allowFontScaling={false} style={{ marginTop: 14 * k, color: look.gold, fontSize: 13 * k, fontWeight: '600' }}>
              {item.ref}
            </Text>
            <Text allowFontScaling={false} style={{ position: 'absolute', bottom: 20 * k, color: look.ink, opacity: 0.6, fontSize: 11 * k, letterSpacing: 1 }}>
              {APP_NAME}
            </Text>
          </LinearGradient>
        </View>
        <View className="mt-3 flex-row items-center">
          <Pressable onPress={() => step(-1)} className="h-11 w-11 items-center justify-center" accessibilityRole="button" accessibilityLabel="Önceki metin">
            <Icon name="chevron-back" size={24} color={theme.accent} />
          </Pressable>
          <Txt variant="muted" className="mx-3" style={{ fontVariant: ['tabular-nums'] }}>
            {(index % list.length) + 1} / {list.length}
          </Txt>
          <Pressable onPress={() => step(1)} className="h-11 w-11 items-center justify-center" accessibilityRole="button" accessibilityLabel="Sonraki metin">
            <Icon name="chevron-forward" size={24} color={theme.accent} />
          </Pressable>
        </View>
      </View>
      <Button className="mt-3" icon="paper-plane-outline" label={busy ? 'Hazırlanıyor…' : 'Paylaş'} disabled={busy} onPress={() => void share()} />

      <Section title="Düzenle">
        <Segmented<Kind>
          options={[
            { id: 'ayet', label: 'Ayet' },
            { id: 'hadis', label: 'Hadis' },
            { id: 'dua', label: 'Dua' },
          ]}
          value={kind}
          onChange={(v) => {
            setKind(v);
            setIndex(0);
          }}
        />
        <View className="mt-3">
          <Segmented<Shape>
            options={[
              { id: 'kare', label: 'Kare' },
              { id: 'hikaye', label: 'Hikâye' },
            ]}
            value={shape}
            onChange={setShape}
          />
        </View>
        <View className="mt-4 flex-row justify-between">
          {LOOKS.map((l) => {
            const on = l.id === look.id;
            return (
              <Pressable
                key={l.id}
                onPress={() => {
                  h.select();
                  setLook(l);
                }}
                accessibilityRole="radio"
                accessibilityLabel={`${l.label} zemin`}
                accessibilityState={{ checked: on }}
                style={{ padding: 3, borderRadius: 24, borderWidth: 2, borderColor: on ? theme.accent : 'transparent' }}
              >
                <LinearGradient colors={l.colors} style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: theme.glassBorder }} />
              </Pressable>
            );
          })}
        </View>
        <SettingRow icon="book-outline" title="Arapça metin" value={arabic} onValueChange={setArabic} />
      </Section>
    </>
  );
}
