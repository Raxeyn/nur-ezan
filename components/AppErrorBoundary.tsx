import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { logWarn } from '@/services/http';

/** Beklenmeyen hatada boş ekran yerine gösterilir. Tema ve ayarlar da çökmüş olabileceği için hiçbirine dayanmaz. */
export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => logWarn('uygulama', error), [error]);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#08080C' }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' }}>Bir şeyler ters gitti</Text>
      <Text style={{ marginTop: 8, fontSize: 15, lineHeight: 22, color: '#A3A1AE', textAlign: 'center' }}>Kayıtların güvende. Sayfayı yeniden açmayı dene; sorun sürerse uygulamayı kapatıp aç.</Text>
      <Pressable onPress={() => void retry()} accessibilityRole="button" style={{ marginTop: 22, paddingHorizontal: 26, paddingVertical: 14, borderRadius: 18, backgroundColor: '#BFA8FF' }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: '#140D26' }}>Yeniden dene</Text>
      </Pressable>
    </View>
  );
}
