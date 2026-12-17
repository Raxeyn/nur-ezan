import * as Application from 'expo-application';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';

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

/** GitHub Releases'te daha yeni bir APK varsa döndürür, yoksa null. */
export async function checkForApkUpdate(): Promise<ApkRelease | null> {
  const repo = getGithubRepo();
  if (!repo) return null;
  const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) return null;
  const rel = (await res.json()) as GhRelease;
  const apk = rel.assets.find((a) => a.name.toLowerCase().endsWith('.apk'));
  if (!apk) return null;
  if (compareVersions(rel.tag_name, currentVersion()) <= 0) return null;
  return {
    version: rel.tag_name.replace(/^v/i, ''),
    name: rel.name ?? rel.tag_name,
    notes: (rel.body ?? '').slice(0, 600),
    downloadUrl: apk.browser_download_url,
    pageUrl: rel.html_url,
  };
}

/** expo-updates (OTA): yeni JS paketi varsa indirir; true dönerse reloadAsync ile uygulanabilir. */
export async function checkForOtaUpdate(): Promise<boolean> {
  if (__DEV__ || !Updates.isEnabled) return false;
  try {
    const res = await Updates.checkForUpdateAsync();
    if (!res.isAvailable) return false;
    await Updates.fetchUpdateAsync();
    return true;
  } catch {
    return false;
  }
}

export function applyOtaUpdate() {
  return Updates.reloadAsync();
}
