import { View } from 'react-native';
import { Section } from '@/components/Section';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { PRIVACY, PRIVACY_DATE } from '@/data/gizlilik';

export default function GizlilikScreen() {
  return (
    <SubScreen title="Gizlilik" subtitle={`Son güncelleme: ${PRIVACY_DATE}`}>
      {PRIVACY.map((s) => (
        <Section key={s.title} title={s.title}>
          <View className="gap-3">
            {s.items.map((t) => (
              <Txt key={t}>{t}</Txt>
            ))}
          </View>
        </Section>
      ))}
    </SubScreen>
  );
}
