import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioSource } from 'expo-audio';
import { getSound, type AdhanSoundId } from '@/constants/sounds';
import type { Settings } from './settings';

export type PlayResult = { ok: true } | { ok: false; reason: 'missing' | 'error' };

let player: AudioPlayer | null = null;
let modeSet = false;

async function ensureMode() {
  if (modeSet) return;
  modeSet = true;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'duckOthers',
    });
  } catch {
    // web / desteklenmeyen platform
  }
}

export async function playSound(source: AudioSource | string | null | undefined): Promise<PlayResult> {
  if (!source) {
    stopSound();
    return { ok: false, reason: 'missing' };
  }
  try {
    await ensureMode();
    stopSound();
    player = createAudioPlayer(source);
    player.play();
    return { ok: true };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

export function stopSound(): void {
  if (player) {
    try {
      player.pause();
      player.remove();
    } catch {
      // zaten kaldırılmış
    }
    player = null;
  }
}

export function isPlaying(): boolean {
  return Boolean(player?.playing);
}

/**
 * Ayarlardaki seçili ezan sesini çalar (özel MP3 varsa onu).
 * Gerçek MP3 dosyası henüz eklenmemişse yapay ses çalmaz, 'missing' döner.
 */
export function playAdhan(
  settings: Pick<Settings, 'adhanSound' | 'customSound'>,
  override?: AdhanSoundId,
): Promise<PlayResult> {
  const id = override ?? settings.adhanSound;
  if (id === 'custom') {
    return playSound(settings.customSound?.uri ?? null);
  }
  const sound = getSound(id);
  return playSound(sound.source);
}
