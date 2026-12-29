import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { useLoop, useMotion } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';

// scripts/icon-art.py ile aynı çizgiler (yazı birimi, y yukarı)
const HE = 'M256 439Q269 457 272 431Q273 421 277 392Q281 363 287 313Q293 264 296.5 234.5Q300 205 301 196Q309 115 335 99Q350 88 379 90L383 90.3L383 .3L379 0Q323 -4 296 28Q268 62 258 147Q230 94 200 82Q178 74 139 81Q97 89 80 103Q61 119 64 138Q67 160 83 192Q100 226 109 235Q162 286 235 325Q232 366 232 386Q232 406 241 418ZM242 264Q164 242 130 197Q126 191 133 187Q153 177 180 175.5Q207 174 241 181Q246 182 252 188Q251 204 248.5 223Q246 242 242 264Z';
const TA = 'M0 90Q21 91 37.5 93Q54 95 66 96L118 146Q136 164 158 180Q303 296 375 316Q413 327 436 318Q472 305 501 250Q507 239 502 221Q484 158 451 107Q427 71 353 53Q262 32 173.5 18.5Q85 5 0 0ZM340 226Q330 226 319 223Q220 192 127 100Q223 108 300 122Q377 136 435 157Q442 159 438 164Q397 224 340 226Z';
const FLAME = 'M134 208C72 236 40 300 50 376C62 462 138 520 132 700C226 610 250 480 226 376C208 296 178 240 134 208Z';

const BOX = '0 0 960 820';
const RATIO = 820 / 960;
const PLACE = 'translate(8 800) scale(1 -1)';

/** Uygulamanın işareti: "طه" yazısında ط harfinin dikmesi ateştir. Alev, animasyon açıksa sakince nefes alır. */
export function TahaMark({ size, ink }: { size: number; ink?: string }) {
  const theme = useTheme();
  const t = useLoop(useMotion(), 1700);
  const color = ink ?? theme.text;
  const flame = useAnimatedStyle(() => ({ opacity: 1 - t.value * 0.14, transform: [{ scaleY: 1 + t.value * 0.05 }, { skewX: `${(t.value - 0.5) * 3}deg` }] }));
  const box = { width: size, height: size * RATIO };
  return (
    <View style={box} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg {...box} viewBox={BOX}>
        <G transform={PLACE}>
          <Path d={HE} fill={color} fillRule="evenodd" />
          <Path d={TA} fill={color} fillRule="evenodd" transform="translate(379 0)" />
        </G>
      </Svg>
      {/* Alev fitilinden (yazının ortası) salınır */}
      <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: '54% 72%' }, flame]}>
        <Svg {...box} viewBox={BOX}>
          <Defs>
            <LinearGradient id="ates" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#F59A3E" />
              <Stop offset="1" stopColor="#FFCF70" />
            </LinearGradient>
          </Defs>
          <G transform={PLACE}>
            <Path d={FLAME} fill="url(#ates)" transform="translate(379 0)" />
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
}
