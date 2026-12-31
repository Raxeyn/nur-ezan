import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { Segmented } from '@/components/Segmented';
import { Txt } from '@/components/Txt';
import { ayetOfDay } from '@/data/ayetler';
import { duaOfDay } from '@/data/dualar';
import { esmaOfDay } from '@/data/esma';
import { hadisOfDay } from '@/data/hadisler';
import { useTheme } from '@/hooks/useTheme';

type Tab = 'ayet' | 'dua' | 'hadis' | 'isim';

/** Günün ayeti, duası, hadisi ve ismi: tek kartta, sekmeli. */
export function DailyCorner({ date }: { date: Date }) {
  const theme = useTheme();
  const [tab, setTab] = useState<Tab>('ayet');
  const ayet = ayetOfDay(date);
  const dua = duaOfDay(date);
  const hadis = hadisOfDay(date);
  const isim = esmaOfDay(date);
  const item =
    tab === 'ayet'
      ? { arabic: ayet.arabic, text: ayet.meaning, source: ayet.ref }
      : tab === 'dua'
        ? { arabic: dua.arabic, text: dua.anlam, source: [dua.baslik, dua.kaynak].filter(Boolean).join(', ') }
        : tab === 'hadis'
          ? { arabic: hadis.arabic, text: hadis.meaning, source: hadis.ref }
          : { arabic: isim.arabic, text: isim.meaning, source: isim.name };
  return (
    <GlassCard>
      <Segmented<Tab>
        options={[
          { id: 'ayet', label: 'Ayet' },
          { id: 'dua', label: 'Dua' },
          { id: 'hadis', label: 'Hadis' },
          { id: 'isim', label: 'İsim' },
        ]}
        value={tab}
        onChange={setTab}
      />
      <Txt variant="arabic" className="mt-4" {...(tab === 'isim' ? { numberOfLines: 1, style: { textAlign: 'center', fontSize: 38, lineHeight: 92, color: theme.accent } } : null)}>
        {item.arabic}
      </Txt>
      <Txt className="mt-2 text-base" style={tab === 'isim' ? { textAlign: 'center' } : undefined}>
        {item.text}
      </Txt>
      <View className="mt-3 flex-row items-center">
        <Txt variant="accent" className="flex-1 pr-3">
          {item.source}
        </Txt>
        {tab === 'isim' ? (
          <Pressable onPress={() => router.push('/esma')} hitSlop={12} className="mr-5" accessibilityRole="button">
            <Txt variant="muted">99 isim</Txt>
          </Pressable>
        ) : null}
        <Pressable onPress={() => void Share.share({ message: `${item.arabic}\n\n“${item.text}”\n${item.source}` }).catch(() => {})} hitSlop={12} accessibilityRole="button" accessibilityLabel="Paylaş">
          <Icon name="share-social-outline" size={20} color={theme.textMuted} />
        </Pressable>
      </View>
    </GlassCard>
  );
}
