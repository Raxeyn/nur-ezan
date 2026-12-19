import { memo } from 'react';
import Svg, { Circle, Ellipse, Line, Path } from 'react-native-svg';
import type { Hoca, Posture } from '@/data/namaz';

/**
 * Erkek ve kadın kılışına göre ayrılmış anatomik insan figürü (takke / başörtüsü + cübbe/elbise silüeti).
 * Çöp adam yerine gerçek insan oranlarında net duruş gösterimi sağlar.
 */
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
  const isFemale = hoca === 'kadin';
  const bodyFill = color;
  const accentShade = 'rgba(11, 14, 26, 0.35)';

  const renderHead = (cx: number, cy: number, r = 7.5) => (
    <>
      <Circle cx={cx} cy={cy} r={r} fill={bodyFill} />
      {isFemale ? (
        // Başörtüsü / Eşarp silüeti
        <Path
          d={`M ${cx - r - 1} ${cy + 1} C ${cx - r - 2} ${cy - r - 2}, ${cx + r + 2} ${cy - r - 2}, ${cx + r + 1} ${cy + 2} L ${cx + r + 3} ${cy + r + 7} Q ${cx} ${cy + r + 4} ${cx - r - 2} ${cy + r + 6} Z`}
          fill={bodyFill}
          opacity={0.92}
        />
      ) : (
        // Takke silüeti
        <Path
          d={`M ${cx - r + 0.5} ${cy - 2} A ${r} ${r} 0 0 1 ${cx + r - 0.5} ${cy - 2} Z`}
          fill={accentShade}
        />
      )}
    </>
  );

  const renderPosture = () => {
    switch (posture) {
      case 'niyet':
      case 'kavme':
        return (
          <>
            {renderHead(50, 16)}
            {/* Gövde / Omuzlar */}
            <Path
              d={
                isFemale
                  ? 'M 40 27 Q 50 24 60 27 L 64 78 Q 50 81 36 78 Z'
                  : 'M 39 27 Q 50 24 61 27 L 59 58 L 41 58 Z'
              }
              fill={bodyFill}
            />
            {/* Bacaklar / Ayaklar */}
            {!isFemale ? (
              <>
                <Path d="M 42 57 L 40 90 L 46 90 L 49 57 Z" fill={bodyFill} />
                <Path d="M 51 57 L 54 90 L 60 90 L 58 57 Z" fill={bodyFill} />
              </>
            ) : (
              <Path d="M 41 78 L 40 91 L 60 91 L 59 78 Z" fill={bodyFill} />
            )}
            {/* Yanlarda serbest kollar */}
            <Path d="M 39 28 L 35 55 L 39 56 L 42 32 Z" fill={bodyFill} opacity={0.85} />
            <Path d="M 61 28 L 65 55 L 61 56 L 58 32 Z" fill={bodyFill} opacity={0.85} />
          </>
        );

      case 'kiyam':
        return (
          <>
            {renderHead(50, 16)}
            {/* Gövde */}
            <Path
              d={
                isFemale
                  ? 'M 40 27 Q 50 24 60 27 L 64 80 Q 50 82 36 80 Z'
                  : 'M 39 27 Q 50 24 61 27 L 59 58 L 41 58 Z'
              }
              fill={bodyFill}
            />
            {!isFemale ? (
              <>
                <Path d="M 42 57 L 40 90 L 46 90 L 49 57 Z" fill={bodyFill} />
                <Path d="M 51 57 L 54 90 L 60 90 L 58 57 Z" fill={bodyFill} />
              </>
            ) : (
              <Path d="M 41 80 L 40 91 L 60 91 L 59 80 Z" fill={bodyFill} />
            )}
            {/* Eller: Kadın göğüs üstünde, Erkek göbek altında */}
            <Path
              d={
                isFemale
                  ? 'M 40 29 L 36 39 L 55 39 L 55 35 L 43 35 Z'
                  : 'M 40 29 L 36 46 L 55 49 L 55 45 L 42 43 Z'
              }
              fill={accentShade}
            />
            <Path
              d={
                isFemale
                  ? 'M 60 29 L 64 39 L 45 39 L 45 35 L 57 35 Z'
                  : 'M 60 29 L 64 46 L 45 49 L 45 45 L 58 43 Z'
              }
              fill={accentShade}
            />
          </>
        );

      case 'ruku':
        return (
          <>
            {/* Yan profilden rükû: Erkek sırtı 90° düz, Kadın biraz daha hafif eğik */}
            {renderHead(isFemale ? 75 : 79, isFemale ? 31 : 38, 7)}
            <Path
              d={
                isFemale
                  ? 'M 32 45 Q 52 38 69 32 L 71 42 Q 52 49 36 56 Z'
                  : 'M 28 38 L 72 36 L 72 47 L 32 51 Z'
              }
              fill={bodyFill}
            />
            {/* Bacak */}
            <Path d="M 29 44 L 30 91 L 39 91 L 38 48 Z" fill={bodyFill} />
            {/* Ayak */}
            <Ellipse cx={37} cy={91} rx={6} ry={2.5} fill={bodyFill} />
            {/* Kol diz üzerinde */}
            <Path
              d={
                isFemale
                  ? 'M 62 38 L 48 54 L 37 64 L 40 67 L 53 56 L 67 42 Z'
                  : 'M 66 42 L 50 56 L 36 65 L 39 69 L 55 59 L 70 46 Z'
              }
              fill={accentShade}
            />
          </>
        );

      case 'secde':
        return (
          <>
            {/* Yan profilden secde: Erkek kolları açık ve yüksek, Kadın toplu */}
            {renderHead(isFemale ? 75 : 80, 84, 6.8)}
            <Path
              d={
                isFemale
                  ? 'M 32 69 Q 52 68 70 80 L 66 88 Q 48 80 32 82 Z'
                  : 'M 27 56 Q 52 59 75 78 L 70 86 Q 48 70 28 70 Z'
              }
              fill={bodyFill}
            />
            {/* Diz ve baldır yerde */}
            <Path
              d={
                isFemale
                  ? 'M 32 72 L 42 89 L 15 91 L 15 86 L 36 84 L 27 72 Z'
                  : 'M 28 60 L 40 89 L 13 91 L 13 86 L 34 84 L 23 63 Z'
              }
              fill={bodyFill}
            />
            {/* Kol ve el yere */}
            <Path
              d={
                isFemale
                  ? 'M 61 78 L 66 91 L 74 91 L 68 77 Z'
                  : 'M 64 72 L 69 91 L 79 91 L 72 72 Z'
              }
              fill={accentShade}
            />
          </>
        );

      case 'celse':
      case 'kade':
      case 'selam':
        return (
          <>
            {renderHead(posture === 'selam' ? 50 : 48, 30, 7.2)}
            {/* Oturan gövde */}
            <Path
              d={
                isFemale
                  ? 'M 39 40 Q 48 37 57 40 L 62 74 L 36 74 Z'
                  : 'M 39 40 Q 48 37 57 40 L 58 72 L 38 72 Z'
              }
              fill={bodyFill}
            />
            {/* Dizler kıvrık oturuş */}
            <Path
              d={
                isFemale
                  ? 'M 37 72 L 74 75 L 74 84 L 32 90 L 32 82 Z'
                  : 'M 39 70 L 76 72 L 76 82 L 45 90 L 38 83 Z'
              }
              fill={bodyFill}
            />
            {/* Kol diz üstüne */}
            <Path d="M 52 44 L 64 62 L 72 72 L 67 74 L 58 64 L 47 47 Z" fill={accentShade} />
          </>
        );
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Line x1={6} y1={93} x2={94} y2={93} stroke={color} strokeOpacity={0.25} strokeWidth={2} strokeLinecap="round" />
      {renderPosture()}
    </Svg>
  );
});
