import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Segmented } from '@/components/Segmented';
import { StateView } from '@/components/StateView';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { ayahText, juzOf, juzStart, PAGE_COUNT, pageOf, pageStart, parseRef, searchQuran, SURAHS, type AyahRef, type QuranHit } from '@/services/quranService';
import { foldTr } from '@/services/quranText';

type Tab = 'sure' | 'cuz' | 'ara';
const JUZ = Array.from({ length: 30 }, (_, i) => i + 1);
const surahName = (n: number) => SURAHS[n - 1].turkishName;

/** Kur'an'da gezinme: sure, cüz, sayfa ve arama. */
export function QuranNav({ visible, current, onPick, onClose }: { visible: boolean; current: AyahRef; onPick: (r: AyahRef) => void; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('sure');
  const [query, setQuery] = useState('');
  const pick = (r: AyahRef) => {
    setQuery('');
    onPick(r);
  };
  return (
    <BottomSheet visible={visible} title="Kur’an’da git" onClose={onClose} scroll={false}>
      <Segmented<Tab>
        options={[
          { id: 'sure', label: 'Sure' },
          { id: 'cuz', label: 'Cüz ve sayfa' },
          { id: 'ara', label: 'Ara' },
        ]}
        value={tab}
        onChange={(t) => {
          setQuery('');
          setTab(t);
        }}
      />
      {tab === 'sure' ? <Surahs query={query} setQuery={setQuery} current={current} onPick={pick} /> : tab === 'cuz' ? <Parts current={current} onPick={pick} /> : <Search query={query} setQuery={setQuery} onPick={pick} />}
    </BottomSheet>
  );
}

function Field({ value, onChange, placeholder, numeric }: { value: string; onChange: (v: string) => void; placeholder: string; numeric?: boolean }) {
  const theme = useTheme();
  return (
    <View className="mb-2 mt-3 flex-row items-center rounded-2xl px-3" style={{ backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}>
      <View style={{ width: 18 }}>
        <Icon name="search" size={18} color={theme.textMuted} />
      </View>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        autoCorrect={false}
        keyboardType={numeric ? 'number-pad' : 'default'}
        className="ml-2 flex-1 py-3"
        style={{ color: theme.text, fontSize: 16, minWidth: 0 }}
        accessibilityLabel={placeholder}
      />
    </View>
  );
}

function Surahs({ query, setQuery, current, onPick }: { query: string; setQuery: (v: string) => void; current: AyahRef; onPick: (r: AyahRef) => void }) {
  const theme = useTheme();
  const list = useMemo(() => {
    const q = foldTr(query).replace(/\s/g, '');
    return q ? SURAHS.filter((s) => String(s.number) === q || foldTr(s.turkishName).replace(/\s/g, '').includes(q)) : SURAHS;
  }, [query]);
  return (
    <>
      <Field value={query} onChange={setQuery} placeholder="Sure adı ya da numarası" />
      <FlatList
        data={list}
        keyExtractor={(s) => String(s.number)}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={12}
        ListEmptyComponent={<StateView kind="empty" title="Sure bulunamadı" message="Adını farklı yazmayı ya da numarasını dene." />}
        renderItem={({ item: s }) => {
          const active = s.number === current.surah;
          return (
            <Pressable onPress={() => onPick({ surah: s.number, ayah: 1 })} className="flex-row items-center py-3 active:opacity-70" style={{ borderTopWidth: 1, borderTopColor: theme.line }} accessibilityRole="button" accessibilityState={{ selected: active }}>
              <Txt className="w-10 font-semibold" style={{ color: theme.accent, fontVariant: ['tabular-nums'] }}>
                {s.number}
              </Txt>
              <View className="flex-1">
                <Txt className="font-semibold" style={{ color: active ? theme.accent : theme.text }}>
                  {s.turkishName}
                </Txt>
                <Txt variant="small">
                  {s.numberOfAyahs} ayet, {s.meccan ? 'Mekke' : 'Medine'}, sayfa {pageOf({ surah: s.number, ayah: 1 })}
                </Txt>
              </View>
              <Txt variant="arabic" style={{ fontSize: 19, lineHeight: 40, color: theme.textMuted }}>
                {s.name}
              </Txt>
            </Pressable>
          );
        }}
      />
    </>
  );
}

function Parts({ current, onPick }: { current: AyahRef; onPick: (r: AyahRef) => void }) {
  const theme = useTheme();
  const [page, setPage] = useState('');
  const n = Number(page);
  const valid = Number.isInteger(n) && n >= 1 && n <= PAGE_COUNT;
  const now = juzOf(current);
  return (
    <FlatList
      data={JUZ}
      keyExtractor={String}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View className="mb-2 flex-row items-center" style={{ gap: 10 }}>
          <View className="flex-1">
            <Field value={page} onChange={(v) => setPage(v.replace(/\D/g, '').slice(0, 3))} placeholder={`Sayfa (1–${PAGE_COUNT})`} numeric />
          </View>
          <Button label="Git" disabled={!valid} onPress={() => onPick(pageStart(n))} />
        </View>
      }
      renderItem={({ item: j }) => {
        const r = juzStart(j);
        return (
          <Pressable onPress={() => onPick(r)} className="flex-row items-center py-3 active:opacity-70" style={{ borderTopWidth: 1, borderTopColor: theme.line }} accessibilityRole="button" accessibilityState={{ selected: j === now }}>
            <Txt className="w-20 font-semibold" style={{ color: j === now ? theme.accent : theme.text }}>
              {j}. cüz
            </Txt>
            <Txt variant="muted" className="flex-1">
              {surahName(r.surah)} {r.ayah}
            </Txt>
            <Txt variant="small">sayfa {pageOf(r)}</Txt>
          </Pressable>
        );
      }}
    />
  );
}

function Search({ query, setQuery, onPick }: { query: string; setQuery: (v: string) => void; onPick: (r: AyahRef) => void }) {
  const theme = useTheme();
  const [hits, setHits] = useState<QuranHit[] | null>(null);
  const direct = parseRef(query);
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      if (query.trim().length < 2) setHits(null);
      else void searchQuran(query).then((r) => alive && setHits(r));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [query]);
  const list = direct ? [direct as QuranHit, ...(hits ?? [])] : (hits ?? []);
  return (
    <>
      <Field value={query} onChange={setQuery} placeholder="Bakara 255, Arapça kelime, mealden söz" />
      <FlatList
        data={list}
        keyExtractor={(r, i) => `${r.surah}:${r.ayah}:${i}`}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          hits && !direct ? (
            <StateView kind="empty" title="Sonuç yok" message="Meal araması, daha önce açtığın surelerin mealinde çalışır. Arapça arama Kur’an’ın tamamındadır." />
          ) : (
            <Txt variant="muted" className="py-4">
              Ayet numarasıyla git ya da Arapça bir kelime yaz. Türkçe arama, daha önce açtığın surelerin mealinde çalışır.
            </Txt>
          )
        }
        renderItem={({ item: r }) => (
          <Pressable onPress={() => onPick({ surah: r.surah, ayah: r.ayah })} className="py-3 active:opacity-70" style={{ borderTopWidth: 1, borderTopColor: theme.line }} accessibilityRole="button">
            <Txt variant="accent">
              {surahName(r.surah)} {r.ayah}
            </Txt>
            {r.meal ? (
              <Txt variant="muted" numberOfLines={3}>
                {r.meal}
              </Txt>
            ) : (
              <Txt variant="arabic" numberOfLines={2} style={{ fontSize: 20 }}>
                {ayahText(r)}
              </Txt>
            )}
          </Pressable>
        )}
      />
    </>
  );
}
