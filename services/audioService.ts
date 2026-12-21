import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioSource } from 'expo-audio';
import { getAlertSound, getSound, type AdhanSoundId, type AlertSoundId, type UnifiedSoundId } from '@/constants/sounds';
import type { Settings } from './settings';

export type PlayResult = { ok: true } | { ok: false; reason: 'missing' | 'error' };

export interface AudioMeta {
  title: string;
  artist?: string;
  album?: string;
}

export interface PlaybackProgress {
  currentTime: number;
  duration: number;
  playing: boolean;
  didJustFinish: boolean;
}

let player: AudioPlayer | null = null;
let modeSet = false;
let statusSub: { remove: () => void } | null = null;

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
  onStatus?: (progress: PlaybackProgress) => void,
): Promise<PlayResult> {
  if (!source) {
    stopSound();
    return { ok: false, reason: 'missing' };
  }
  try {
    await ensureMode();
    stopSound();
    player = createAudioPlayer(source, { updateInterval: 150, keepAudioSessionActive: true });
    if (onStatus) {
      statusSub = player.addListener('playbackStatusUpdate', (s) => {
        onStatus({
          currentTime: s.currentTime ?? 0,
          duration: s.duration ?? 0,
          playing: Boolean(s.playing),
          didJustFinish: Boolean(s.didJustFinish),
        });
      });
    }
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
      // kilit ekranı desteklenmeyen ortam
    }
    player.play();
    return { ok: true };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

export function pauseSound(): void {
  try {
    player?.pause();
  } catch {
    // yoksay
  }
}

export function resumeSound(): void {
  try {
    player?.play();
  } catch {
    // yoksay
  }
}

export function stopSound(): void {
  if (statusSub) {
    try {
      statusSub.remove();
    } catch {
      // yoksay
    }
    statusSub = null;
  }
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

/** Ayarlardaki seçili ezan sesini çalar (özel MP3 varsa onu). */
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
  if (id === 'sistem') {
    return Promise.resolve({ ok: false, reason: 'missing' });
  }
  const alert = getAlertSound(id as AlertSoundId);
  if (alert) {
    return playSound(alert.source, {
      title: alert.label,
      artist: 'NÛR · Ortak Ses',
      album: 'NÛR',
    });
  }
  const sound = getSound(id as AdhanSoundId);
  return playSound(sound.source, {
    title: sound.label,
    artist: 'NÛR Ezan Vakti',
    album: 'Ezan',
  });
}

/** Seçili ön uyarı / alarm sesini dinletir. */
export function playAlertSound(id: AlertSoundId): Promise<PlayResult> {
  const sound = getAlertSound(id);
  if (!sound) return Promise.resolve({ ok: false, reason: 'missing' });
  return playSound(sound.source, {
    title: sound.label,
    artist: 'NÛR Uyarı Sesi',
    album: 'Uyarı',
  });
}

/** Tek ses seçimini ezan veya bildirim kaynağına göre çalar. */
export function playUnifiedSound(settings: Pick<Settings, 'adhanSound' | 'customSound'>, id: UnifiedSoundId): Promise<PlayResult> {
  if (id === 'custom' || id === 'istanbul' || id === 'mekke' || id === 'medine' || id === 'sabah' || id === 'kudus' || id === 'misir') {
    return playAdhan({ ...settings, adhanSound: id }, id);
  }
  if (id === 'sistem') return Promise.resolve({ ok: false, reason: 'missing' });
  const alert = getAlertSound(id);
  return alert ? playSound(alert.source, { title: alert.label, artist: 'NÛR · Ortak Ses', album: 'NÛR' }) : Promise.resolve({ ok: false, reason: 'missing' });
}
