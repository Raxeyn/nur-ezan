import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Icon } from '@/components/Icon';
import { tint } from '@/components/Glass';
import { Txt } from '@/components/Txt';
import { PRAYER_ICONS, PRAYER_LABELS, PRAYER_ORDER } from '@/constants/prayers';
import { notificationAccent, type ThemePeriod } from '@/constants/theme';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { ayetOfDay } from '@/data/ayetler';
import { useHaptics } from '@/hooks/useHaptics';
import { useNow } from '@/hooks/useNow';
import { PERIOD_FOR, useTheme } from '@/hooks/useTheme';
import { getCurrentAndNext } from '@/services/prayerTimeService';
import type { StickyBarStyle } from '@/services/settings';

/** NurPainter.java → sky() ile aynı renkler */
const SKY: Record<ThemePeriod, readonly [string, string, string]> = {
  imsak: ['#101A44', '#4A4384', '#D98F7E'],
  ogle: ['#0E5A86', '#3F93B8', '#A9D3DC'],
  ikindi: ['#2B5876', '#B98A5A', '#F0BE72'],
  aksam: ['#2A1440', '#A33A4C', '#F2935C'],
  yatsi: ['#04061A', '#111A4A', '#33417F'],
};
const two = (n: number) => String(n).padStart(2, '0');
const RING = 76;
const R = 32;
const C = 2 * Math.PI * R;
const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;
const SHADOW = { textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 5, textShadowOffset: { width: 0, height: 1 } } as const;

