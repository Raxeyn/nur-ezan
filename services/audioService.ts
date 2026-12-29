import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioSource } from 'expo-audio';
import { getAlertSound, getSound, type AdhanSoundId, type AlertSoundId, type UnifiedSoundId } from '@/constants/sounds';
import { useSyncExternalStore } from 'react';
import { coverFile, coverFor } from './coverArt';
import { logWarn } from './http';
import type { Settings } from './settings';

export type PlayResult = { ok: true } | { ok: false; reason: 'missing' | 'error' };

export interface AudioMeta {
  key?: string;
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

export type AudioState = {
  /** Çalan sesin kimliği ("radyo:…", "kuran:…", "dua:…", "ses:…", "namaz"); boşta null */
  key: string | null;
  status: 'idle' | 'loading' | 'playing' | 'paused' | 'error';
  title: string;
  subtitle: string;
};

const IDLE: AudioState = { key: null, status: 'idle', title: '', subtitle: '' };
/** Canlı yayın / tilavet bu sürede başlamazsa hata sayılır */
const START_TIMEOUT_MS = 20000;

let player: AudioPlayer | null = null;
let modeSet = false;
let statusSub: { remove: () => void } | null = null;
let startTimer: ReturnType<typeof setTimeout> | null = null;
let state: AudioState = IDLE;
const listeners = new Set<() => void>();

function setState(patch: Partial<AudioState>) {
  const next = { ...state, ...patch };
  if (next.key === state.key && next.status === state.status && next.title === state.title && next.subtitle === state.subtitle) return;
  state = next;
  listeners.forEach((l) => l());
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

/** Ortak oynatıcının durumu: bütün çal/durdur düğmeleri ve mini oynatıcı buradan beslenir. */
export function useAudio(): AudioState {
  return useSyncExternalStore(subscribe, () => state);
}

async function ensureMode() {
  if (modeSet) return;
  modeSet = true;
  try {
    await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' });
  } catch (e) {
    modeSet = false;
    logWarn('ses', e);
  }
}

function release() {
  if (startTimer) clearTimeout(startTimer);
  startTimer = null;
  statusSub?.remove();
  statusSub = null;
  const old = player;
  player = null;
  if (!old) return;
  for (const step of [() => old.clearLockScreenControls(), () => old.pause(), () => old.remove()]) {
    try {
      step();
    } catch {
      // yerel oynatıcı zaten bırakılmış
    }
  }
}

export async function playSound(source: AudioSource | string | null | undefined, meta: AudioMeta, onStatus?: (progress: PlaybackProgress) => void): Promise<PlayResult> {
  release();
  const info = { key: meta.key ?? null, title: meta.title, subtitle: meta.artist ?? 'Taha' };
  if (!source) {
    setState(IDLE);
    return { ok: false, reason: 'missing' };
  }
  setState({ ...info, status: 'loading' });
  try {
    // Kapak hazır değilse ses bekletilmez
    const [, artworkUrl] = await Promise.all([ensureMode(), Promise.race([coverFile(coverFor(info.key)), new Promise<undefined>((r) => setTimeout(() => r(undefined), 700))])]);
    // Beklerken başka bir ses başlatıldıysa ya da durdurulduysa bu istek geçersizdir
    if (state.key !== info.key || state.status !== 'loading') return { ok: false, reason: 'error' };
    release();
    const current = createAudioPlayer(source, { updateInterval: 150, keepAudioSessionActive: true });
    player = current;
    const armTimeout = () => {
      startTimer = setTimeout(() => {
        if (player !== current || state.status !== 'loading') return;
        logWarn('ses', `başlamadı: ${info.key ?? info.title}`);
        release();
        setState({ status: 'error' });
      }, START_TIMEOUT_MS);
    };
    armTimeout();
    statusSub = current.addListener('playbackStatusUpdate', (s) => {
      if (player !== current) return;
      if (s.playing && state.status !== 'playing') {
        if (startTimer) clearTimeout(startTimer);
        startTimer = null;
        setState({ status: 'playing' });
      }
      onStatus?.({ currentTime: s.currentTime ?? 0, duration: s.duration ?? 0, playing: Boolean(s.playing), didJustFinish: Boolean(s.didJustFinish) });
      // onStatus sıradaki sesi başlatmadıysa bitti: düğmeler ve mini oynatıcı kapanır
      if (s.didJustFinish && player === current) {
        release();
        setState(IDLE);
      }
    });
    try {
      current.setActiveForLockScreen(true, { title: meta.title, artist: info.subtitle, albumTitle: meta.album ?? 'Taha', artworkUrl }, { showSeekBackward: false, showSeekForward: false });
    } catch (e) {
      logWarn('ses', e);
    }
    current.play();
    return { ok: true };
  } catch (e) {
    logWarn('ses', e);
    release();
    setState({ status: 'error' });
    return { ok: false, reason: 'error' };
  }
}

export function pauseSound(): void {
  if (!player) return;
  player.pause();
  setState({ status: 'paused' });
}

export function resumeSound(): void {
  if (!player) return;
  player.play();
  setState({ status: 'playing' });
}

/** Sesi durdurur. prefix verilirse yalnızca o türdeki ses durur (ör. ayar ekranı kapanırken radyo kesilmez). */
export function stopSound(prefix?: string): void {
  if (prefix && !state.key?.startsWith(prefix)) return;
  release();
  setState(IDLE);
}

/** Aynı ses çalıyorsa durdurur, değilse çalar. */
export function toggleSound(source: AudioSource | string | null | undefined, meta: AudioMeta & { key: string }): Promise<PlayResult> | undefined {
  if (state.key === meta.key && (state.status === 'playing' || state.status === 'loading')) {
    stopSound();
    return undefined;
  }
  return playSound(source, meta);
}

/** Ayarlardaki seçili ezan sesini çalar (özel MP3 varsa onu). */
export function playAdhan(settings: Pick<Settings, 'adhanSound' | 'customSound'>): Promise<PlayResult> {
  const id = settings.adhanSound;
  if (id === 'custom') {
    return playSound(settings.customSound?.uri ?? null, {
      key: 'ses:custom',
      title: settings.customSound?.name ?? 'Özel Ezan',
      artist: 'Taha Ezan Vakti',
      album: 'Ezan',
    });
  }
  if (id === 'sistem') {
    return Promise.resolve({ ok: false, reason: 'missing' });
  }
  const alert = getAlertSound(id as AlertSoundId);
  if (alert) {
    return playSound(alert.source, {
      key: `ses:${id}`,
      title: alert.label,
      artist: 'Taha · Ortak Ses',
      album: 'Taha',
    });
  }
  const sound = getSound(id as AdhanSoundId);
  return playSound(sound.source, {
    key: `ses:${id}`,
    title: sound.label,
    artist: 'Taha Ezan Vakti',
    album: 'Ezan',
  });
}

/** Ses seçimlerinde dinle / durdur. */
export function toggleUnifiedSound(settings: Pick<Settings, 'adhanSound' | 'customSound'>, id: UnifiedSoundId): Promise<PlayResult> {
  if (state.key === `ses:${id}` && (state.status === 'playing' || state.status === 'loading')) {
    stopSound();
    return Promise.resolve({ ok: true });
  }
  return playAdhan({ ...settings, adhanSound: id });
}
