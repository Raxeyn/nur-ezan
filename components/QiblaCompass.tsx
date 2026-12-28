import {  } from './Icon';
import * as Location from 'expo-location';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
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
const CARDINALS = [
  { deg: 0, label: 'K' },
  { deg: 90, label: 'D' },
  { deg: 180, label: 'G' },
  { deg: 270, label: 'B' },
];
/** Çizim merkezi */
const C0 = 132;

/** Yalnızca ekranda olduğu sürece kurulmalı: pusula sensörü açık kaldıkça pil harcar. */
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
  const tone = isAligned ? theme.success : theme.accent;
  const dialRotate = heading !== null ? -heading : 0;

  useEffect(() => {
    if (isAligned && !alignedNotified) {
      h.success();
      setAlignedNotified(true);
    } else if (!isAligned && alignedNotified) {
      setAlignedNotified(false);
    }
  }, [isAligned, alignedNotified, h]);

  const status_ =
    status === 'unavailable'
      ? { title: `Kuzeyden ${Math.round(qiblaAngle)}° sağa`, note: 'Bu telefonda pusula sensörü kullanılamıyor. Yönü başka bir pusulayla bulabilirsin.' }
      : heading === null
        ? { title: 'Pusula başlatılıyor', note: 'Telefonu yere paralel tut.' }
        : isAligned
          ? { title: 'Kıbleye dönüksün', note: 'Allah kabul etsin.' }
          : { title: `${Math.abs(Math.round(diff))}° ${diff > 0 ? 'sağa' : 'sola'} dön`, note: 'Telefonu yere paralel tut.' };

  return (
    <View className="items-center">
      <Txt variant="muted">
        {location.label} · Kâbe yönü {Math.round(qiblaAngle)}°
      </Txt>
      <View className="my-5" accessible accessibilityLabel={`Kıble pusulası. ${status_.title}`}>
        <Svg width={264} height={264} viewBox="0 0 264 264">
          <Polygon points="132,2 124,17 140,17" fill={tone} />
          <Circle cx={C0} cy={C0} r={110} stroke={isAligned ? theme.success : theme.accent} strokeOpacity={isAligned ? 1 : 0.35} strokeWidth={2} fill={theme.glass} />
          <G rotation={dialRotate} origin="132, 132">
            {TICKS.map((deg) => (
              <G key={deg} rotation={deg} origin="132, 132">
                <Line x1={C0} y1={28} x2={C0} y2={deg % 90 === 0 ? 40 : 34} stroke={deg % 90 === 0 ? theme.text : theme.textMuted} strokeOpacity={deg % 90 === 0 ? 0.9 : 0.4} strokeWidth={deg % 90 === 0 ? 2 : 1} />
              </G>
            ))}
            {CARDINALS.map((c) => {
              const rad = toRad(c.deg - 90);
              return (
                <SvgText key={c.label} x={C0 + 78 * Math.cos(rad)} y={C0 + 78 * Math.sin(rad) + 5} textAnchor="middle" fill={c.deg === 0 ? theme.accent : theme.textMuted} fontSize={15} fontWeight="bold">
                  {c.label}
                </SvgText>
              );
            })}
            <G rotation={qiblaAngle} origin="132, 132">
              <Line x1={C0} y1={C0} x2={C0} y2={62} stroke={tone} strokeWidth={4} strokeLinecap="round" />
              {/* Kâbe */}
              <Rect x={C0 - 15} y={30} width={30} height={30} rx={5} fill="#0B0B0F" stroke={tone} strokeWidth={2} />
              <Line x1={C0 - 15} y1={40} x2={C0 + 15} y2={40} stroke="#E9C46A" strokeWidth={3} />
            </G>
          </G>
          <Circle cx={C0} cy={C0} r={7} fill={tone} />
        </Svg>
      </View>
      <Txt className="text-center text-xl font-bold" style={{ color: isAligned ? theme.success : theme.text }}>
        {status_.title}
      </Txt>
      <Txt variant="muted" className="mt-1 text-center">
        {status === 'active' && accuracy !== null && accuracy < 2 ? 'Hassasiyet düşük: telefonu havada 8 çizerek ayarla ve metalden uzak tut.' : status_.note}
      </Txt>
    </View>
  );
}
