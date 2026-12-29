import { Asset } from 'expo-asset';
import { ESMA_KAPAK, KAPAK } from '@/data/kapaklar';
import { logWarn } from './http';

/** Çalan sesin kapağı: mini oynatıcı, bildirim, kilit ekranı ve Dynamic Island aynı resmi gösterir. */
export function coverFor(key: string | null | undefined): number {
  const [kind, id] = (key ?? '').split(':');
  if (kind === 'esma') return ESMA_KAPAK[Number(id)] ?? KAPAK.kuran;
  if (kind === 'dua') return KAPAK.dua;
  if (kind === 'namaz') return KAPAK.namaz;
  if (kind === 'radyo') return KAPAK.radyo;
  if (kind === 'ses') return KAPAK.ezan;
  // kuran, mushaf, taha, elifba
  return kind ? KAPAK.kuran : KAPAK.ezan;
}

const files = new Map<number, Promise<string | undefined>>();

/**
 * Kapağın telefondaki dosya adresi. Sistem oynatıcısı yalnızca gerçek bir dosyayı okuyabilir; kurulu uygulamada resimler
 * APK kaynağıdır ("assets_images_…"), bu yüzden önbelleğe bir kez kopyalanır.
 */
export function coverFile(module: number): Promise<string | undefined> {
  let p = files.get(module);
  if (!p) {
    p = resolve(module).catch((e) => {
      logWarn('kapak', e);
      files.delete(module);
      return undefined;
    });
    files.set(module, p);
  }
  return p;
}

async function resolve(module: number): Promise<string | undefined> {
  const a = Asset.fromModule(module);
  if (a.localUri?.startsWith('file:') && !a.localUri.startsWith('file:///android_res/')) return a.localUri;
  const copy = new Asset({ name: a.name, type: a.type, hash: a.hash, uri: a.uri });
  await copy.downloadAsync();
  return copy.localUri ?? undefined;
}
