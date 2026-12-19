import { memo } from 'react';
import { Image, type ImageSourcePropType } from 'react-native';
import type { Hoca, Posture } from '@/data/namaz';

type PoseKey = 'tekbir' | 'kiyam' | 'ruku' | 'secde' | 'kade';

const POSE_IMAGES: Record<Hoca, Record<PoseKey, ImageSourcePropType>> = {
  erkek: {
    tekbir: require('../assets/images/namaz/erkek_tekbir.png'),
    kiyam: require('../assets/images/namaz/erkek_kiyam.png'),
    ruku: require('../assets/images/namaz/erkek_ruku.png'),
    secde: require('../assets/images/namaz/erkek_secde.png'),
    kade: require('../assets/images/namaz/erkek_kade.png'),
  },
  kadin: {
    tekbir: require('../assets/images/namaz/kadin_tekbir.png'),
    kiyam: require('../assets/images/namaz/kadin_kiyam.png'),
    ruku: require('../assets/images/namaz/kadin_ruku.png'),
    secde: require('../assets/images/namaz/kadin_secde.png'),
    kade: require('../assets/images/namaz/kadin_kade.png'),
  },
};

function mapPosture(p: Posture): PoseKey {
  if (p === 'niyet' || p === 'kavme') return 'tekbir';
  if (p === 'celse' || p === 'selam') return 'kade';
  return p;
}

/** Erkek ve kadın kılışına göre seccade üzerinde çizilmiş gerçek illüstrasyon duruşları. */
export const PostureFigure = memo(function PostureFigure({
  posture,
  hoca = 'erkek',
  size = 150,
}: {
  posture: Posture;
  hoca?: Hoca;
  color?: string;
  size?: number;
}) {
  const src = POSE_IMAGES[hoca][mapPosture(posture)];
  return <Image source={src} style={{ width: size, height: size }} resizeMode="contain" />;
});
