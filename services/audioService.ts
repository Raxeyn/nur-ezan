import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioSource } from 'expo-audio';
import { getSound, type AdhanSoundId } from '@/constants/sounds';
import type { Settings } from './settings';

export type PlayResult = { ok: true } | { ok: false; reason: 'missing' | 'error' };

export interface AudioMeta {
  title: string;
  artist?: string;
  album?: string;
}

let player: AudioPlayer | null = null;
let modeSet = false;

async function ensureMode() {
  if (modeSet) return;
  modeSet = true;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
  } catch {
    // web / desteklenmeyen platform
  }
}

export async function playSound(
  source: AudioSource | string | null | undefined,
  meta?: AudioMeta,
): Promise<PlayResult> {
  if (!source) {
    stopSound();
    return { ok: false, reason: 'missing' };
  }
  try {
    await ensureMode();
    stopSound();
    player = createAudioPlayer(source, { keepAudioSessionActive: true });
    try {
      player.setActiveForLockScreen(
        true,
        {
          title: meta?.title ?? 'NÛR',
          artist: meta?.artist ?? 'NÛR · Ezan & Kur’an',
          albumTitle: meta?.album ?? 'NÛR',
        },
        { showSeekBackward: false, showSeekForward: false },
      );
    } catch {
      // web veya kilit ekranı desteklemeyen ortam
    }
    player.play();
    return { ok: true };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

export function stopSound(): void {
  if (player) {
    try {
      player.clearLockScreenControls();
    } catch {
      // yoksay
    }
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
 * Kilit ekranında ve bildirim panelinde medya oynatıcı olarak görünür.
 */
export function playAdhan(
  settings: Pick<Settings, 'adhanSound' | 'customSound'>,
  override?: AdhanSoundId,
): Promise<PlayResult> {
  const id = override ?? settings.adhanSound;
  if (id === 'custom') {
    return playSound(settings.customSound?.uri ?? null, {
      title: settings.customSound?.name ?? 'Özel Ezan',
      artist: 'NÛR Ezan Vakti',
      album: 'Ezan',
    });
  }
  const sound = getSound(id);
  return playSound(sound.source, {
    title: sound.label,
    artist: 'NÛR Ezan Vakti',
    album: 'Ezan',
  });
}
