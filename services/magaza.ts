import Constants from 'expo-constants';

/** Uygulama nereden dağıtılıyor? İkisi de tamamen ücretsizdir; yalnızca Google Play'in izin vermediği özellikler ayrılır. */
export const STORE: 'play' | 'github' = (Constants.expoConfig?.extra as { store?: string } | undefined)?.store === 'play' ? 'play' : 'github';

/** Google Play sürümünde bulunmayanlar: erişilebilirlik izniyle çalışan kilit ekranı */
export const HAS_LOCK_SCREEN = STORE !== 'play';
