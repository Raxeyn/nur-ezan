import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * app.json üzerine CI/ortam değişkenlerini işler:
 *  - APP_VERSION / VERSION_CODE : GitHub Actions her derlemede otomatik verir
 *  - EAS_PROJECT_ID             : (isteğe bağlı) OTA için; yoksa app.json'daki extra.eas.projectId kullanılır
 *  - GITHUB_REPOSITORY          : "kullanici/repo" — APK güncelleme kontrolü için (Actions otomatik tanımlar)
 *
 * Not: version / versionCode runtimeVersion'ı ETKİLEMEZ (fingerprint bunları yok sayar), bu yüzden CI her derlemede
 * artırabilir. Boş string'ler "tanımsız" sayılır (|| ile) — yoksa boş bir EAS_PROJECT_ID OTA'yı kapatırdı.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const version = process.env.APP_VERSION || config.version || '1.0.0';
  const versionCode = Number(process.env.VERSION_CODE || config.android?.versionCode || 1);
  const projectId = process.env.EAS_PROJECT_ID || config.extra?.eas?.projectId;
  const githubRepo = process.env.GITHUB_REPOSITORY || process.env.NUR_GITHUB_REPO || '';

  return {
    ...config,
    name: config.name ?? 'Taha',
    slug: config.slug ?? 'nur',
    version,
    android: { ...config.android, versionCode },
    updates: {
      ...config.updates,
      enabled: Boolean(projectId),
      ...(projectId ? { url: `https://u.expo.dev/${projectId}` } : {}),
    },
    extra: {
      ...config.extra,
      githubRepo,
      // 'play' = Google Play sürümü (Premium satılır); boş = GitHub'dan dağıtılan sürüm (hepsi açık)
      store: process.env.TAHA_STORE === 'play' ? 'play' : 'github',
      ...(projectId ? { eas: { projectId } } : {}),
    },
  };
};
