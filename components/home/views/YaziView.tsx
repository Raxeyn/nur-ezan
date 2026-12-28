import { View } from 'react-native';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { DIGITS, rowLabel, useCountdown, type HomeViewProps } from './shared';

/** Yalnızca yazı: kart, simge ve çizim yok. Kalan süre ekran genişliğini doldurur. */
export function YaziView(props: HomeViewProps) {
  const { width, rows } = props;
  const theme = useTheme();
  const c = useCountdown(props);
  const huge = Math.min(width / 2.95, 140) / theme.fontScale;
  return (
    <View>
      <View accessible accessibilityLabel={c.label}>
        <Txt allowFontScaling={false} style={{ fontSize: 34 / theme.fontScale, lineHeight: 42 / theme.fontScale, fontWeight: '700', letterSpacing: -0.6, color: theme.accent }}>
          {c.name} {c.hhmm}
        </Txt>
        <Txt allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: huge, lineHeight: huge * 1.08, fontWeight: '800', letterSpacing: -huge * theme.fontScale * 0.045, marginLeft: -huge * theme.fontScale * 0.045, ...DIGITS }}>
          {c.h}:{c.m}
        </Txt>
        <View className="mt-1 flex-row items-center">
          <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: theme.fillStrong }}>
            <View style={{ width: `${c.progress * 100}%`, height: 4, borderRadius: 2, backgroundColor: theme.accent }} />
          </View>
          <Txt variant="muted" className="ml-3" style={DIGITS}>
            {props.lite ? 'kaldı' : `${c.s} saniye`}
          </Txt>
        </View>
      </View>
      <View style={{ marginTop: 22 }}>
        {rows.map((r) => {
          const on = r.state === 'next';
          return (
            <View key={r.key} accessible accessibilityLabel={rowLabel(r)} className="flex-row items-baseline justify-between" style={{ paddingVertical: 7, borderTopWidth: 1, borderColor: theme.line, opacity: r.state === 'past' ? 0.42 : 1 }}>
              <Txt numberOfLines={1} style={{ fontSize: 24, lineHeight: 34, fontWeight: on ? '800' : '500', color: on ? theme.accent : theme.text }}>
                {r.label}
              </Txt>
              <Txt style={{ fontSize: 24, lineHeight: 34, fontWeight: on ? '800' : '500', color: on ? theme.accent : theme.text, ...DIGITS }}>{r.time}</Txt>
            </View>
          );
        })}
      </View>
    </View>
  );
}
