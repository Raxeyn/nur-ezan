import type { ConfigContext, ExpoConfig } from 'expo/config';

/** Google Play'in izin verilen kullanım alanı dışında kalan izinler (Play sürümünde istenmez) */
const NOT_ON_PLAY = ['REQUEST_INSTALL_PACKAGES', 'USE_EXACT_ALARM', 'REQUEST_IGNORE_BATTERY_OPTIMIZATIONS'];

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
  const play = process.env.TAHA_STORE === 'play';
  // Play sürümü yalnızca Play'den güncellenir
  const githubRepo = play ? '' : process.env.GITHUB_REPOSITORY || process.env.NUR_GITHUB_REPO || '';

  return {
    ...config,
    name: config.name ?? 'Taha',
    slug: config.slug ?? 'nur',
    version,
    android: {
      ...config.android,
      versionCode,
      ...(play
        ? {
            permissions: config.android?.permissions?.filter((p) => !NOT_ON_PLAY.includes(p)),
            blockedPermissions: [...(config.android?.blockedPermissions ?? []), ...NOT_ON_PLAY.map((p) => `android.permission.${p}`)],
          }
        : {}),
    },
    plugins: config.plugins?.map((p) => (play && p === './plugins/withAndroidWidget' ? ['./plugins/withAndroidWidget', { lockScreen: false }] : p)) as ExpoConfig['plugins'],
    updates: {
      ...config.updates,
      enabled: Boolean(projectId) && !play,
      ...(projectId ? { url: `https://u.expo.dev/${projectId}` } : {}),
    },
    extra: {
      ...config.extra,
      githubRepo,
      // 'play' = Google Play sürümü (Premium satılır); boş = GitHub'dan dağıtılan sürüm (hepsi açık)
      store: play ? 'play' : 'github',
      ...(projectId ? { eas: { projectId } } : {}),
    },
  };
};
