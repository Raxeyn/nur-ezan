import { View } from 'react-native';
import { CountdownRing } from '@/components/CountdownRing';
import { PrayerTimesCard } from '../PrayerTimesCard';
import type { HomeViewProps } from './shared';

/** Dolan halka ve altında vakit listesi. */
export function HalkaView({ today, current, next, lite, motion, preview, onTick }: HomeViewProps) {
  return (
    <View>
      <View style={{ alignItems: 'center', marginBottom: 22, marginTop: 4 }}>
        <CountdownRing current={current} next={next} lite={lite} motion={motion} preview={preview} onTick={onTick} />
      </View>
      <PrayerTimesCard today={today} current={current} next={next} />
    </View>
  );
}
