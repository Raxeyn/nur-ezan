import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioSource } from 'expo-audio';
import { getSound, type AdhanSoundId } from '@/constants/sounds';
import type { Settings } from './settings';

let player: AudioPlayer | null = null;
let modeSet = false;

async function ensureMode() {
  if (modeSet) return;
  modeSet = true;
  try {
    await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'duckOthers' });
  } catch {
    // web / desteklenmeyen platform
  }
}

export async function playSound(source: AudioSource | string): Promise<void> {
  await ensureMode();
  stopSound();
  player = createAudioPlayer(source);
  player.play();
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

/** Ayarlardaki seçili ezan sesini çalar (özel ses varsa onu). */
export function playAdhan(settings: Pick<Settings, 'adhanSound' | 'customSound'>, override?: AdhanSoundId): Promise<void> {
  const id = override ?? settings.adhanSound;
  if (id === 'custom' && settings.customSound) return playSound(settings.customSound.uri);
  return playSound(getSound(id).source);
}
