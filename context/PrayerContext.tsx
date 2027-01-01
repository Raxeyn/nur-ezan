import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useSettings } from './SettingsContext';
import { DEFAULT_LOCATION, getCurrentLocation, isFallbackLocation, type UserLocation } from '@/services/locationService';
import { needsReschedule, scheduleAll, updateStickyPrayerBar } from '@/services/notificationService';
import { applyOffsets, cacheNeedsRefresh, fetchAndCache30Days, getTodayTimes, loadCache, type DayTimes, type PrayerCache } from '@/services/prayerTimeService';
import { syncWidgetData } from '@/services/widgetService';

interface PrayerCtx {
  days: DayTimes[];
  today?: DayTimes;
  location: UserLocation;
  loading: boolean;
  error: string | null;
  offline: boolean;
  /** Konum bulunamadı: İstanbul'un vakitleri gösteriliyor */
  locationUnknown: boolean;
  refresh: (opts?: { force?: boolean; relocate?: boolean }) => Promise<void>;
}

/** Uygulama açılınca konum en fazla bu sıklıkta sessizce denetlenir */
const FOLLOW_MS = 15 * 60 * 1000;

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
  /** Yenileme sürerken gelen istek kaybolmasın: bitince çalışır */
  const queued = useRef<{ force?: boolean; relocate?: boolean } | null>(null);
  const followedAt = useRef(0);
  const hasCache = useRef(false);

  const refreshRef = useRef<PrayerCtx['refresh'] | null>(null);
  const refresh = useCallback(
    async (opts?: { force?: boolean; relocate?: boolean }) => {
      if (busy.current) {
        if (opts) queued.current = { ...queued.current, ...opts };
        return;
      }
      busy.current = true;
      // Uygulamaya her dönüşteki sessiz denetim yenileme simgesi göstermez
      if (opts || !hasCache.current) setLoading(true);
      try {
        const cached = await loadCache().catch(() => null);
        if (cached) {
          hasCache.current = true;
          // Aynı veriyse eski nesne kalır: bildirimler boşuna yeniden kurulmaz
          setCache((prev) => (prev && prev.fetchedAt === cached.fetchedAt && prev.days[0]?.date === cached.days[0]?.date ? prev : cached));
        }
        let loc: UserLocation | null = settings.manualLocation ?? null;
        if (!loc && (opts?.relocate || !cached)) {
          loc = await getCurrentLocation().catch(() => null);
        } else if (!loc && (isFallbackLocation(cached?.location) || Date.now() - followedAt.current > FOLLOW_MS)) {
          // Başka bir şehre gidildiyse ya da konum sonradan açıldıysa vakitler kendiliğinden düzelir (izin sorulmaz)
          loc = await getCurrentLocation({ ask: false }).catch(() => null);
        }
        if (loc) followedAt.current = Date.now();
        const target = loc ?? cached?.location ?? DEFAULT_LOCATION;
        if (opts?.force || cacheNeedsRefresh(cached, target)) {
          try {
            const fresh = await fetchAndCache30Days(target);
            hasCache.current = true;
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
        const again = queued.current;
        queued.current = null;
        if (again) void refreshRef.current?.(again);
      }
    },
    [settings.manualLocation],
  );

  refreshRef.current = refresh;

  // Elle seçilen şehirden otomatik konuma dönülünce yer yeniden bulunur
  const wasManual = useRef(false);
  useEffect(() => {
    if (!ready) return;
    const manual = !!settings.manualLocation;
    void refresh(wasManual.current && !manual ? { relocate: true } : undefined);
    wasManual.current = manual;
  }, [ready, refresh, settings.manualLocation]);

  // Uygulama ön plana gelince gün değişmişse yenile
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        const k = new Date().toDateString();
        setDayKey((prev) => (prev === k ? prev : k));
        void refreshRef.current?.();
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

  const days = useMemo(() => applyOffsets(cache?.days ?? [], settings.timeOffsets), [cache, settings.timeOffsets]);

  // Bildirimleri ve widget verisini güncel tut
  useEffect(() => {
    if (!ready || !cache) return;
    const t = setTimeout(() => {
      void scheduleAll(days, settings).catch(() => {});
      void updateStickyPrayerBar(days, settings, cache.location.label).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [ready, days, dayKey, scheduleTick, settings.adhanEnabled, settings.adhanSound, settings.customSound?.channelId, settings.preAlertSound, settings.prayerNotifs, settings.stickyBarEnabled, settings.stickyBarStyle, settings.stickyShowHijri, settings.showHadithInNotifications, settings.accent, settings.appTheme, settings.hijriDayNotif, settings.prayedReminder, settings.specialNotifs]); // eslint-disable-line react-hooks/exhaustive-deps

  // Widget verisi: görünüm ayarları (Widget Düzenleme) değişince ana ekrandaki widget anında yenilenir.
  const widgetSig = `${settings.accent}|${JSON.stringify(settings.widget)}|${JSON.stringify(settings.lockScreen)}|${JSON.stringify(settings.paper)}`;
  const widgetSigRef = useRef<string | null>(null);
  useEffect(() => {
    if (!ready || !cache) return;
    const changed = widgetSigRef.current !== null && widgetSigRef.current !== widgetSig;
    widgetSigRef.current = widgetSig;
    const t = setTimeout(() => void syncWidgetData(days, settings, cache.location.label), changed ? 350 : 800);
    return () => clearTimeout(t);
  }, [ready, days, dayKey, widgetSig]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo<PrayerCtx>(() => {
    return {
      days,
      today: getTodayTimes(days),
      location: cache?.location ?? settings.manualLocation ?? DEFAULT_LOCATION,
      loading,
      error,
      offline,
      locationUnknown: !!cache && !loading && !settings.manualLocation && isFallbackLocation(cache?.location),
      refresh,
    };
    // dayKey: gün değişince "today" yeniden hesaplansın
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, cache, loading, error, offline, refresh, settings.manualLocation, dayKey]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrayer(): PrayerCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePrayer, PrayerProvider içinde kullanılmalı');
  return v;
}
