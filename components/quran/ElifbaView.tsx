import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { PlayButton } from '@/components/PlayButton';
import { Txt } from '@/components/Txt';
import { ELIFBA_PAGES, type ElifbaCell } from '@/data/elifba';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { toggleSound } from '@/services/audioService';

/** Elif-Bâ: harfe dokun, okunuşunu ve kuralını gör. */
export function ElifbaView() {
  const theme = useTheme();
  const h = useHaptics();
  const [pageIdx, setPageIdx] = useState(0);
  const page = ELIFBA_PAGES[pageIdx];
  const [selected, setSelected] = useState<ElifbaCell>(page.cells[0]);

  const go = (delta: number) => {
    const next = pageIdx + delta;
    if (!ELIFBA_PAGES[next]) return;
    h.select();
    setPageIdx(next);
    setSelected(ELIFBA_PAGES[next].cells[0]);
  };
  const arrow = (delta: -1 | 1) => {
    const disabled = !ELIFBA_PAGES[pageIdx + delta];
    return (
      <Pressable onPress={() => go(delta)} disabled={disabled} className="h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: theme.fill, opacity: disabled ? 0.3 : 1 }} accessibilityRole="button" accessibilityLabel={delta < 0 ? 'Önceki ders' : 'Sonraki ders'}>
        <Icon name={delta < 0 ? 'chevron-back' : 'chevron-forward'} color={theme.text} />
      </Pressable>
    );
  };

  return (
    <View className="mt-5">
      <GlassCard highlight>
        <View className="flex-row items-center">
          <Txt variant="arabic" style={{ fontSize: 46, minWidth: 92, textAlign: 'center', color: theme.accent }}>
            {selected.arabic}
          </Txt>
          <View className="ml-4 flex-1">
            <Txt className="text-xl font-bold">{selected.okunus}</Txt>
            <Txt variant="small" style={{ color: theme.accent }}>
              {selected.kural}
            </Txt>
          </View>
          {selected.audioSource ? (
            <PlayButton audioKey={`elifba:${selected.id}`} label={selected.okunus} onPress={() => void toggleSound(selected.audioSource, { key: `elifba:${selected.id}`, title: selected.okunus, artist: 'NÛR · Elif-Bâ' })} />
          ) : null}
        </View>
        <Txt variant="muted" className="mt-1">
          {selected.bilgi}
        </Txt>
      </GlassCard>

      <View className="mt-5 flex-row items-center justify-between">
        {arrow(-1)}
        <View className="flex-1 items-center px-2">
          <Txt className="text-center font-semibold">{page.title}</Txt>
          <Txt variant="small">
            Ders {page.page} / {ELIFBA_PAGES.length}
          </Txt>
        </View>
        {arrow(1)}
      </View>
      <Txt variant="small" className="mb-3 mt-2 text-center">
        {page.subtitle}
      </Txt>

      <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 }}>
        {page.cells.map((cell) => {
          const active = selected.id === cell.id;
          return (
            <Pressable
              key={cell.id}
              onPress={() => {
                h.tap();
                setSelected(cell);
              }}
              className="items-center justify-center py-2 active:opacity-70"
              style={{ flexBasis: '30%', flexGrow: 1, borderRadius: 18, backgroundColor: active ? theme.accent : theme.glass, borderWidth: 1, borderColor: active ? theme.accent : theme.glassBorder }}
              accessibilityRole="button"
              accessibilityLabel={cell.okunus}
              accessibilityState={{ selected: active }}
            >
              <Txt variant="arabic" style={{ fontSize: 28, lineHeight: 68, textAlign: 'center', color: active ? theme.onAccent : theme.text }}>
                {cell.arabic}
              </Txt>
              <Txt variant="small" className="text-center" numberOfLines={1} style={{ color: active ? theme.onAccent : theme.textMuted }}>
                {cell.okunus}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
