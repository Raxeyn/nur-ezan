import Constants from 'expo-constants';

/**
 * Taha Premium: hangi özellik kime açık?
 *  - GitHub sürümü (store !== 'play'): hepsi açık; satın alma yok.
 *  - Google Play sürümü: satın alan her şeyi, eskiden ücretsiz kullanan (legacy) yalnızca o gün ücretsiz olanları kullanır.
 * Ezan, vakitler, Kur'an, kıble, dualar ve namaz takibi hiçbir zaman buraya girmez.
 */
export type PremiumFeature = 'gorunum' | 'widget' | 'kilit' | 'rapor' | 'hatim' | 'kazaPlani' | 'kart';
export const LEGACY_FEATURES: PremiumFeature[] = ['gorunum', 'widget', 'kilit'];

export interface Entitlement {
  store: 'play' | 'github';
  /** Aboneliği ya da ömür boyu satın alması var */
  owned: boolean;
  /** Premium gelmeden önce uygulamayı ücretsiz kullanıyordu */
  legacy: boolean;
}

export const STORE: Entitlement['store'] = (Constants.expoConfig?.extra as { store?: string } | undefined)?.store === 'play' ? 'play' : 'github';

export function hasAccess(f: PremiumFeature, e: Entitlement): boolean {
  return e.store !== 'play' || e.owned || (e.legacy && LEGACY_FEATURES.includes(f));
}

/** Google Play'in ilk sürümünde bulunmayanlar: erişilebilirlik izniyle çalışan kilit ekranı */
export const HAS_LOCK_SCREEN = STORE !== 'play';

export const PRICES = { monthly: '200 TL', lifetime: '500 TL' };

export interface StoredPremium {
  legacy?: boolean;
  plan?: string | null;
  /** Play'in planı en son doğruladığı an */
  checkedAt?: number;
  /** Google Play inceleme ekibi koduyla açıldı */
  review?: boolean;
  /** Hediye Premium kodunun özeti (data/lisanslar.ts) */
  license?: string;
}
/** Play'e bu süre boyunca hiç ulaşılamazsa Premium kapanır */
const OFFLINE_GRACE_MS = 30 * 86400000;

export const stillOwned = (s: StoredPremium, now = Date.now()): boolean => Boolean(s.plan) && now - (s.checkedAt ?? 0) < OFFLINE_GRACE_MS;
