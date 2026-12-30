import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { ElifbaView } from '@/components/quran/ElifbaView';
import { SurahReader } from '@/components/quran/SurahReader';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';

type Mode = 'mushaf' | 'elifba';

export default function KuranScreen() {
  const [mode, setMode] = useState<Mode>('mushaf');
  const [lesson, setLesson] = useState<string | null>(null);
  const header = (
    <View>
      <PageHeader title="Kur’an-ı Kerim" right={<Button variant="ghost" icon="calendar-outline" label="Hatim" onPress={() => router.push('/hatim')} />} />
      <Segmented<Mode>
        options={[
          { id: 'mushaf', label: 'Oku ve dinle' },
          { id: 'elifba', label: 'Elif-Bâ öğren' },
        ]}
        value={mode}
        onChange={setMode}
      />
    </View>
  );
  if (mode === 'mushaf') return <SurahReader header={header} />;
  return (
    <Screen scrollKey={lesson}>
      {header}
      <ElifbaView onNavigate={setLesson} />
    </Screen>
  );
}
