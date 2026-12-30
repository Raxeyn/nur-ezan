import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Updates from 'expo-updates';
import { useState } from 'react';
import { Alert, Platform } from 'react-native';
import { Button } from '@/components/Button';
import { Section } from '@/components/Section';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { backupFileName, createBackup, parseBackup, restoreBackup, type Backup } from '@/services/backup';
import { logWarn } from '@/services/http';

const MIME = 'application/json';
const message = (e: unknown) => (e instanceof Error ? e.message.slice(0, 200) : 'bilinmiyor');

export default function YedekScreen() {
  const [busy, setBusy] = useState(false);

  const run = async (title: string, job: () => Promise<void>) => {
    setBusy(true);
    try {
      await job();
    } catch (e) {
      logWarn('yedek', e);
      Alert.alert(title, message(e));
    } finally {
      setBusy(false);
    }
  };

  const share = () =>
    run('Yedek alınamadı', async () => {
      const f = new File(Paths.cache, backupFileName());
      if (f.exists) f.delete();
      f.create();
      f.write(await createBackup());
      await Sharing.shareAsync(f.uri, { mimeType: MIME, dialogTitle: 'Yedeği gönder' });
    });

  const saveToFolder = () =>
    run('Yedek kaydedilemedi', async () => {
      const text = await createBackup();
      let dir: Directory;
      try {
        dir = await Directory.pickDirectoryAsync();
      } catch {
        return; // klasör seçilmedi
      }
      const f = dir.createFile(backupFileName(), MIME);
      f.write(text);
      if ((await f.text()) !== text) throw new Error('Dosya eksik yazıldı. Başka bir klasör dene.');
      Alert.alert('Yedek kaydedildi', 'Dosya seçtiğin klasörde: taha-yedek ile başlıyor.');
    });

  const restore = (backup: Backup) =>
    run('Geri yüklenemedi', async () => {
      await restoreBackup(backup);
      try {
        await Updates.reloadAsync();
      } catch {
        Alert.alert('Geri yüklendi', 'Uygulamayı tamamen kapatıp yeniden aç.');
      }
    });

  const pick = () =>
    run('Yedek açılamadı', async () => {
      // Bazı telefonlar .json dosyasını tanımaz; bütün dosyalar gösterilir, içerik ayrıca denetlenir
      const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
      const asset = res.canceled ? undefined : res.assets?.[0];
      if (!asset) return;
      if ((asset.size ?? 0) > 5_000_000) throw new Error('Bu dosya bir Taha yedeği değil.');
      const backup = parseBackup(await new File(asset.uri).text());
      const at = new Date(backup.createdAt);
      const when = Number.isNaN(at.getTime()) ? '' : `${at.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} tarihli yedek. `;
      Alert.alert('Yedek geri yüklensin mi?', `${when}Bu telefondaki ayarların ve takibin yerine yedektekiler gelir. Uygulama yeniden açılır.`, [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Geri yükle', onPress: () => void restore(backup) },
      ]);
    });

  return (
    <SubScreen title="Yedekle ve geri yükle" subtitle="Telefon değiştirirken veya uygulamayı silmeden önce yedek al.">
      <Section title="Yedek al">
        <Txt variant="small">
          Yedekte ayarların, namaz ve kaza takibin, zikirlerin, Kur’an’da kaldığın yer, Esma ve Elif-Bâ ilerlemen ile favori radyoların bulunur. Kendi eklediğin MP3 yedeğe girmez.
        </Txt>
        {Platform.OS === 'android' ? <Button className="mt-3" icon="download-outline" label="Telefona kaydet" onPress={() => void saveToFolder()} disabled={busy} /> : null}
        <Button className="mt-3" variant="ghost" icon="paper-plane-outline" label="Başka uygulamaya gönder" onPress={() => void share()} disabled={busy} />
        <Txt variant="small" className="mt-3">
          Dosya şifreli değildir; yalnızca güvendiğin yere kaydet.
        </Txt>
      </Section>
      <Section title="Geri yükle">
        <Txt variant="small">Daha önce aldığın taha-yedek dosyasını seç.</Txt>
        <Button className="mt-3" variant="ghost" icon="refresh" label="Yedek dosyası seç" onPress={() => void pick()} disabled={busy} />
      </Section>
    </SubScreen>
  );
}
