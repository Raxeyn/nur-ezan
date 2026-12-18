import { memo } from 'react';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import type { Hoca, Posture } from '@/data/namaz';

type Seg = [number, number, number, number];
interface Fig {
  head: [number, number];
  lines: Seg[];
  arms: number[];
}

const MALE_FIGS: Record<Posture, Fig> = {
  niyet: { head: [50, 15], lines: [[50, 23, 50, 58], [50, 58, 44, 92], [50, 58, 56, 92]], arms: [50, 30, 44, 50, 44, 56] },
  // Erkek: eller göbek altında bağlı
  kiyam: { head: [50, 15], lines: [[50, 23, 50, 58], [50, 58, 44, 92], [50, 58, 56, 92]], arms: [50, 30, 40, 46, 54, 52] },
  // Erkek: sırt düz, kollar açık dizleri kavrar
  ruku: { head: [79, 37], lines: [[30, 42, 71, 40], [30, 42, 31, 92]], arms: [64, 41, 46, 54, 33, 64] },
  kavme: { head: [50, 15], lines: [[50, 23, 50, 58], [50, 58, 44, 92], [50, 58, 56, 92]], arms: [50, 30, 45, 46, 45, 56] },
  // Erkek: secde açık (dirsekler yerden ve yanlardan ayrık)
  secde: { head: [80, 84], lines: [[30, 58, 72, 80], [30, 58, 36, 90], [36, 90, 12, 91]], arms: [64, 75, 70, 92, 80, 92] },
  celse: { head: [48, 30], lines: [[48, 38, 46, 70], [46, 70, 78, 74], [78, 74, 50, 91]], arms: [48, 46, 64, 62, 76, 68] },
  kade: { head: [48, 30], lines: [[48, 38, 46, 70], [46, 70, 78, 74], [78, 74, 50, 91]], arms: [48, 46, 64, 62, 76, 68] },
  selam: { head: [52, 30], lines: [[48, 38, 46, 70], [46, 70, 78, 74], [78, 74, 50, 91]], arms: [48, 46, 64, 62, 76, 68] },
};

const FEMALE_FIGS: Record<Posture, Fig> = {
  niyet: { head: [50, 15], lines: [[50, 23, 50, 58], [50, 58, 46, 92], [50, 58, 54, 92]], arms: [50, 30, 45, 48, 45, 54] },
  // Kadın: eller göğüs üzerinde bağlı
  kiyam: { head: [50, 15], lines: [[50, 23, 50, 58], [50, 58, 46, 92], [50, 58, 54, 92]], arms: [50, 30, 42, 35, 54, 37] },
  // Kadın: rükûda biraz daha az eğilir, kollar yanlara yakın
  ruku: { head: [76, 29], lines: [[34, 48, 69, 34], [34, 48, 35, 92]], arms: [60, 38, 47, 50, 37, 62] },
  kavme: { head: [50, 15], lines: [[50, 23, 50, 58], [50, 58, 46, 92], [50, 58, 54, 92]], arms: [50, 30, 46, 46, 46, 56] },
  // Kadın: secdede kollar ve gövde toplu
  secde: { head: [74, 85], lines: [[36, 70, 67, 83], [36, 70, 40, 91], [40, 91, 16, 91]], arms: [58, 79, 64, 91, 74, 91] },
  celse: { head: [48, 32], lines: [[48, 40, 46, 72], [46, 72, 76, 82], [76, 82, 32, 91]], arms: [48, 48, 62, 66, 72, 74] },
  // Kadın: ayaklar sağ tarafa çıkarılıp oturulur
  kade: { head: [48, 32], lines: [[48, 40, 46, 72], [46, 72, 76, 82], [76, 82, 32, 91]], arms: [48, 48, 62, 66, 72, 74] },
  selam: { head: [52, 32], lines: [[48, 40, 46, 72], [46, 72, 76, 82], [76, 82, 32, 91]], arms: [48, 48, 62, 66, 72, 74] },
};

/** Erkek ve kadın kılışına göre ayrılmış hafif SVG duruş figürleri. */
export const PostureFigure = memo(function PostureFigure({
  posture,
  hoca = 'erkek',
  color,
  size = 150,
}: {
  posture: Posture;
  hoca?: Hoca;
  color: string;
  size?: number;
}) {
  const f = (hoca === 'kadin' ? FEMALE_FIGS : MALE_FIGS)[posture];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Line x1={4} y1={94} x2={96} y2={94} stroke={color} strokeOpacity={0.25} strokeWidth={1.5} strokeLinecap="round" />
      <Circle cx={f.head[0]} cy={f.head[1]} r={7} fill={color} />
      {f.lines.map((l, i) => (
        <Line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke={color} strokeWidth={5} strokeLinecap="round" />
      ))}
      <Polyline points={f.arms.join(',')} stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
});
