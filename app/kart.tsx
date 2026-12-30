import * as DocumentPicker from 'expo-document-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useRef, useState, type ComponentRef } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { SettingRow } from '@/components/SettingRow';
import { SubScreen } from '@/components/SubScreen';
import { MarkaCami, MarkaSimge } from '@/components/taha/Marka';
import { Txt } from '@/components/Txt';
import { ARABIC_FONT } from '@/constants/typography';
import { usePremium } from '@/context/PremiumContext';
import { AYETLER } from '@/data/ayetler';
import { DUALAR } from '@/data/dualar';
import { HADISLER } from '@/data/hadisler';
import { TEBRIKLER } from '@/data/kartlar';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { logWarn } from '@/services/http';

type Kind = 'tebrik' | 'ayet' | 'hadis' | 'dua';
type Shape = 'kare' | 'hikaye';

const TEXTS: Record<Exclude<Kind, 'tebrik'>, { arabic: string; meaning: string; ref: string }[]> = {
  ayet: AYETLER,
  hadis: HADISLER,
  dua: DUALAR.map((d) => ({ arabic: d.arabic, meaning: d.anlam, ref: d.kaynak ?? '' })),
};

interface Look {
  id: string;
  label: string;
  colors: [string, string, string];
  ink: string;
  gold: string;
  premium?: boolean;
}
const LOOKS: Look[] = [
  { id: 'cami', label: 'Yeşil altın', colors: ['#03150F', '#0A3227', '#1B5140'], ink: '#FFF8E8', gold: '#E9C88A' },
  { id: 'gece', label: 'Gece', colors: ['#070B1E', '#132250', '#2C3F7E'], ink: '#F6F7FF', gold: '#F0CF8B' },
  { id: 'safak', label: 'Şafak', colors: ['#2A1440', '#7A3353', '#C06A48'], ink: '#FFF5EA', gold: '#FFDDA6' },
  { id: 'cini', label: 'Çini', colors: ['#04304F', '#0A5A78', '#1C8587'], ink: '#F2FCFF', gold: '#FFE0A0' },
  { id: 'gul', label: 'Gül', colors: ['#FBEDEE', '#F6D8DB', '#EDB9C0'], ink: '#4A1526', gold: '#A33C57' },
  { id: 'kagit', label: 'Kâğıt', colors: ['#FFFFFF', '#F4F6F2', '#E3EADF'], ink: '#15251D', gold: '#1F6B52' },
  { id: 'siyah', label: 'Siyah altın', colors: ['#000000', '#0E0C08', '#2A2110'], ink: '#FFFDF6', gold: '#E7C167', premium: true },
  { id: 'erguvan', label: 'Erguvan', colors: ['#1D0826', '#4A1A57', '#8A3F86'], ink: '#FFF3FE', gold: '#FFD3EE', premium: true },
  { id: 'kum', label: 'Çöl', colors: ['#3A2110', '#7D4B22', '#B9803F'], ink: '#FFF8EA', gold: '#FFE3AE', premium: true },
  { id: 'inci', label: 'İnci', colors: ['#F4F1FF', '#E2DCFA', '#C9BEF0'], ink: '#231A4A', gold: '#5B3A9E', premium: true },
];
/** Kullanıcının fotoğrafının üstündeki yazı rengi */
const ON_PHOTO = { ink: '#FFFFFF', gold: '#FFE1A6' };

const MAX_TITLE = 48;
const MAX_TEXT = 180;
const SIGNATURE = 'Taha · Ezan & Namaz Rehberi uygulamasından gönderildi';

export default function KartScreen() {
  const { tur } = useLocalSearchParams<{ tur?: string }>();
  // Bildirimden başka bir gün için gelinirse şablon baştan kurulur
  return (
    <SubScreen title="Kart tasarla" subtitle="Seç, kendi sözünü yaz, sevdiklerine gönder." back="Geri">
      <Studio key={tur ?? ''} initial={TEBRIKLER.find((t) => t.id === tur) ?? TEBRIKLER[0]} />
    </SubScreen>
  );
}

