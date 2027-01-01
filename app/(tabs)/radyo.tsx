import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Chip } from '@/components/Chip';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { PlayButton } from '@/components/PlayButton';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { Txt } from '@/components/Txt';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { toggleSound, useAudio } from '@/services/audioService';
import { fetchIslamicRadios, RADIO_KINDS, radioKind, type RadioKind, type RadioStation } from '@/services/radioService';
import { KEYS, readJSON, writeJSON } from '@/services/storage';

type Filter = 'tumu' | 'favori' | RadioKind;
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'tumu', label: 'Tümü' },
  { id: 'favori', label: 'Favoriler' },
  ...(Object.keys(RADIO_KINDS) as RadioKind[]).map((id) => ({ id, label: RADIO_KINDS[id] })),
];

export default function RadyoScreen() {
  const theme = useTheme();
  const h = useHaptics();
  const audio = useAudio();
  const [stations, setStations] = useState<RadioStation[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [filter, setFilter] = useState<Filter>('tumu');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setStations(await fetchIslamicRadios());
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    void readJSON<string[]>(KEYS.radioFavorites).then((v) => Array.isArray(v) && setFavorites(v));
  }, [load]);

  const toggleFavorite = (url: string) => {
    h.select();
    const next = favorites.includes(url) ? favorites.filter((f) => f !== url) : [...favorites, url];
    setFavorites(next);
    void writeJSON(KEYS.radioFavorites, next);
  };

  const list = stations.filter((s) => filter === 'tumu' || (filter === 'favori' ? favorites.includes(s.url) : radioKind(s) === filter));

  return (
    <Screen refreshControl={<RefreshControl refreshing={loading && stations.length > 0} onRefresh={() => void load()} tintColor={theme.accent} />}>
      <PageHeader back title="Radyo" subtitle="Canlı Kur’an, ilahi ve sohbet yayınları" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>
        {FILTERS.map((f) => (
          <Chip key={f.id} label={f.label} active={filter === f.id} onPress={() => setFilter(f.id)} />
        ))}
      </ScrollView>

      {loading && stations.length === 0 ? (
        <StateView kind="loading" title="Kanallar yükleniyor" />
      ) : list.length === 0 ? (
        <StateView kind="empty" icon="star-outline" title={filter === 'favori' ? 'Henüz favori kanalın yok' : 'Bu türde kanal bulunamadı'} message={filter === 'favori' ? 'Bir kanalın yanındaki yıldıza dokunarak buraya ekleyebilirsin.' : 'Listeyi aşağı çekerek yenileyebilirsin.'} />
      ) : (
        <GlassCard className="mt-4" dense>
          {list.map((st, i) => {
            const key = `radyo:${st.url}`;
            const mine = audio.key === key;
            const failed = mine && audio.status === 'error';
            const fav = favorites.includes(st.url);
            return (
              <View key={st.url} className="flex-row items-center py-3" style={{ borderTopWidth: i ? 1 : 0, borderTopColor: theme.line }}>
                <PlayButton
                  audioKey={key}
                  label={st.name}
                  size={44}
                  onPress={() => {
                    h.select();
                    void toggleSound(st.url, { key, title: st.name, artist: `${st.country} · Canlı yayın`, album: 'Taha Radyo' });
                  }}
                />
                <View className="ml-3 flex-1">
                  <Txt className="font-semibold" numberOfLines={1} style={{ color: mine && !failed ? theme.accent : theme.text }}>
                    {st.name}
                  </Txt>
                  <Txt variant="small" numberOfLines={1} style={failed ? { color: theme.danger } : undefined}>
                    {failed ? 'Yayına şu an ulaşılamıyor' : `${RADIO_KINDS[radioKind(st)]} · ${st.country}`}
                  </Txt>
                </View>
                <Pressable onPress={() => toggleFavorite(st.url)} className="h-11 w-11 items-center justify-center" accessibilityRole="button" accessibilityLabel={fav ? `${st.name}, favorilerden çıkar` : `${st.name}, favorilere ekle`} accessibilityState={{ selected: fav }}>
                  <Icon name={fav ? 'star' : 'star-outline'} size={20} color={fav ? theme.accent : theme.textMuted} />
                </Pressable>
              </View>
            );
          })}
        </GlassCard>
      )}
    </Screen>
  );
}
