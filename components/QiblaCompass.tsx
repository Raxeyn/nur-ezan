import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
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

/** En kısa açı farkı (-180..+180) ile sarsıntısız pusula yumuşatması */
function smoothAngle(prev: number, next: number, factor = 0.25): number {
  const delta = ((next - prev + 540) % 360) - 180;
  return (prev + delta * factor + 360) % 360;
}

const TICKS = Array.from({ length: 24 }, (_, i) => i * 15);
const CARDINALS: { deg: number; label: string; major?: boolean }[] = [
  { deg: 0, label: 'K', major: true },
  { deg: 45, label: 'KD' },
  { deg: 90, label: 'D', major: true },
  { deg: 135, label: 'GD' },
  { deg: 180, label: 'G', major: true },
  { deg: 225, label: 'GB' },
  { deg: 270, label: 'B', major: true },
  { deg: 315, label: 'KB' },
];

export function QiblaCompass() {
  const { location } = usePrayer();
  const theme = useTheme();
  const h = useHaptics();
  const [heading, setHeading] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [status, setStatus] = useState<'loading' | 'active' | 'unavailable'>('loading');
  const [alignedNotified, setAlignedNotified] = useState(false);
  const smoothRef = useRef<number | null>(null);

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
          const raw = data.trueHeading >= 0 ? data.trueHeading : data.magHeading;
          if (raw < 0 || Number.isNaN(raw)) return;
          const next = smoothRef.current === null ? raw : smoothAngle(smoothRef.current, raw, 0.3);
          smoothRef.current = next;
          setHeading(next);
          setAccuracy(data.accuracy);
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
  const alignedColor = '#4ADE80';
  const dialRotate = heading !== null ? -heading : 0;

  useEffect(() => {
    if (isAligned && !alignedNotified) {
      h.success();
      setAlignedNotified(true);
    } else if (!isAligned && alignedNotified) {
      setAlignedNotified(false);
    }
  }, [isAligned, alignedNotified, h]);

  return (
    <GlassCard highlight={isAligned}>
      <View className="flex-row items-center justify-between">
        <View>
          <Txt variant="accent">GERÇEK KIBLE PUSULASI</Txt>
          <Txt variant="small" className="mt-0.5">
            {location.label} · Kâbe {Math.round(qiblaAngle)}°
            {heading !== null ? ` · Yön ${Math.round(heading)}°` : ''}
          </Txt>
        </View>
        <Ionicons
          name={isAligned ? 'checkmark-circle' : 'compass'}
          size={24}
          color={isAligned ? alignedColor : theme.accent}
        />
      </View>

      <View className="my-4 items-center justify-center">
        <Svg width={210} height={210} viewBox="0 0 210 210">
          {/* Telefonun baktığı yön (sabit üst işaretçi) */}
          <Polygon points="105,4 98,17 112,17" fill={isAligned ? alignedColor : '#F7F1E3'} />

          <G rotation={dialRotate} origin="105, 105">
            <Circle
              cx={105}
              cy={105}
              r={84}
              stroke={isAligned ? alignedColor : theme.glassBorder}
              strokeWidth={2.5}
              fill="rgba(0,0,0,0.28)"
            />
            <Circle cx={105} cy={105} r={62} stroke="rgba(255,255,255,0.08)" strokeWidth={1} fill="none" />

            {/* 360° Pusula Derece Çizgileri */}
            {TICKS.map((deg) => {
              const major = deg % 45 === 0;
              return (
                <G key={deg} rotation={deg} origin="105, 105">
                  <Line
                    x1={105}
                    y1={22}
                    x2={105}
                    y2={major ? 31 : 27}
                    stroke={deg === 0 ? '#EF4444' : major ? theme.textMuted : 'rgba(255,255,255,0.22)'}
                    strokeWidth={major ? 2 : 1}
                  />
                </G>
              );
            })}

            {/* Ana ve Ara Yönler */}
            {CARDINALS.map((c) => {
              const r = 68;
              const rad = toRad(c.deg - 90);
              const x = 105 + r * Math.cos(rad);
              const y = 105 + r * Math.sin(rad) + 4;
              return (
                <SvgText
                  key={c.label}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  fill={c.deg === 0 ? '#EF4444' : c.major ? theme.text : theme.textMuted}
                  fontSize={c.major ? 12 : 9}
                  fontWeight={c.major ? 'bold' : 'normal'}
                >
                  {c.label}
                </SvgText>
              );
            })}

            {/* Kâbe (Kıble) İbresi */}
            <G rotation={qiblaAngle} origin="105, 105">
              <Line
                x1={105}
                y1={105}
                x2={105}
                y2={36}
                stroke={isAligned ? alignedColor : theme.accent}
                strokeWidth={4}
                strokeLinecap="round"
              />
              <Polygon points="105,24 97,40 113,40" fill={isAligned ? alignedColor : theme.accent} />
              {/* Küçük Kâbe sembolü */}
              <Rect x={99} y={42} width={12} height={12} rx={2} fill="#141824" stroke={theme.accent} strokeWidth={1.5} />
              <Line x1={99} y1={46} x2={111} y2={46} stroke={theme.accent} strokeWidth={1.5} />
            </G>
          </G>

          <Circle cx={105} cy={105} r={7} fill={isAligned ? alignedColor : theme.accent} />
          <Circle cx={105} cy={105} r={3} fill="#0B0E1A" />
        </Svg>
      </View>

      <Txt variant="small" className="text-center" style={{ color: isAligned ? alignedColor : theme.textMuted }}>
        {status === 'unavailable'
          ? `Pusula sensörü kullanılamıyor. Kâbe yönü kuzeyden saat yönünde ${Math.round(qiblaAngle)}°.`
          : heading === null
            ? 'Pusula sensörü başlatılıyor… Telefonu yatay tutup 8 çizerek kalibre edin.'
            : isAligned
              ? 'Kıble yönü tam hizalandı 🕋'
              : `Kıble için ${Math.abs(Math.round(diff))}° ${diff > 0 ? 'sağa' : 'sola'} dönün`}
      </Txt>
      {status === 'active' && accuracy !== null && accuracy < 2 ? (
        <Txt variant="small" className="mt-1 text-center" style={{ color: theme.accentSoft }}>
          Hassasiyet düşük: Telefonu havada 8 çizerek kalibre edebilirsiniz.
        </Txt>
      ) : null}
    </GlassCard>
  );
}
