import { router } from 'expo-router';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';

export default function NotFoundScreen() {
  return (
    <Screen>
      <StateView kind="empty" icon="compass-outline" title="Sayfa bulunamadı" message="Açmaya çalıştığın sayfa artık yok ya da taşınmış." />
      <Button label="Ana ekrana dön" onPress={() => router.replace('/')} />
    </Screen>
  );
}
