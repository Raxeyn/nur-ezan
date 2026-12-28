import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Updates from 'expo-updates';
import { Linking, Platform } from 'react-native';
import { fetchJson } from './http';
import { notifyUpdate } from './notificationService';
import { KEYS, readJSON, writeJSON } from './storage';

/** APK sürüm kontrolü en fazla bu sıklıkta yapılır (elle kontrolde atlanır). */
const APK_CHECK_INTERVAL_MS = 12 * 60 * 60 * 1000;

export interface ApkRelease {
  version: string;
  name: string;
  notes: string;
  downloadUrl: string;
  pageUrl: string;
}

export function getGithubRepo(): string {
  const extra = Constants.expoConfig?.extra as { githubRepo?: string } | undefined;
  return extra?.githubRepo ?? '';
}

export function currentVersion(): string {
  return Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '0.0.0';
}

/** "v1.0.12" > "1.0.9" gibi sürüm karşılaştırması. a>b ise pozitif. */
export function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split(/[.-]/).map((x) => parseInt(x, 10) || 0);
  const pb = b.replace(/^v/i, '').split(/[.-]/).map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

interface GhRelease {
  tag_name: string;
  name: string | null;
  body: string | null;
  html_url: string;
  assets: { name: string; browser_download_url: string }[];
}

/** Çalışan uygulamanın runtimeVersion'ı (fingerprint). Geliştirme / Expo Go / OTA kapalıysa null. */
export function currentRuntimeVersion(): string | null {
  if (__DEV__ || !Updates.isEnabled) return null;
  return Updates.runtimeVersion ?? null;
}

/** Release gövdesindeki gizli işaret: <!-- nur:runtimeVersion=... --> (workflow ekler). */
export function parseReleaseRuntimeVersion(body: string | null | undefined): string | null {
  const m = /<!--\s*nur:runtimeVersion=([^\s>]+)\s*-->/.exec(body ?? '');
  return m ? m[1] : null;
}

/**
 * Yeni APK gerekiyorsa döndürür, gerekmiyorsa null.
 * JS/arayüz değişiklikleri OTA ile gelir; APK sadece son release'in runtimeVersion'ı bu uygulamanınkinden
 * FARKLIYSA (yerel/native değişiklik) önerilir. Otomatik kontrol 12 saatte bir yapılır.
 */
export async function checkForApkUpdate(opts: { force?: boolean } = {}): Promise<ApkRelease | null> {
  const repo = getGithubRepo();
  const mine = currentRuntimeVersion();
  if (!repo || !mine) return null;
  if (!opts.force) {
    const last = await readJSON<number>(KEYS.lastApkCheck);
    if (typeof last === 'number' && Date.now() - last < APK_CHECK_INTERVAL_MS) return null;
  }
  const rel = await fetchJson<GhRelease>(`https://api.github.com/repos/${repo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
  await writeJSON(KEYS.lastApkCheck, Date.now());
  const target = parseReleaseRuntimeVersion(rel.body);
  if (!target || target === mine) return null; // aynı runtime: OTA yeter
  if (compareVersions(rel.tag_name, currentVersion()) <= 0) return null;
  const apk = rel.assets.find((a) => a.name.toLowerCase().endsWith('.apk'));
  // Yalnızca kendi deposunun yayın dosyası indirilip kurulabilir
  if (!apk || !apk.browser_download_url.startsWith(`https://github.com/${repo}/releases/download/`)) return null;
  return {
    version: rel.tag_name.replace(/^v/i, ''),
    name: rel.name ?? rel.tag_name,
    notes: (rel.body ?? '').replace(/<!--[\s\S]*?-->/g, '').trim().slice(0, 600),
    downloadUrl: apk.browser_download_url,
    pageUrl: rel.html_url,
  };
}

/**
 * expo-updates (OTA): yeni arayüz varsa indirir; true ise applyOtaUpdate() ile ya da bir sonraki açılışta uygulanır.
 * Ağ / sunucu hatasını FIRLATIR: "güncelsiniz" ile "bakılamadı" birbirine karışmasın.
 */
export async function fetchOtaUpdate(): Promise<boolean> {
  if (__DEV__ || !Updates.isEnabled) return false;
  const res = await Updates.checkForUpdateAsync();
  if (!res.isAvailable) return false;
  await Updates.fetchUpdateAsync();
  // Açılışta zaten inmiş olabilir: denetim "var" dediyse uygulanacak bir paket bekliyordur
  return true;
}

const UI_DATE = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/** Çalışan arayüzün yayın zamanı. APK sürümü OTA ile değişmediği için ayrıca gösterilir. */
export function interfaceDate(): string | null {
  return Updates.isEnabled && Updates.createdAt ? UI_DATE.format(Updates.createdAt) : null;
}

/** Yeni arayüz açılamayıp öncekine dönüldüyse nedeni. */
export function rollbackReason(): string | null {
  return Updates.isEmergencyLaunch ? (Updates.emergencyLaunchReason ?? 'bilinmiyor') : null;
}

export function applyOtaUpdate() {
  return Updates.reloadAsync();
}

const FLAG_GRANT_READ_URI_PERMISSION = 1;

/**
 * Yeni APK'yı uygulama içinde indirir ve Android'in kurulum ekranını açar (son onayı sistem ister).
 * İndirme ya da kurulum ekranı açılamazsa tarayıcıda indirmeye düşer. Android, APK'yı yalnızca kurulu
 * uygulamayla aynı imzayı taşıyorsa üstüne kurar.
 */
export async function downloadAndInstallApk(release: ApkRelease, onProgress?: (ratio: number) => void): Promise<void> {
  if (Platform.OS !== 'android') {
    await Linking.openURL(release.pageUrl);
    return;
  }
  try {
    const dest = new File(Paths.cache, 'nur-guncelleme.apk');
    if (dest.exists) dest.delete();
    const file = await File.downloadFileAsync(release.downloadUrl, dest, {
      onProgress: ({ bytesWritten, totalBytes }) => {
        if (totalBytes > 0) onProgress?.(Math.min(1, bytesWritten / totalBytes));
      },
    });
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: file.contentUri,
      type: 'application/vnd.android.package-archive',
      flags: FLAG_GRANT_READ_URI_PERMISSION,
    });
  } catch {
    await Linking.openURL(release.downloadUrl);
  }
}

/**
 * Arka plan kontrolü (uygulama kapalıyken günde 1-2 kez): arayüz güncellemesini indirir, yeni APK varsa bakar
 * ve her sürüm için yalnızca bir kez bildirim gösterir.
 */
export async function checkUpdatesInBackground(): Promise<void> {
  if (await fetchOtaUpdate().catch(() => false)) {
    await notifyUpdate('ota');
    return;
  }
  const release = await checkForApkUpdate({ force: true });
  if (!release || (await readJSON<string>(KEYS.notifiedUpdate)) === release.version) return;
  if (await notifyUpdate('apk', release.version)) await writeJSON(KEYS.notifiedUpdate, release.version);
}
