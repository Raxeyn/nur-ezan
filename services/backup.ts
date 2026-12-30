import AsyncStorage from '@react-native-async-storage/async-storage';
import { KEYS } from './storage';

/**
 * Yedek dosyası: kullanıcının kendi verileri (ayarlar, namaz takibi, zikir, Kur'an yeri…). Önbellekler, kurulu alarmlar,
 * konum ve güncelleme kayıtları girmez; telefon bunları kendisi yeniden oluşturur.
 */
const FORMAT = 1;
const MAX_CHARS = 5_000_000;

const OBJECTS = ['settings', 'zikir', 'tracker', 'progress', 'quranLast', 'mushaf', 'hatim', 'kazaPlan'] as const;
const LISTS = ['esma', 'elifba', 'radioFavorites'] as const;
type BackupKey = (typeof OBJECTS)[number] | (typeof LISTS)[number];
const BACKUP_KEYS: readonly BackupKey[] = [...OBJECTS, ...LISTS];

export type BackupData = Partial<Record<BackupKey, unknown>>;
export interface Backup {
  createdAt: string;
  data: BackupData;
}

const isObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const valid = (key: BackupKey, v: unknown) =>
  (OBJECTS as readonly string[]).includes(key) ? isObject(v) : Array.isArray(v) && v.every((x) => typeof x === 'string' || typeof x === 'number');

/** Kullanıcının kendi MP3'ü telefondaki bir dosyadır; başka telefonda bulunmaz. Ezan sesi varsayılana döner. */
function withoutLocalSound(raw: Record<string, unknown>): Record<string, unknown> {
  const { customSound: _file, ...s } = raw;
  if (s.adhanSound === 'custom') delete s.adhanSound;
  if (isObject(s.prayerNotifs)) {
    s.prayerNotifs = Object.fromEntries(
      Object.entries(s.prayerNotifs).map(([k, v]) => [k, isObject(v) && v.sound === 'custom' ? { ...v, sound: 'varsayilan' } : v]),
    );
  }
  return s;
}

export async function createBackup(now = new Date()): Promise<string> {
  const data: BackupData = {};
  for (const key of BACKUP_KEYS) {
    // Okuma hatası gizlenmez: eksik bir yedek, hiç yedek olmamasından tehlikelidir
    const raw = await AsyncStorage.getItem(KEYS[key]);
    if (!raw) continue;
    const v: unknown = JSON.parse(raw);
    if (valid(key, v)) data[key] = key === 'settings' ? withoutLocalSound(v as Record<string, unknown>) : v;
  }
  return JSON.stringify({ app: 'taha', format: FORMAT, createdAt: now.toISOString(), data });
}

export function backupFileName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `taha-yedek-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.json`;
}

/** Dosyayı denetler; geçersizse kullanıcıya gösterilecek Türkçe bir hata fırlatır. */
export function parseBackup(text: string): Backup {
  const notOurs = 'Bu dosya bir Taha yedeği değil.';
  if (text.length > MAX_CHARS) throw new Error(notOurs);
  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error(notOurs);
  }
  if (!isObject(raw) || raw.app !== 'taha' || !isObject(raw.data)) throw new Error(notOurs);
  if (typeof raw.format !== 'number' || raw.format > FORMAT) throw new Error('Bu yedek daha yeni bir sürümle alınmış. Önce uygulamayı güncelle.');
  const data: BackupData = {};
  for (const key of BACKUP_KEYS) {
    const v = raw.data[key];
    if (v !== undefined && valid(key, v)) data[key] = key === 'settings' ? withoutLocalSound(v as Record<string, unknown>) : v;
  }
  if (!Object.keys(data).length) throw new Error('Yedek dosyası boş.');
  return { createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '', data };
}

/** Yedekteki kayıtları yazar; yedekte olmayanlara dokunmaz. Ardından uygulama yeniden açılmalıdır. */
export async function restoreBackup({ data }: Backup): Promise<void> {
  const keys = BACKUP_KEYS.filter((k) => data[k] !== undefined);
  const before = await Promise.all(keys.map(async (k) => [KEYS[k], await AsyncStorage.getItem(KEYS[k])] as const));
  try {
    for (const k of keys) await AsyncStorage.setItem(KEYS[k], JSON.stringify(data[k]));
  } catch (e) {
    // Yarıda kalırsa (ör. depo dolu) eski kayıtlar geri konur
    for (const [k, v] of before) await (v === null ? AsyncStorage.removeItem(k) : AsyncStorage.setItem(k, v)).catch(() => {});
    throw e;
  }
}
