import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useSettings } from './SettingsContext';
import { DEFAULT_LOCATION, getCurrentLocation, type UserLocation } from '@/services/locationService';
import { needsReschedule, scheduleAll, updateStickyPrayerBar } from '@/services/notificationService';
import { cacheNeedsRefresh, fetchAndCache30Days, getTodayTimes, loadCache, type DayTimes, type PrayerCache } from '@/services/prayerTimeService';
import { syncWidgetData } from '@/services/widgetService';

interface PrayerCtx {
  days: DayTimes[];
  today?: DayTimes;
  location: UserLocation;
  loading: boolean;
  error: string | null;
  offline: boolean;
  refresh: (opts?: { force?: boolean; relocate?: boolean }) => Promise<void>;
}

const Ctx = createContext<PrayerCtx | null>(null);

export function PrayerProvider({ children }: { children: ReactNode }) {
  const { settings, ready } = useSettings();
  const [cache, setCache] = useState<PrayerCache | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [dayKey, setDayKey] = useState(() => new Date().toDateString());
  /** Ön plana dönüşte bildirimlerin yeniden kurulmasını tetikler (izin / saat dilimi değişimi, eski kurulum). */
  const [scheduleTick, setScheduleTick] = useState(0);
  const busy = useRef(false);

  const refresh = useCallback(
    async (opts?: { force?: boolean; relocate?: boolean }) => {
      if (busy.current) return;
      busy.current = true;
      setLoading(true);
      try {
        const cached = await loadCache().catch(() => null);
        if (cached) setCache(cached);
        let loc: UserLocation | null = settings.manualLocation ?? null;
        if (!loc && (opts?.relocate || !cached)) loc = await getCurrentLocation().catch(() => null);
        const target = loc ?? cached?.location ?? DEFAULT_LOCATION;
        if (opts?.force || cacheNeedsRefresh(cached, target)) {
          try {
            const fresh = await fetchAndCache30Days(target);
            setCache(fresh);
            setOffline(false);
            setError(null);
          } catch {
            setOffline(true);
            if (!cached || !getTodayTimes(cached.days)) setError('Vakitler alınamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.');
          }
        }
      } finally {
        busy.current = false;
        setLoading(false);
      }
    },
    [settings.manualLocation],
  );

  useEffect(() => {
    if (ready) void refresh();
  }, [ready, refresh]);

  // Uygulama ön plana gelince gün değişmişse yenile
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        const k = new Date().toDateString();
        setDayKey((prev) => (prev === k ? prev : k));
        void needsReschedule()
          .then((yes) => yes && setScheduleTick((n) => n + 1))
          .catch(() => {});
      }
    });
    return () => sub.remove();
  }, []);

  // Uygulama açıkken gece yarısı geçilirse "bugün"ü kendiliğinden yenile
  useEffect(() => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
    const t = setTimeout(() => setDayKey(new Date().toDateString()), Math.max(1000, midnight.getTime() - now.getTime()));
    return () => clearTimeout(t);
  }, [dayKey]);

  useEffect(() => {
    if (ready && cache) void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayKey]);

  // Bildirimleri ve widget verisini güncel tut
  useEffect(() => {
    if (!ready || !cache) return;
    const t = setTimeout(() => {
      void scheduleAll(cache.days, settings).catch(() => {});
      void updateStickyPrayerBar(cache.days, settings, cache.location.label).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [ready, cache, dayKey, scheduleTick, settings.adhanEnabled, settings.adhanSound, settings.preAlertSound, settings.prayerNotifs, settings.appName, settings.stickyBarEnabled, settings.stickyBarStyle, settings.stickyShowHijri, settings.showHadithInNotifications, settings.accent, settings.appTheme, settings.hijriDayNotif, settings.prayedReminder, settings.specialNotifs]); // eslint-disable-line react-hooks/exhaustive-deps

  // Widget verisi: görünüm ayarları (Widget Düzenleme) değişince ana ekrandaki widget anında yenilenir.
  const widgetSig = `${settings.appName}|${settings.accent}|${JSON.stringify(settings.widget)}|${JSON.stringify(settings.lockScreen)}`;
  const widgetSigRef = useRef<string | null>(null);
  useEffect(() => {
    if (!ready || !cache) return;
    const changed = widgetSigRef.current !== null && widgetSigRef.current !== widgetSig;
    widgetSigRef.current = widgetSig;
    const t = setTimeout(() => void syncWidgetData(cache.days, settings, cache.location.label, changed), changed ? 350 : 800);
    return () => clearTimeout(t);
  }, [ready, cache, dayKey, widgetSig]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo<PrayerCtx>(() => {
    const days = cache?.days ?? [];
    return {
      days,
      today: getTodayTimes(days),
      location: cache?.location ?? settings.manualLocation ?? DEFAULT_LOCATION,
      loading,
      error,
      offline,
      refresh,
    };
    // dayKey: gün değişince "today" yeniden hesaplansın
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cache, loading, error, offline, refresh, settings.manualLocation, dayKey]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrayer(): PrayerCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePrayer, PrayerProvider içinde kullanılmalı');
  return v;
}
