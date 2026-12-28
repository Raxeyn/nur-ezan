import { Ionicons } from '@expo/vector-icons';
import { Share, Pressable, View } from 'react-native';
import { GlassCard } from '@/components/GlassCard';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';

/** Günün ayeti / duası / hadisi: Arapça, Türkçe anlam ve kaynak. */
export function SpiritualCard({ icon, title, arabic, meaning, source }: { icon: keyof typeof Ionicons.glyphMap; title: string; arabic: string; meaning: string; source: string }) {
  const theme = useTheme();
  return (
    <GlassCard className="mt-3">
      <View className="flex-row items-center">
        <Ionicons name={icon} size={18} color={theme.accent} />
        <Txt className="ml-2 flex-1 text-base font-semibold">{title}</Txt>
        <Pressable
          onPress={() => void Share.share({ message: `${arabic}\n\n“${meaning}”\n${source}` }).catch(() => {})}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={`${title}: paylaş`}
        >
          <Ionicons name="share-social-outline" size={18} color={theme.textMuted} />
        </Pressable>
      </View>
      <Txt variant="arabic" className="mt-3" style={{ writingDirection: 'rtl' }}>
        {arabic}
      </Txt>
      <Txt className="mt-2 text-base">{meaning}</Txt>
      <Txt variant="small" className="mt-2" style={{ color: theme.accent }}>
        {source}
      </Txt>
    </GlassCard>
  );
}
