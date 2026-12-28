import type { ComponentType } from 'react';
import { View } from 'react-native';
import { Txt } from '@/components/Txt';
import type { HomeViewId } from '@/constants/homeViews';
import { useMotion } from '@/hooks/useMotion';
import { prayerRows } from '@/services/dayGeometry';
import { AkisView } from './views/AkisView';
import { CiniView } from './views/CiniView';
import { HalkaView } from './views/HalkaView';
import { KadranView } from './views/KadranView';
import { MihrapView } from './views/MihrapView';
import { SiluetView } from './views/SiluetView';
import { TakvimView } from './views/TakvimView';
import { TespihView } from './views/TespihView';
import { UfukView } from './views/UfukView';
import { YaziView } from './views/YaziView';
import type { HomeViewProps } from './views/shared';

const VIEWS: Record<HomeViewId, ComponentType<HomeViewProps>> = {
  ufuk: UfukView,
  halka: HalkaView,
  kadran: KadranView,
  siluet: SiluetView,
  mihrap: MihrapView,
  cini: CiniView,
  akis: AkisView,
  yazi: YaziView,
  takvim: TakvimView,
  tespih: TespihView,
};

/** Ana ekranın üst bölümü: seçili görünümde geri sayım ve günün vakitleri. */
export function HomeHero({ view, ...props }: Omit<HomeViewProps, 'rows' | 'motion'> & { view: HomeViewId }) {
  const motion = useMotion();
  if (!props.next || !props.today) {
    return (
      <View className="items-center justify-center" style={{ height: 240 }}>
        <Txt variant="muted">Vakit bilgisi bekleniyor…</Txt>
      </View>
    );
  }
  const View_ = VIEWS[view];
  return <View_ {...props} motion={motion} rows={prayerRows(props.today, props.current, props.next)} />;
}
