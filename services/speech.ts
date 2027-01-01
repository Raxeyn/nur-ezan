import * as IntentLauncher from 'expo-intent-launcher';
import * as Speech from 'expo-speech';
import { useSyncExternalStore } from 'react';
import { stopSound } from './audioService';
import { logWarn } from './http';

/**
 * Elif-Bâ için telefonun kendi Arapça sesi (metin okuma). Bir hoca kaydı değildir: harfi ve heceyi tanıtır, mahreci
 * tam öğretmez; ekranda da böyle belirtilir. Kayıt eklenirse data/elifba.ts içindeki hücrelere bağlanır.
 */
let active: string | null = null;
const listeners = new Set<() => void>();
const set = (key: string | null) => {
  if (active === key) return;
  active = key;
  listeners.forEach((l) => l());
};

/** Şu an okunan hücrenin kimliği */
export const useSpeaking = () =>
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => active,
  );

export function speakArabic(key: string, text: string, onDone?: () => void): void {
  stopSound();
  void Speech.stop();
  set(key);
  const end = () => {
    if (active === key) set(null);
  };
  Speech.speak(text, {
    language: 'ar',
    rate: 0.75,
    onDone: () => {
      if (active !== key) return;
      end();
      onDone?.();
    },
    onStopped: end,
    onError: (e) => {
      logWarn('ses', e);
      end();
    },
  });
}

/** Abdest anlatımı için telefonun Türkçe sesi. Ses yoksa ya da hata olursa onDone(false) ile hemen döner. */
export function speakTurkish(key: string, text: string, onDone?: (spoken: boolean) => void): void {
  stopSound();
  void Speech.stop();
  set(key);
  Speech.speak(text, {
    language: 'tr-TR',
    rate: 0.95,
    onDone: () => {
      if (active !== key) return;
      set(null);
      onDone?.(true);
    },
    onError: (e) => {
      logWarn('ses', e);
      if (active !== key) return;
      set(null);
      onDone?.(false);
    },
  });
}

export function stopSpeaking(): void {
  set(null);
  void Speech.stop();
}

/** Telefonda Arapça ses var mı? Ses motoru yanıt vermezse null (bilinmiyor). */
export async function hasArabicVoice(): Promise<boolean | null> {
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    return voices.length ? voices.some((v) => /^ar/i.test(v.language)) : null;
  } catch (e) {
    logWarn('ses', e);
    return null;
  }
}

/** Telefonun metin okuma ayarı: Arapça ses paketi buradan indirilir. */
export async function openVoiceSettings(): Promise<void> {
  try {
    await IntentLauncher.startActivityAsync('com.android.settings.TTS_SETTINGS');
  } catch {
    await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.SETTINGS).catch((e) => logWarn('ses', e));
  }
}
