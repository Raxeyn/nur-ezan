import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, AppState } from 'react-native';
import { buy, currentPlan, onPurchase, type Offers, type PlanId } from '@/services/billing';
import { logWarn } from '@/services/http';
import { hasAccess, stillOwned, STORE, type Entitlement, type PremiumFeature, type StoredPremium } from '@/services/premium';
import { KEYS, readJSON, writeJSON } from '@/services/storage';

interface PremiumCtx {
  store: Entitlement['store'];
  owned: boolean;
  plan: PlanId | null;
  can: (f: PremiumFeature) => boolean;
  purchase: (plan: PlanId, offers: Offers) => Promise<void>;
  /** Hesaptaki satın almaları yeniden okur; bulunan planı döndürür, ulaşılamazsa hata fırlatır. */
  restore: () => Promise<PlanId | null>;
}

const Ctx = createContext<PremiumCtx | null>(null);

export function PremiumProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<StoredPremium>({});
  const ref = useRef(saved);

  const store = useCallback((patch: StoredPremium) => {
    ref.current = { ...ref.current, ...patch };
    setSaved(ref.current);
    void writeJSON(KEYS.premium, ref.current);
  }, []);

  const restore = useCallback(async () => {
    const plan = await currentPlan();
    store({ plan, checkedAt: Date.now() });
    return plan;
  }, [store]);

  useEffect(() => {
    // Ücretsiz sürümü kullananlar işaretlenir: Play sürümüne geçince o özellikler ellerinde kalır
    if (STORE === 'github') {
      void writeJSON(KEYS.premium, { legacy: true });
      return;
    }
    let alive = true;
    let stop: (() => void) | undefined;
    const check = () => void restore().catch((e) => logWarn('premium', e));
    void readJSON<StoredPremium>(KEYS.premium).then((v) => {
      if (!alive) return;
      ref.current = { ...v, ...ref.current };
      setSaved(ref.current);
      check();
    });
    void onPurchase(
      (plan) => {
        store({ plan, checkedAt: Date.now() });
        Alert.alert('Premium açıldı', 'Allah razı olsun. Bütün özellikler hazır.');
      },
      () => Alert.alert('Ödeme bekleniyor', 'Ödemen onaylanınca Premium kendiliğinden açılır.'),
      (message) => Alert.alert('Satın alma', message),
    )
      .then((off) => (alive ? (stop = off) : off()))
      .catch((e) => logWarn('premium', e));
    // Abonelik Play'de iptal edilmiş ya da yenilenmiş olabilir
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      alive = false;
      stop?.();
      sub.remove();
    };
  }, [restore, store]);

  const value = useMemo<PremiumCtx>(() => {
    const owned = stillOwned(saved);
    const e: Entitlement = { store: STORE, owned, legacy: saved.legacy === true };
    return { store: STORE, owned, plan: owned ? (saved.plan as PlanId) : null, can: (f) => hasAccess(f, e), purchase: buy, restore };
  }, [saved, restore]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePremium(): PremiumCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePremium, PremiumProvider içinde kullanılmalı');
  return v;
}
