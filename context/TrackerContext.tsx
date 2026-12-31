import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { refreshWidgets } from '@/modules/nur-widget';
import { cancelKabulReminder } from '@/services/notificationService';
import {
  addKazaDays,
  adjustKaza,
  applyMark,
  completeKaza,
  emptyTracker,
  loadTracker,
  saveTracker,
  type KazaKey,
  type PrayerMark,
  type TrackedPrayer,
  type TrackerState,
} from '@/services/prayerTracker';

interface TrackerCtx {
  tracker: TrackerState;
  ready: boolean;
  mark: (date: string, prayer: TrackedPrayer, mark: PrayerMark | null) => void;
  changeKaza: (key: KazaKey, delta: number) => void;
  prayKaza: (key: KazaKey) => void;
  addKaza: (days: number, withVitir: boolean) => void;
  resetKaza: () => void;
}

const Ctx = createContext<TrackerCtx | null>(null);

export function TrackerProvider({ children }: { children: ReactNode }) {
  const [tracker, setTracker] = useState<TrackerState>(emptyTracker);
  const [ready, setReady] = useState(false);
  const current = useRef(tracker);
  // Kayıt okunmadan gelen işlemler (ör. bildirimden açılış) okuma bitince sırayla uygulanır
  const queue = useRef<((s: TrackerState) => TrackerState)[] | null>([]);

  const commit = useCallback((fn: (s: TrackerState) => TrackerState) => {
    if (queue.current) {
      queue.current.push(fn);
      return;
    }
    const next = fn(current.current);
    if (next === current.current) return;
    current.current = next;
    setTracker(next);
    // Namaz Takibi widget'ı aynı kaydı okur: yazma bitince yenilenir
    void saveTracker(next).then(refreshWidgets);
  }, []);

  useEffect(() => {
    void loadTracker().then((saved) => {
      const pending = queue.current ?? [];
      queue.current = null;
      current.current = saved;
      setTracker(saved);
      for (const fn of pending) commit(fn);
      setReady(true);
    });
  }, [commit]);

  const value = useMemo<TrackerCtx>(
    () => ({
      tracker,
      ready,
      mark: (date, prayer, m) => {
        commit((s) => applyMark(s, date, prayer, m));
        // Zaten işaretlendi: namaz sonrası "işaretle" hatırlatmasına gerek yok
        if (m) void cancelKabulReminder(date, prayer);
      },
      changeKaza: (key, delta) => commit((s) => adjustKaza(s, key, delta)),
      prayKaza: (key) => commit((s) => completeKaza(s, key)),
      addKaza: (days, withVitir) => commit((s) => addKazaDays(s, days, withVitir)),
      resetKaza: () => commit((s) => ({ ...s, kaza: emptyTracker().kaza })),
    }),
    [tracker, ready, commit],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTracker(): TrackerCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTracker, TrackerProvider içinde kullanılmalı');
  return v;
}
