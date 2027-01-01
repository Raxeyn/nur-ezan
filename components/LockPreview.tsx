import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { Dimensions, Image, Text, View } from 'react-native';
import { tint } from '@/components/Glass';
import { Icon, type IconName } from '@/components/Icon';
import { PRAYER_ICONS, PRAYER_LABELS } from '@/constants/prayers';
import { notificationAccent } from '@/constants/theme';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { getCurrentAndNext } from '@/services/prayerTimeService';

/** Önizlemede ekranda başka ne var? */
export type LockScene = 'bos' | 'bildirim' | 'muzik';
/** Çoğu telefonda bildirimler saatin altında, ekranın bu yüzdesinde başlar */
export const NOTIF_TOP = 31;
/** Her durumda bildirimlerin bittiği yer (%) */
export const SCENE_END: Record<LockScene, number> = { bos: 0, bildirim: 50, muzik: 54 };

const two = (n: number) => String(n).padStart(2, '0');
const T = ({ size, color = '#FFFFFF', bold, children }: { size: number; color?: string; bold?: boolean; children: ReactNode }) => (
  <Text allowFontScaling={false} numberOfLines={1} style={{ fontSize: size, color, fontWeight: bold ? '700' : '400', fontVariant: ['tabular-nums'] }}>
    {children}
  </Text>
);

function Message({ icon, app, text, color }: { icon: IconName; app: string; text: string; color: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 62, borderRadius: 22, paddingHorizontal: 14, backgroundColor: 'rgba(28,29,36,0.9)' }}>
      <View style={{ width: 32, height: 32, borderRadius: 16, marginRight: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: color }}>
        <Icon name={icon} size={17} color="#FFFFFF" />
      </View>
      <View style={{ flex: 1 }}>
        <T size={14.5} bold>{app}</T>
        <T size={13} color="#C4C2CC">{text}</T>
      </View>
    </View>
  );
}

function Music() {
  return (
    <View style={{ height: 176, borderRadius: 26, padding: 16, backgroundColor: 'rgba(52,40,66,0.94)', justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 52, height: 52, borderRadius: 14, marginRight: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)' }}>
          <Icon name="music" size={25} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <T size={16} bold>Çalan parça</T>
          <T size={13} color="#CFC8D8">Müzik uygulaman</T>
        </View>
      </View>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.25)' }}>
        <View style={{ height: 4, width: '38%', borderRadius: 2, backgroundColor: '#FFFFFF' }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 44 }}>
        <Icon name="play-back" size={24} color="#FFFFFF" />
        <Icon name="pause" size={26} color="#FFFFFF" />
        <Icon name="play-forward" size={24} color="#FFFFFF" />
      </View>
    </View>
  );
}

/** Bildirim kartının kilit ekranındaki küçük hâli (nur_notification_small.xml karşılığı) */
function SmallCard() {
  const { settings } = useSettings();
  const { days } = usePrayer();
  const now = useNow(1000);
  const { next } = getCurrentAndNext(days, now);
  if (!next) return null;
  const sky = settings.stickyBarStyle === 'sky';
  const accent = sky ? '#FFE3AE' : notificationAccent(settings.accent, settings.appTheme);
  const left = Math.max(0, Math.floor((next.at.getTime() - now.getTime()) / 1000));
  return (
    <View style={{ borderRadius: 24, padding: 10, backgroundColor: 'rgba(28,29,36,0.92)', borderWidth: 1.5, borderColor: tint(accent, 0.7) }}>
      <View style={{ height: 52, borderRadius: 16, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 }}>
        <LinearGradient colors={sky ? ['#101A44', '#4A4384', '#B9807E'] : ['#26242F', '#15141B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        <View style={{ width: 32, height: 32, borderRadius: 16, marginRight: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(accent, 0.22) }}>
          <Icon name={PRAYER_ICONS[next.key]} size={18} color={accent} />
        </View>
        <View style={{ flex: 1 }}>
          <T size={16} bold>{`${PRAYER_LABELS[next.key]} ${next.day.times[next.key]}`}</T>
          <T size={12} color="#C4C2CC">{next.key === 'gunes' ? 'Güneşin doğuşuna' : 'Vakte kalan'}</T>
        </View>
        <T size={22} bold color={sky ? '#FFFFFF' : accent}>
          {`${left >= 3600 ? `${Math.floor(left / 3600)}:` : ''}${two(Math.floor((left % 3600) / 60))}:${two(left % 60)}`}
        </T>
      </View>
    </View>
  );
}

/**
 * Kilit ekranının küçük bir benzeri. `shot` verilirse kart o resmin içindedir (telefonun duvar kâğıdına yazılacak çizim);
 * verilmezse kart bildirimlerin arasında durur ve arka plan kullanıcınındır.
 */
export function LockPreview({ scene, shot, height = 440, children }: { scene: LockScene; shot?: string | null; height?: number; children?: ReactNode }) {
  const theme = useTheme();
  const now = useNow(30000);
  const screen = Dimensions.get('screen');
  const W = Math.min(screen.width, screen.height);
  const H = Math.max(screen.width, screen.height);
  const scale = height / H;
  const inNotifications = shot === undefined;
  return (
    <View style={{ alignSelf: 'center', width: W * scale, height, borderRadius: 30, overflow: 'hidden', borderWidth: 3, borderColor: theme.glassBorder, backgroundColor: theme.fill }} accessible accessibilityLabel="Kilit ekranı önizlemesi">
      {shot ? <Image source={{ uri: shot }} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" /> : null}
      <View style={{ width: W, height: H, transform: [{ scale }], transformOrigin: 'top left' }}>
        {inNotifications ? (
          <>
            <LinearGradient colors={['#33475E', '#6C7C93', '#B79C92']} style={{ position: 'absolute', width: W, height: H }} />
            <View style={{ position: 'absolute', width: W, top: H * 0.76, alignItems: 'center' }}>
              <T size={15} color="rgba(255,255,255,0.8)">Senin arka planın</T>
            </View>
          </>
        ) : null}
        <View style={{ position: 'absolute', width: W, top: H * 0.1, alignItems: 'center' }}>
          <Text allowFontScaling={false} style={{ fontSize: 76, lineHeight: 86, fontWeight: '300', color: '#FFFFFF' }}>{`${two(now.getHours())}:${two(now.getMinutes())}`}</Text>
          <T size={16}>{new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }).format(now)}</T>
        </View>
        <View style={{ position: 'absolute', left: 14, right: 14, top: (H * NOTIF_TOP) / 100, gap: 8 }}>
          {scene === 'muzik' ? <Music /> : null}
          {scene === 'bildirim' ? (
            <>
              <Message icon="chatbubble-ellipses-outline" app="Ahmet" text="Namazdan sonra görüşelim mi?" color="#2F9E6B" />
              <Message icon="paper-plane-outline" app="E-posta" text="2 yeni ileti" color="#3E7BD6" />
            </>
          ) : null}
          {inNotifications ? <SmallCard /> : null}
        </View>
        {children}
        <View style={{ position: 'absolute', left: 26, right: 26, bottom: H * 0.035, flexDirection: 'row', justifyContent: 'space-between' }}>
          {[0, 1].map((i) => (
            <View key={i} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(0,0,0,0.3)' }} />
          ))}
        </View>
      </View>
    </View>
  );
}
