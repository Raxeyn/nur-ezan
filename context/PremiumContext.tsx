import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { hasAccess, STORE, type Entitlement, type PremiumFeature } from '@/services/premium';
import { KEYS, readJSON, writeJSON } from '@/services/storage';

interface PremiumCtx {
  store: Entitlement['store'];
  owned: boolean;
  can: (f: PremiumFeature) => boolean;
}

const Ctx = createContext<PremiumCtx | null>(null);

export function PremiumProvider({ children }: { children: ReactNode }) {
  const [legacy, setLegacy] = useState(false);

  useEffect(() => {
    // Ücretsiz sürümü kullananlar işaretlenir: Play sürümüne geçince o özellikler ellerinde kalır
    if (STORE === 'github') void writeJSON(KEYS.premium, { legacy: true });
    else void readJSON<{ legacy?: boolean }>(KEYS.premium).then((v) => setLegacy(v?.legacy === true));
  }, []);

  const value = useMemo<PremiumCtx>(() => {
    const e: Entitlement = { store: STORE, owned: false, legacy };
    return { store: STORE, owned: e.owned, can: (f) => hasAccess(f, e) };
  }, [legacy]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePremium(): PremiumCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePremium, PremiumProvider içinde kullanılmalı');
  return v;
}
