import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, normalizeSettings, type Settings } from '@/services/settings';
import { KEYS, readJSON, writeJSON } from '@/services/storage';

interface SettingsCtx {
  settings: Settings;
  ready: boolean;
  update: (patch: Partial<Settings>) => void;
}

const Ctx = createContext<SettingsCtx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  // Depo okunmadan gelen değişiklikler (varsayılanların kayıtlı ayarların üstüne yazılmasını önler)
  const pending = useRef<Partial<Settings>>({});

  useEffect(() => {
    readJSON<Partial<Settings>>(KEYS.settings).then((saved) => {
      const hasPending = Object.keys(pending.current).length > 0;
      const merged = normalizeSettings({ ...(saved ?? {}), ...pending.current });
      pending.current = {};
      setSettings(merged);
      readyRef.current = true;
      if (hasPending) void writeJSON(KEYS.settings, merged);
      setReady(true);
    });
  }, []);

  const update = useCallback((patch: Partial<Settings>) => {
    if (!readyRef.current) pending.current = { ...pending.current, ...patch };
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (readyRef.current) void writeJSON(KEYS.settings, next);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ settings, ready, update }), [settings, ready, update]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings(): SettingsCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSettings, SettingsProvider içinde kullanılmalı');
  return v;
}
