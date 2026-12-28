import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Txt } from './Txt';

/** Sekme sayfalarının ortak başlığı. */
export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View className="mb-5 flex-row items-start justify-between">
      <View className="flex-1 pr-3">
        <Txt variant="title" accessibilityRole="header">
          {title}
        </Txt>
        {subtitle ? (
          <Txt variant="muted" className="mt-1">
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
    </View>
  );
}
