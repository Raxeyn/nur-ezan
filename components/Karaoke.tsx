import { memo } from 'react';
import { Text } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

/** Okunuştaki kelimeleri sırayla vurgular (karaoke). */
export const Karaoke = memo(function Karaoke({ words, index }: { words: string[]; index: number }) {
  const theme = useTheme();
  return (
    <Text style={{ fontSize: 19 * theme.fontScale, lineHeight: 30 * theme.fontScale, fontWeight: '600' }}>
      {words.map((w, i) => (
        <Text
          key={i}
          style={{
            color: i < index ? theme.accent : i === index ? theme.accentSoft : theme.textMuted,
            textDecorationLine: i === index ? 'underline' : 'none',
          }}
        >
          {w}
          {i < words.length - 1 ? ' ' : ''}
        </Text>
      ))}
    </Text>
  );
});
