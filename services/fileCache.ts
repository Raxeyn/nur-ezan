import { Directory, File, Paths } from 'expo-file-system';
import { logWarn } from './http';

/**
 * Büyük veriler (Kur'an sureleri) için dosya önbelleği. AsyncStorage'a yazılmaz: Android'de o veritabanının toplam
 * sınırı 6 MB'tır; dolarsa ayarlar ve namaz takibi de kaydedilemez.
 */
const file = (folder: string, name: string) => new File(Paths.document, folder, `${name}.json`);

export async function readCacheFile<T>(folder: string, name: string): Promise<T | null> {
  try {
    const f = file(folder, name);
    return f.exists ? (JSON.parse(await f.text()) as T) : null;
  } catch (e) {
    logWarn('dosya', e);
    return null;
  }
}

export async function writeCacheFile(folder: string, name: string, value: unknown): Promise<boolean> {
  try {
    const dir = new Directory(Paths.document, folder);
    if (!dir.exists) dir.create({ intermediates: true });
    const f = file(folder, name);
    if (!f.exists) f.create();
    f.write(JSON.stringify(value));
    return true;
  } catch (e) {
    logWarn('dosya', e);
    return false;
  }
}
