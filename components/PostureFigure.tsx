import { memo } from 'react';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import type { Posture } from '@/data/namaz';

type Seg = [number, number, number, number];
interface Fig {
  head: [number, number];
  lines: Seg[];
  arms: number[];
}

const FIGS: Record<Posture, Fig> = {
  niyet: { head: [50, 15], lines: [[50, 23, 50, 58], [50, 58, 44, 92], [50, 58, 56, 92]], arms: [50, 30, 44, 50, 44, 56] },
  kiyam: { head: [50, 15], lines: [[50, 23, 50, 58], [50, 58, 44, 92], [50, 58, 56, 92]], arms: [50, 30, 40, 44, 54, 48] },
  ruku: { head: [79, 37], lines: [[30, 42, 71, 40], [30, 42, 31, 92]], arms: [64, 41, 46, 54, 33, 64] },
  kavme: { head: [50, 15], lines: [[50, 23, 50, 58], [50, 58, 44, 92], [50, 58, 56, 92]], arms: [50, 30, 45, 46, 45, 56] },
  secde: { head: [80, 84], lines: [[30, 58, 72, 80], [30, 58, 36, 90], [36, 90, 12, 91]], arms: [64, 75, 70, 92, 80, 92] },
  celse: { head: [48, 30], lines: [[48, 38, 46, 70], [46, 70, 78, 74], [78, 74, 50, 91]], arms: [48, 46, 64, 62, 76, 68] },
  kade: { head: [48, 30], lines: [[48, 38, 46, 70], [46, 70, 78, 74], [78, 74, 50, 91]], arms: [48, 46, 64, 62, 76, 68] },
  selam: { head: [52, 30], lines: [[48, 38, 46, 70], [46, 70, 78, 74], [78, 74, 50, 91]], arms: [48, 46, 64, 62, 76, 68] },
};

/** Basit çizgi figürlerle duruş gösterimi (görsel varlık gerektirmez, çok hafif). */
export const PostureFigure = memo(function PostureFigure({ posture, color, size = 150 }: { posture: Posture; color: string; size?: number }) {
  const f = FIGS[posture];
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
