import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { playSound, stopSound } from '@/services/audioService';
import { fetchIslamicRadios, type RadioStation } from '@/services/radioService';

export default function RadyoScreen() {
  const theme = useTheme();
  const h = useHaptics();
  const [stations, setStations] = useState<RadioStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [errorId, setErrorId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const list = await fetchIslamicRadios();
    setStations(list);
    setLoading(false);
  };

  useEffect(() => {
    void load();
    return () => stopSound();
  }, []);

  const toggleStation = async (st: RadioStation) => {
    h.select();
    if (activeId === st.id) {
      stopSound();
      setActiveId(null);
      return;
    }
    setErrorId(null);
    const res = await playSound(st.url, {
      title: st.name,
      artist: `${st.country} · Canlı Yayın`,
      album: 'NÛR Dini Radyo',
    });
    if (!res.ok) {
      setActiveId(null);
      setErrorId(st.id);
      return;
    }
    setActiveId(st.id);
  };

  const activeStation = stations.find((s) => s.id === activeId);

  return (
    <Screen>
      <Txt variant="title">Dini Radyo</Txt>
      <Txt variant="muted" className="mb-4 mt-1">
        Canlı Kur’an-ı Kerim, ilahi ve sohbet radyoları (Radio Browser API).
      </Txt>

      {activeStation ? (
        <GlassCard className="mb-4" highlight>
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <Txt variant="accent">CANLI YAYIN</Txt>
              <Txt className="mt-1 text-lg font-bold">{activeStation.name}</Txt>
              <Txt variant="small">{activeStation.country}</Txt>
            </View>
            <Pressable
              onPress={() => {
                stopSound();
                setActiveId(null);
              }}
              hitSlop={10}
            >
              <Ionicons name="stop-circle" size={40} color={theme.accent} />
            </Pressable>
          </View>
        </GlassCard>
      ) : null}

      <Button variant="ghost" icon="refresh" label={loading ? 'Kanallar yükleniyor…' : 'Kanalları yenile'} onPress={() => void load()} disabled={loading} />

      {loading && stations.length === 0 ? (
        <View className="mt-8 items-center">
          <ActivityIndicator color={theme.accent} />
        </View>
      ) : (
        <View className="mt-4">
          {stations.map((st) => {
            const playing = activeId === st.id;
            return (
              <Pressable key={st.id} onPress={() => void toggleStation(st)}>
                <GlassCard className="mb-3" highlight={playing}>
                  <View className="flex-row items-center">
                    <View
                      className="h-11 w-11 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: playing ? theme.accent : 'rgba(255,255,255,0.08)' }}
                    >
                      <Ionicons name="radio" size={22} color={playing ? '#1A1206' : theme.accent} />
                    </View>
                    <View className="ml-3 flex-1">
                      <Txt className="font-semibold" numberOfLines={1}>
                        {st.name}
                      </Txt>
                      <Txt variant="small" numberOfLines={1}>
                        {st.country} · {st.tags}
                      </Txt>
                      {errorId === st.id ? (
                        <Txt variant="small" style={{ color: '#F87171' }}>
                          Yayın bağlantısı kurulamadı
                        </Txt>
                      ) : null}
                    </View>
                    <Ionicons name={playing ? 'stop-circle' : 'play-circle'} size={32} color={theme.accent} />
                  </View>
                </GlassCard>
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
