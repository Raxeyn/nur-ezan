import type { LucideIcon, LucideProps } from 'lucide-react-native';
import type { ReactNode } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

/** Lucide'de bulunmayan simgeler; aynı 24'lük ızgara ve çizgi kalınlığıyla çizildi. */
function glyph(draw: (p: { stroke: string; strokeWidth: number; fill: string; fillOpacity: number }) => ReactNode): LucideIcon {
  const Glyph = ({ size = 24, color = '#000', strokeWidth = 2, fill = 'none', fillOpacity = 1 }: LucideProps) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
      {draw({ stroke: String(color), strokeWidth: Number(strokeWidth), fill: String(fill), fillOpacity: Number(fillOpacity) })}
    </Svg>
  );
  return Glyph as unknown as LucideIcon;
}

/** Kubbe ve iki minare */
export const Mosque = glyph((p) => (
  <>
    <Path {...p} d="M7 21v-7.2C7 10.4 9.6 9 12 6.4c2.4 2.6 5 4 5 7.4V21z" />
    <Path {...p} fill="none" d="M12 6.4V3.2M3.4 21V9.4M20.6 21V9.4M2 21h20M10.4 21v-3a1.6 1.6 0 0 1 3.2 0v3" />
    <Circle {...p} fill={p.stroke} fillOpacity={1} strokeWidth={0} cx={3.4} cy={7.2} r={1.25} />
    <Circle {...p} fill={p.stroke} fillOpacity={1} strokeWidth={0} cx={20.6} cy={7.2} r={1.25} />
  </>
));

const BEADS = Array.from({ length: 11 }, (_, i) => {
  const a = ((i + 0.5) / 12) * Math.PI * 2 + Math.PI / 2 + Math.PI / 12;
  return { x: 12 + 7 * Math.cos(a), y: 9.6 + 7 * Math.sin(a) };
});

/** Taneler ve imame */
export const Tesbih = glyph((p) => (
  <>
    {BEADS.map((b, i) => (
      <Circle key={i} {...p} strokeWidth={p.strokeWidth * 0.72} cx={b.x} cy={b.y} r={1.45} />
    ))}
    <Path {...p} fill="none" d="M12 17.4v2.2M10.6 22.2 12 19.6l1.4 2.6" />
  </>
));

/** Kâbe: örtü kuşağı ve kapı */
export const Kaaba = glyph((p) => (
  <>
    <Path {...p} d="M12 2.4 21 6v11.8l-9 3.8-9-3.8V6z" />
    <Path {...p} fill="none" strokeWidth={p.strokeWidth * 0.8} d="M3 6l9 3.6L21 6M12 9.6v12" />
    <Path d="M3 8.6l9 3.7 9-3.7v3l-9 3.7-9-3.7z" fill={p.stroke} />
  </>
));