function Studio({ initial }: { initial: (typeof TEBRIKLER)[number] }) {
  const theme = useTheme();
  const h = useHaptics();
  const { store, owned } = usePremium();
  const { width } = useWindowDimensions();
  const [kind, setKind] = useState<Kind>('tebrik');
  const [occasion, setOccasion] = useState(initial);
  const [title, setTitle] = useState(initial.title);
  const [message, setMessage] = useState(initial.messages[0]);
  const [index, setIndex] = useState(0);
  const [sender, setSender] = useState('');
  const [shape, setShape] = useState<Shape>('kare');
  const [look, setLook] = useState(LOOKS[0]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [arabic, setArabic] = useState(true);
  const [mosque, setMosque] = useState(true);
  const [signed, setSigned] = useState(true);
  const [busy, setBusy] = useState(false);
  /** Yazıların doğal yüksekliği */
  const [content, setContent] = useState(0);
  const card = useRef<ComponentRef<typeof View>>(null);

  const greeting = kind === 'tebrik';
  const list = greeting ? occasion.messages : TEXTS[kind];
  const at = index % list.length;
  const item = greeting ? null : TEXTS[kind][at];
  const body = item ? item.meaning : message.trim();
  const signature = signed || !owned;

  const w = shape === 'kare' ? Math.min(width - 36, 420) : Math.min(width - 110, 300);
  const height = shape === 'kare' ? w : (w * 16) / 9;
  // Yazı kartın genişliğine ve metnin uzunluğuna göre boyutlanır; telefonun yazı boyutu ayarından etkilenmez
  const k = w / 360;
  const long = body.length + (item && arabic ? item.arabic.length * 0.6 : 0);
  const fit = long > 330 ? 0.66 : long > 230 ? 0.76 : long > 150 ? 0.88 : long > 80 ? 1.08 : 1.3;
  const { ink, gold } = photo ? ON_PHOTO : look;
  const shadow = photo ? { textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6 * k, textShadowOffset: { width: 0, height: 1 } } : null;
  const picture = mosque && (greeting || shape === 'hikaye') && !photo;

  const paddingTop = 24 * k;
  const paddingBottom = (signature ? 46 : 24) * k;
  const room = height - paddingTop - paddingBottom;

  const choose = (t: (typeof TEBRIKLER)[number]) => {
    setOccasion(t);
    setTitle(t.title);
    setMessage(t.messages[0]);
    setIndex(0);
  };
  const step = (d: number) => {
    h.select();
    const next = (at + d + list.length) % list.length;
    setIndex(next);
    if (greeting) setMessage(occasion.messages[next]);
  };
  const pickPhoto = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true, multiple: false });
      const uri = res.canceled ? undefined : res.assets?.[0]?.uri;
      if (uri) setPhoto(uri);
    } catch (e) {
      logWarn('kart', e);
      Alert.alert('Fotoğraf açılamadı', 'Başka bir fotoğraf dene.');
    }
  };
  const share = async () => {
    setBusy(true);
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, width: 1080, height: shape === 'kare' ? 1080 : 1920, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Kartı gönder' });
    } catch (e) {
      logWarn('kart', e);
      Alert.alert('Kart hazırlanamadı', 'Tekrar dene.');
    } finally {
      setBusy(false);
    }
  };

  const input = { color: theme.text, backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder };

  return (
    <>
      <View className="mt-5 items-center">
        <View ref={card} collapsable={false} style={{ width: w, height, overflow: 'hidden', backgroundColor: look.colors[0] }}>
          {photo ? (
            <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setPhoto(null)} />
          ) : (
            <LinearGradient colors={look.colors} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
          )}
          {photo ? <LinearGradient colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0.7)']} style={StyleSheet.absoluteFill} /> : null}
          <View style={{ position: 'absolute', left: 12 * k, right: 12 * k, top: 12 * k, bottom: 12 * k, borderWidth: 1, borderColor: gold + '80', borderRadius: 14 * k }} />
          <View style={{ flex: 1, paddingHorizontal: 28 * k, paddingTop, paddingBottom, alignItems: 'center', justifyContent: 'center' }}>
            {/* Uzun yazı karta sığmazsa bütün içerik oranı bozulmadan küçülür */}
            <View onLayout={(e) => setContent(e.nativeEvent.layout.height)} style={{ alignItems: 'center', flexShrink: 0, transform: [{ scale: content > room ? room / content : 1 }] }}>
              {picture ? (
                <View style={{ marginBottom: (shape === 'hikaye' ? 26 : 8) * k }}>
                  <MarkaCami size={(shape === 'hikaye' ? 150 : 104) * k} />
                </View>
              ) : null}
              {greeting && title.trim() ? (
                <Text allowFontScaling={false} style={[{ textAlign: 'center', color: gold, fontWeight: '800', fontSize: (title.length > 24 ? 27 : 34) * k, lineHeight: (title.length > 24 ? 35 : 43) * k }, shadow]}>
                  {title.trim()}
                </Text>
              ) : null}
              {item && arabic ? (
                <Text allowFontScaling={false} style={[{ fontFamily: ARABIC_FONT, writingDirection: 'rtl', textAlign: 'center', color: gold, fontSize: 25 * k * fit, lineHeight: 52 * k * fit }, shadow]}>
                  {item.arabic}
                </Text>
              ) : null}
              {body ? (
                <Text
                  allowFontScaling={false}
                  style={[{ marginTop: greeting || arabic ? 10 * k : 0, textAlign: 'center', color: ink, fontWeight: '600', fontSize: (greeting ? 17 : arabic ? 18 : 22) * k * Math.min(fit, greeting ? 1.08 : 2), lineHeight: (greeting ? 25 : arabic ? 26 : 32) * k * Math.min(fit, greeting ? 1.08 : 2) }, shadow]}
                >
                  {body}
                </Text>
              ) : null}
              {item?.ref ? (
                <Text allowFontScaling={false} style={[{ marginTop: 12 * k, color: gold, fontSize: 13 * k, fontWeight: '600' }, shadow]}>
                  {item.ref}
                </Text>
              ) : null}
              {sender.trim() ? (
                <Text allowFontScaling={false} style={[{ marginTop: 14 * k, color: gold, fontSize: 15 * k, fontWeight: '700' }, shadow]}>
                  {sender.trim()}
                </Text>
              ) : null}
            </View>
          </View>
          {signature ? (
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 21 * k, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
              <MarkaSimge size={15 * k} />
              <Text allowFontScaling={false} style={[{ marginLeft: 5 * k, color: ink, opacity: 0.7, fontSize: 9.5 * k }, shadow]}>
                {SIGNATURE}
              </Text>
            </View>
          ) : null}
        </View>
        <View className="mt-2 flex-row items-center">
          <Pressable onPress={() => step(-1)} className="h-11 w-11 items-center justify-center" accessibilityRole="button" accessibilityLabel="Önceki metin">
            <Icon name="chevron-back" size={24} color={theme.accent} />
          </Pressable>
          <Txt variant="muted" className="mx-3" style={{ fontVariant: ['tabular-nums'] }}>
            {greeting ? 'Söz ' : ''}
            {at + 1} / {list.length}
          </Txt>
          <Pressable onPress={() => step(1)} className="h-11 w-11 items-center justify-center" accessibilityRole="button" accessibilityLabel="Sonraki metin">
            <Icon name="chevron-forward" size={24} color={theme.accent} />
          </Pressable>
        </View>
      </View>
      <Button className="mt-2" icon="paper-plane-outline" label={busy ? 'Hazırlanıyor…' : 'Kartı gönder'} disabled={busy} onPress={() => void share()} />

      <Section title="Ne göndereceksin?">
        <Segmented<Kind>
          options={[
            { id: 'tebrik', label: 'Tebrik' },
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
        {greeting ? (
          <>
            <View className="mt-4 flex-row flex-wrap gap-2">
              {TEBRIKLER.map((t) => (
                <Chip key={t.id} label={t.label} active={t.id === occasion.id} onPress={() => choose(t)} />
              ))}
            </View>
            <Txt variant="small" className="mb-1 mt-4">
              Başlık
            </Txt>
            <TextInput value={title} onChangeText={setTitle} maxLength={MAX_TITLE} placeholder="Hayırlı Cumalar" placeholderTextColor={theme.textMuted} className="rounded-2xl px-4 py-3 text-base" style={input} accessibilityLabel="Başlık" />
            <Txt variant="small" className="mb-1 mt-3">
              Sözün
            </Txt>
            <TextInput value={message} onChangeText={setMessage} maxLength={MAX_TEXT} multiline placeholder="Kendi sözünü yaz" placeholderTextColor={theme.textMuted} className="rounded-2xl px-4 py-3 text-base" style={[input, { minHeight: 84, textAlignVertical: 'top' }]} accessibilityLabel="Sözün" />
          </>
        ) : (
          <SettingRow icon="book-outline" title="Arapça metin" value={arabic} onValueChange={setArabic} />
        )}
        <Txt variant="small" className="mb-1 mt-3">
          Adın (isteğe bağlı)
        </Txt>
        <TextInput value={sender} onChangeText={setSender} maxLength={30} placeholder="Kartın altında görünür" placeholderTextColor={theme.textMuted} className="rounded-2xl px-4 py-3 text-base" style={input} accessibilityLabel="Adın" />
      </Section>

      <Section title="Görünüm">
        <Segmented<Shape>
          options={[
            { id: 'kare', label: 'Kare' },
            { id: 'hikaye', label: 'Durum / hikâye' },
          ]}
          value={shape}
          onChange={setShape}
        />
        <View className="mt-4 flex-row flex-wrap" style={{ gap: 8 }}>
          {LOOKS.map((l) => {
            const on = !photo && l.id === look.id;
            const locked = Boolean(l.premium) && store === 'play' && !owned;
            return (
              <Pressable
                key={l.id}
                onPress={() => {
                  h.select();
                  if (locked) {
                    router.push('/premium');
                    return;
                  }
                  setPhoto(null);
                  setLook(l);
                }}
                accessibilityRole="radio"
                accessibilityLabel={`${l.label} zemin${locked ? ', Premium' : ''}`}
                accessibilityState={{ checked: on }}
                style={{ padding: 3, borderRadius: 26, borderWidth: 2, borderColor: on ? theme.accent : 'transparent' }}
              >
                <LinearGradient colors={l.colors} style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: theme.glassBorder, alignItems: 'center', justifyContent: 'center' }}>
                  {locked ? <Icon name="sparkles-outline" size={16} color={l.gold} /> : null}
                </LinearGradient>
              </Pressable>
            );
          })}
        </View>
        <Button className="mt-4" variant="ghost" icon="image-outline" label={photo ? 'Başka fotoğraf seç' : 'Kendi fotoğrafını koy'} onPress={() => void pickPhoto()} />
        {photo ? null : <SettingRow icon="landmark" title="Cami resmi" subtitle={greeting ? undefined : 'Ayet, hadis ve duada hikâye boyunda görünür'} value={mosque} onValueChange={setMosque} />}
        <SettingRow
          icon="heart-outline"
          title="Taha imzası"
          subtitle={owned ? 'Kartın altındaki küçük yazı' : 'Kartlar ücretsizdir; altında uygulamanın adı küçük yazar'}
          {...(owned ? { value: signed, onValueChange: setSigned } : store === 'play' ? { onPress: () => router.push('/premium') } : {})}
        />
      </Section>
    </>
  );
}
