import { useMemo, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { BottomSheet } from '@/components/BottomSheet';
import { Icon } from '@/components/Icon';
import { StateView } from '@/components/StateView';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import type { SurahMeta } from '@/services/quranService';

const fold = (s: string) =>
  s
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f’'\-\s]/g, '')
    .replace(/ı/g, 'i');

/** 114 sure: ada ya da numaraya göre arama ("yasin", "ali imran", "36"). */
export function SurahPicker({ visible, surahs, current, onPick, onClose }: { visible: boolean; surahs: SurahMeta[]; current: number; onPick: (n: number) => void; onClose: () => void }) {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const list = useMemo(() => {
    const q = fold(query.trim());
    return q ? surahs.filter((s) => String(s.number) === q || fold(s.turkishName).includes(q) || fold(s.englishName).includes(q)) : surahs;
  }, [surahs, query]);

  return (
    <BottomSheet visible={visible} title="Sure seç" onClose={onClose} scroll={false}>
      <View className="mb-2 flex-row items-center rounded-2xl px-3" style={{ backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}>
        <Icon name="search" size={18} color={theme.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Ad veya numara"
          placeholderTextColor={theme.textMuted}
          autoCorrect={false}
          className="ml-2 flex-1 py-3"
          style={{ color: theme.text, fontSize: 16 }}
          accessibilityLabel="Sure ara"
        />
      </View>
      <FlatList
        data={list}
        keyExtractor={(s) => String(s.number)}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={14}
        ListEmptyComponent={<StateView kind="empty" title="Sure bulunamadı" message="Adını farklı yazmayı ya da numarasını dene." />}
        renderItem={({ item: s }) => {
          const active = s.number === current;
          return (
            <Pressable
              onPress={() => {
                setQuery('');
                onPick(s.number);
              }}
              className="flex-row items-center py-3 active:opacity-70"
              style={{ borderTopWidth: 1, borderTopColor: theme.line }}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Txt className="w-10 font-semibold" style={{ color: theme.accent, fontVariant: ['tabular-nums'] }}>
                {s.number}
              </Txt>
              <View className="flex-1">
                <Txt className="font-semibold">{s.turkishName}</Txt>
                {s.numberOfAyahs > 0 ? <Txt variant="small">{s.numberOfAyahs} ayet</Txt> : null}
              </View>
              {active ? <Icon name="checkmark" color={theme.accent} /> : null}
            </Pressable>
          );
        }}
      />
    </BottomSheet>
  );
}
