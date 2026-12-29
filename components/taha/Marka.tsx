import { Image } from 'react-native';

/** Uygulamanın işareti, telefondaki simgeyle aynı resim (scripts/icon-art.py üretir). */
export function MarkaSimge({ size }: { size: number }) {
  return <Image source={require('../../assets/images/marka-simge.png')} style={{ width: size, height: size, borderRadius: size * 0.28 }} accessible={false} />;
}

/** Aynı hilal ve cami, zeminsiz: koyu kartların üstüne konur. */
export function MarkaCami({ size }: { size: number }) {
  return <Image source={require('../../assets/images/marka-cami.png')} style={{ width: size, height: size }} resizeMode="contain" accessible={false} />;
}