/** Bildirim kartı stili: genişletilmiş hâlin gerçek verilerle önizlemesi ve seçimi (nur_notification*.xml karşılığı). */
export function StickyCard({ style, label, hint, active, showHijri, onPress }: { style: StickyBarStyle; label: string; hint: string; active: boolean; showHijri: boolean; onPress: () => void }) {
  const theme = useTheme();
  const h = useHaptics();
  const { settings } = useSettings();
  const { days, today, location } = usePrayer();
  const now = useNow(1000);
  const { current, next } = getCurrentAndNext(days, now);
  if (!today || !next) return null;
  const sky = style === 'sky';
  const accent = sky ? '#FFE3AE' : notificationAccent(settings.accent, settings.appTheme);
  const left = Math.max(0, Math.floor((next.at.getTime() - now.getTime()) / 1000));
  const clock = `${left >= 3600 ? `${Math.floor(left / 3600)}:` : ''}${two(Math.floor((left % 3600) / 60))}:${two(left % 60)}`;
  const nextIndex = next.day.date === today.date ? PRAYER_ORDER.indexOf(next.key) : -1;
  const from = current ? current.at.getTime() : next.at.getTime() - 6 * 3600000;
  const ratio = Math.min(1, Math.max(0, (now.getTime() - from) / (next.at.getTime() - from)));
  const city = location.label.split(',').pop()?.trim();
  const meta = [showHijri ? `${today.hijri.day} ${today.hijri.monthName} ${today.hijri.year}` : '', city].filter(Boolean).join(' · ');
  const ayet = ayetOfDay(now);
  const title = `${PRAYER_LABELS[next.key]} ${next.day.times[next.key]}`;

  const columns = (
    <View className="flex-row" style={sky ? { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: 'rgba(5,9,20,0.45)' } : { marginTop: 9, marginHorizontal: -6 }}>
      {PRAYER_ORDER.map((k, i) => {
        const isNext = i === nextIndex;
        const past = nextIndex === -1 || i < nextIndex;
        const color = isNext ? accent : past ? (sky ? 'rgba(255,255,255,0.7)' : '#9A98A5') : sky ? '#FFFFFF' : '#E4E2EA';
        return (
          <View key={k} style={{ flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 12, backgroundColor: isNext ? tint(accent, 0.24) : 'transparent' }}>
            <Text numberOfLines={1} allowFontScaling={false} style={{ fontSize: 10.5, color }}>
              {PRAYER_LABELS[k]}
            </Text>
            <Text allowFontScaling={false} style={{ marginTop: 2, fontSize: 12.5, fontWeight: '700', color }}>
              {today.times[k]}
            </Text>
          </View>
        );
      })}
    </View>
  );

  const big = { fontWeight: '700', fontVariant: ['tabular-nums'] } as const;
  const body = sky ? (
    <View style={{ height: 150 }}>
      <LinearGradient colors={SKY[current ? PERIOD_FOR[current.key] : 'yatsi']} locations={[0, 0.55, 1]} style={FILL} />
      <Image source={require('../assets/images/widget/nur_art_mosque.png')} style={{ position: 'absolute', right: -8, bottom: 0, width: 232, height: 121 }} tintColor="#0B1420" resizeMode="stretch" />
      <View style={{ paddingLeft: 15, paddingTop: 10 }}>
        <Text allowFontScaling={false} style={[SHADOW, { fontSize: 15, fontWeight: '700', color: '#FFFFFF' }]}>{title}</Text>
        <Text allowFontScaling={false} style={[SHADOW, big, { fontSize: 32, lineHeight: 38, color: '#FFFFFF' }]}>{clock}</Text>
        <Text allowFontScaling={false} numberOfLines={1} style={[SHADOW, { fontSize: 11.5, color: '#FFFFFF' }]}>{meta}</Text>
      </View>
      {columns}
    </View>
  ) : (
    <View>
      <LinearGradient colors={['#26242F', '#15141B']} style={FILL} />
      <LinearGradient colors={[tint(accent, 0.3), tint(accent, 0)]} start={{ x: 1, y: 0 }} end={{ x: 0.35, y: 0.9 }} style={FILL} />
      <View style={{ padding: 13 }}>
        <View className="flex-row items-center">
          {style === 'ring' ? (
            <View style={{ width: RING, height: RING, marginRight: 14, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={RING} height={RING} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
                <Circle cx={RING / 2} cy={RING / 2} r={R} stroke="rgba(255,255,255,0.14)" strokeWidth={7} fill="none" />
                <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={accent} strokeWidth={7} strokeLinecap="round" fill="none" strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - ratio)} />
              </Svg>
              <Icon name={PRAYER_ICONS[next.key]} size={27} color={accent} />
            </View>
          ) : (
            <View style={{ width: 36, height: 36, borderRadius: 18, marginRight: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(accent, 0.2) }}>
              <Icon name={PRAYER_ICONS[next.key]} size={20} color={accent} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text allowFontScaling={false} numberOfLines={1} style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>
              {title}
            </Text>
            {style === 'ring' ? <Text allowFontScaling={false} style={[big, { fontSize: 32, lineHeight: 38, color: accent }]}>{clock}</Text> : null}
            <Text allowFontScaling={false} numberOfLines={1} style={{ fontSize: 11.5, color: '#C4C2CC' }}>
              {meta}
            </Text>
          </View>
          {style === 'ring' ? null : <Text allowFontScaling={false} style={[big, { fontSize: 25, color: accent }]}>{clock}</Text>}
        </View>
        {style === 'ring' ? null : (
          <View style={{ marginTop: 11, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.15)' }}>
            <View style={{ height: 4, borderRadius: 2, width: `${ratio * 100}%`, backgroundColor: accent }} />
          </View>
        )}
        {style === 'ring' || style === 'compact' ? null : columns}
        {style === 'spiritual' ? (
          <Text allowFontScaling={false} numberOfLines={2} style={{ marginTop: 7, fontSize: 12, color: '#C4C2CC' }}>
            “{ayet.meaning}” {ayet.ref}
          </Text>
        ) : null}
      </View>
    </View>
  );

  return (
    <Pressable
      testID={`bildirim-${style}`}
      onPress={() => {
        h.select();
        onPress();
      }}
      className="active:opacity-90"
      accessibilityRole="radio"
      accessibilityLabel={`${label} stili: ${hint}`}
      accessibilityState={{ checked: active }}
    >
      <View style={{ borderRadius: 24, padding: 3, borderWidth: 2, borderColor: active ? theme.accent : 'transparent' }}>
        <View style={{ borderRadius: 19, overflow: 'hidden' }}>{body}</View>
      </View>
      <View className="mt-1.5 flex-row items-center px-2">
        <View className="flex-1">
          <Txt className="font-semibold" style={active ? { color: theme.accent } : undefined}>
            {label}
          </Txt>
          <Txt variant="small">{hint}</Txt>
        </View>
        <Icon name={active ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={active ? theme.accent : theme.textMuted} />
      </View>
    </Pressable>
  );
}
