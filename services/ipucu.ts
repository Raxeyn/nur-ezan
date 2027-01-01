import { useSyncExternalStore } from 'react';
import { KEYS, readJSON, writeJSON } from './storage';

export interface Ipucu {
  title: string;
  text?: string;
  key: number;
}

/** Ekranın altında kısa süre görünen açıklama balonu: simgenin ne olduğunu ya da işlemin sonucunu söyler. */
let current: Ipucu | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function showIpucu(title: string, text?: string, ms = 3200): void {
  if (timer) clearTimeout(timer);
  current = { title, text, key: Date.now() };
  emit();
  timer = setTimeout(hideIpucu, ms);
}

export function hideIpucu(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!current) return;
  current = null;
  emit();
}

/** Sayfaya ilk girişte bir kez ne işe yaradığını anlatır. */
export async function firstVisitIpucu(id: string, title: string, text: string): Promise<void> {
  const seen = (await readJSON<string[]>(KEYS.seenTabs).catch(() => null)) ?? [];
  if (!Array.isArray(seen) || seen.includes(id)) return;
  await writeJSON(KEYS.seenTabs, [...seen, id]).catch(() => {});
  showIpucu(title, text, 4500);
}

export const useIpucu = () =>
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => null,
  );
