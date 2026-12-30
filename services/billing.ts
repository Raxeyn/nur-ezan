import type { ProductAndroid, ProductSubscription, Purchase } from 'expo-iap';
import { logWarn } from './http';
import { STORE } from './premium';

/**
 * Google Play satın almaları (yalnızca Play sürümü). Ürünler Play Console'da aynı kimliklerle açılmalıdır:
 *  - premium_aylik     : abonelik, aylık temel plan
 *  - premium_omurboyu  : tek seferlik ürün
 * expo-iap yalnızca burada ve gerektiğinde yüklenir: GitHub sürümünde yerel modülü bulunmaz.
 */
export const MONTHLY = 'premium_aylik';
export const LIFETIME = 'premium_omurboyu';
export type PlanId = typeof MONTHLY | typeof LIFETIME;
const PLANS: string[] = [MONTHLY, LIFETIME];

export interface Offers {
  monthly: { price: string; token: string } | null;
  lifetime: { price: string; token?: string } | null;
}

type Iap = typeof import('expo-iap');
let connection: Promise<Iap> | null = null;
function connect(): Promise<Iap> {
  if (STORE !== 'play') return Promise.reject(new Error('Bu sürümde satın alma yok.'));
  connection ??= (async () => {
    const iap = require('expo-iap') as Iap;
    if (!(await iap.initConnection())) throw new Error('Google Play’e bağlanılamadı.');
    return iap;
  })().catch((e) => {
    connection = null; // sonraki denemede yeniden bağlan
    throw e;
  });
  return connection;
}

/** Ödemesi tamamlanmış, askıya alınmamış bir Premium satın alması mı? (bekleyen ödeme sayılmaz) */
export function isValidPurchase(p: { productId: string; purchaseState: string; isSuspendedAndroid?: boolean | null }): boolean {
  return PLANS.includes(p.productId) && p.purchaseState === 'purchased' && p.isSuspendedAndroid !== true;
}

/** Google, 3 gün içinde onaylanmayan satın almayı iade eder. */
async function acknowledge(iap: Iap, p: Purchase): Promise<void> {
  if ((p as { isAcknowledgedAndroid?: boolean | null }).isAcknowledgedAndroid === true) return;
  await iap.finishTransaction({ purchase: p, isConsumable: false }).catch((e: unknown) => logWarn('satın alma', e));
}

/** Hesaptaki Premium: aylık mı, ömür boyu mu? Play'e ulaşılamazsa hata fırlatır (çağıran son bilineni korur). */
export async function currentPlan(): Promise<PlanId | null> {
  const iap = await connect();
  const valid = (await iap.getAvailablePurchases()).filter(isValidPurchase);
  for (const p of valid) await acknowledge(iap, p);
  const ids = valid.map((p) => p.productId);
  return ids.includes(LIFETIME) ? LIFETIME : ids.includes(MONTHLY) ? MONTHLY : null;
}

export async function loadOffers(): Promise<Offers> {
  const iap = await connect();
  const subs = ((await iap.fetchProducts({ skus: [MONTHLY], type: 'subs' })) ?? []) as ProductSubscription[];
  const once = ((await iap.fetchProducts({ skus: [LIFETIME], type: 'in-app' })) ?? []) as ProductAndroid[];
  const offer = subs.find((s) => s.id === MONTHLY)?.subscriptionOffers?.find((o) => o.offerTokenAndroid);
  const life = once.find((p) => p.id === LIFETIME);
  const lifeOffer = life?.discountOffers?.find((o) => o.offerTokenAndroid && !o.rentalDetailsAndroid);
  // Play Console'da henüz açılmamış ürün boş fiyatla gelebilir: satılmıyor sayılır
  const lifePrice = life?.displayPrice || lifeOffer?.displayPrice;
  return { monthly: offer?.offerTokenAndroid ? { price: offer.displayPrice, token: offer.offerTokenAndroid } : null, lifetime: lifePrice ? { price: lifePrice, token: life?.displayPrice ? undefined : (lifeOffer?.offerTokenAndroid ?? undefined) } : null };
}

/** Google Play'in ödeme penceresini açar; sonuç onPurchase dinleyicisine gelir. */
export async function buy(plan: PlanId, offers: Offers): Promise<void> {
  const iap = await connect();
  if (plan === MONTHLY) {
    if (!offers.monthly) throw new Error('Aylık plan şu an alınamıyor.');
    await iap.requestPurchase({ type: 'subs', request: { google: { skus: [MONTHLY], subscriptionOffers: [{ sku: MONTHLY, offerToken: offers.monthly.token }] } } });
  } else {
    await iap.requestPurchase({ type: 'in-app', request: { google: { skus: [LIFETIME], offerToken: offers.lifetime?.token } } });
  }
}

/** Satın alma sonuçlarını dinler. Kapatma işlevini döndürür. */
export async function onPurchase(done: (plan: PlanId) => void, pending: () => void, failed: (message: string) => void): Promise<() => void> {
  const iap = await connect();
  const ok = iap.purchaseUpdatedListener((p) => {
    if (isValidPurchase(p)) {
      void acknowledge(iap, p);
      done(p.productId as PlanId);
    } else if (p.purchaseState === 'pending') pending();
  });
  const bad = iap.purchaseErrorListener((e) => {
    if (e.code !== iap.ErrorCode.UserCancelled) failed(e.code === iap.ErrorCode.AlreadyOwned ? 'Bu satın alma hesabında zaten var. “Satın aldıklarımı geri getir”e dokun.' : 'Ödeme tamamlanamadı. Tekrar dene.');
  });
  return () => {
    ok.remove();
    bad.remove();
  };
}

export const SUBSCRIPTIONS_URL = `https://play.google.com/store/account/subscriptions?sku=${MONTHLY}&package=com.nur.ezan`;
