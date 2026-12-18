import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { GlassCard } from '@/components/GlassCard';
import { Txt } from '@/components/Txt';
import { usePrayer } from '@/context/PrayerContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';

const KAABA_LAT = 21.422487;
const KAABA_LNG = 39.826206;

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number) {
  return (rad * 180) / Math.PI;
}

/** Konumdan Kâbe'ye (21.4225° N, 39.8262° E) büyük daire açısını (0-360°) hesaplar. */
export function calculateQiblaBearing(lat: number, lng: number): number {
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA_LAT);
  const dLambda = toRad(KAABA_LNG - lng);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function QiblaCompass() {
  const { location } = usePrayer();
  const theme = useTheme();
  const h = useHaptics();
  const [heading, setHeading] = useState<number | null>(null);
  const [status, setStatus] = useState<'loading' | 'active' | 'unavailable'>('loading');
  const [alignedNotified, setAlignedNotified] = useState(false);

  const qiblaAngle = useMemo(
    () => calculateQiblaBearing(location.latitude, location.longitude),
    [location.latitude, location.longitude],
  );

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let mounted = true;

    (async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (!perm.granted) {
          const req = await Location.requestForegroundPermissionsAsync();
          if (!req.granted) {
            if (mounted) setStatus('unavailable');
            return;
          }
        }
        sub = await Location.watchHeadingAsync((data) => {
          if (!mounted) return;
          const deg = data.trueHeading >= 0 ? data.trueHeading : data.magHeading;
          setHeading(deg);
          setStatus('active');
        });
      } catch {
        if (mounted) setStatus('unavailable');
      }
    })();

    return () => {
      mounted = false;
      sub?.remove();
    };
  }, []);

  const diff = heading !== null ? ((qiblaAngle - heading + 540) % 360) - 180 : 0;
  const isAligned = heading !== null && Math.abs(diff) <= 5;

  useEffect(() => {
    if (isAligned && !alignedNotified) {
      h.success();
      setAlignedNotified(true);
    } else if (!isAligned && alignedNotified) {
      setAlignedNotified(false);
    }
  }, [isAligned, alignedNotified, h]);

  const alignedColor = '#4ADE80';
  const dialRotate = heading !== null ? -heading : 0;

  return (
    <GlassCard highlight={isAligned}>
      <View className="flex-row items-center justify-between">
        <View>
          <Txt variant="accent">KIBLE PUSULASI</Txt>
          <Txt variant="small" className="mt-0.5">
            {location.label} · Kâbe açısı {Math.round(qiblaAngle)}°
          </Txt>
        </View>
        <Ionicons
          name={isAligned ? 'checkmark-circle' : 'compass-outline'}
          size={24}
          color={isAligned ? alignedColor : theme.accent}
        />
      </View>

      <View className="my-4 items-center justify-center">
        <Svg width={180} height={180} viewBox="0 0 180 180">
          {/* Sabit üst hedef oku */}
          <Polygon points="90,6 84,18 96,18" fill={isAligned ? alignedColor : theme.accent} />

          <G rotation={dialRotate} origin="90, 90">
            <Circle
              cx={90}
              cy={90}
              r={72}
              stroke={isAligned ? alignedColor : theme.glassBorder}
              strokeWidth={2}
              fill="rgba(0,0,0,0.22)"
            />
            <SvgText x={90} y={32} textAnchor="middle" fill={theme.textMuted} fontSize={12} fontWeight="bold">
              K
            </SvgText>
            <SvgText x={150} y={94} textAnchor="middle" fill={theme.textMuted} fontSize={11}>
              D
            </SvgText>
            <SvgText x={90} y={156} textAnchor="middle" fill={theme.textMuted} fontSize={11}>
              G
            </SvgText>
            <SvgText x={30} y={94} textAnchor="middle" fill={theme.textMuted} fontSize={11}>
              B
            </SvgText>

            {/* Kıble yönü oku */}
            <G rotation={qiblaAngle} origin="90, 90">
              <Line
                x1={90}
                y1={90}
                x2={90}
                y2={30}
                stroke={isAligned ? alignedColor : theme.accent}
                strokeWidth={3.5}
                strokeLinecap="round"
              />
              <Polygon
                points="90,22 83,36 97,36"
                fill={isAligned ? alignedColor : theme.accent}
              />
            </G>
          </G>

          <Circle cx={90} cy={90} r={6} fill={theme.accent} />
        </Svg>
      </View>

      <Txt variant="small" className="text-center" style={{ color: isAligned ? alignedColor : theme.textMuted }}>
        {status === 'unavailable'
          ? `Pusula sensörü kullanılamıyor. Kâbe yönü kuzeyden saat yönünde ${Math.round(qiblaAngle)}°.`
          : heading === null
            ? 'Pusula kalibre ediliyor… Telefonu yatay tutun.'
            : isAligned
              ? 'Kıble yönü hizalandı 🕋'
              : `Kıble için ${Math.abs(Math.round(diff))}° ${diff > 0 ? 'sağa' : 'sola'} dönün`}
      </Txt>
    </GlassCard>
  );
}
