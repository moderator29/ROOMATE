/**
 * The sound bus.
 *
 * One Howl per sound, two volume sliders, a mute, and all three remembered
 * between visits. Nothing plays until the player taps Play: Safari on iPhone
 * only lets an audio context start inside a real gesture, so `unlockAudio()`
 * is wired to that button and every other call waits for it.
 *
 * Music ducks while an effect plays, so a confirmation is never buried.
 */

import { Howl, Howler } from 'howler';
import { SOUNDS, type SoundId } from './sounds.ts';

const STORAGE_KEY = 'roomate.audio';

export interface AudioSettings {
  /** The master bus: every channel is multiplied by this. */
  readonly master: number;
  readonly music: number;
  readonly sfx: number;
  readonly muted: boolean;
}

const DEFAULTS: AudioSettings = { master: 1, music: 0.7, sfx: 0.9, muted: false };

function readSettings(): AudioSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return DEFAULTS;
    const candidate = parsed as Partial<AudioSettings>;
    return {
      master: clamp01(candidate.master ?? DEFAULTS.master),
      music: clamp01(candidate.music ?? DEFAULTS.music),
      sfx: clamp01(candidate.sfx ?? DEFAULTS.sfx),
      muted: candidate.muted === true,
    };
  } catch {
    // A locked-down browser with no storage still gets sound.
    return DEFAULTS;
  }
}

function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

let settings = readSettings();
let unlocked = false;
const howls = new Map<SoundId, Howl>();
const listeners = new Set<(settings: AudioSettings) => void>();

/** How far the music drops while an effect plays, and for how long. */
const DUCK_TO = 0.45;
const DUCK_MS = 420;
let duckUntil = 0;
let duckTimer: ReturnType<typeof setTimeout> | null = null;

function persist(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Nothing to do: the setting simply will not survive the visit.
  }
}

function howlFor(id: SoundId): Howl {
  const existing = howls.get(id);
  if (existing) return existing;
  const def = SOUNDS[id];
  const howl = new Howl({
    src: [def.src],
    loop: def.loop === true,
    volume: channelVolume(id),
    preload: true,
  });
  howls.set(id, howl);
  return howl;
}

function channelVolume(id: SoundId, ducking = false): number {
  const def = SOUNDS[id];
  if (settings.muted) return 0;
  const slider = def.channel === 'music' ? settings.music : settings.sfx;
  const duck = def.channel === 'music' && ducking ? DUCK_TO : 1;
  return def.volume * slider * settings.master * duck;
}

function applyVolumes(ducking = duckUntil > Date.now()): void {
  for (const [id, howl] of howls) howl.volume(channelVolume(id, ducking));
}

function duckMusic(): void {
  duckUntil = Date.now() + DUCK_MS;
  applyVolumes(true);
  if (duckTimer !== null) clearTimeout(duckTimer);
  duckTimer = setTimeout(() => {
    duckTimer = null;
    applyVolumes(false);
  }, DUCK_MS);
}

/**
 * Start the audio context. Call this from the Play button's own handler:
 * iPhone unlocks audio only inside a real tap.
 */
export async function unlockAudio(): Promise<void> {
  if (unlocked) return;
  const context: AudioContext | undefined = Howler.ctx;
  if (context && context.state !== 'running') {
    await context.resume().catch(() => undefined);
  }
  unlocked = true;
  applyVolumes();
}

/** True once the context is running: the e2e test asserts this after the tap. */
export function audioIsUnlocked(): boolean {
  const context: AudioContext | undefined = Howler.ctx;
  return unlocked && (context === undefined || context.state === 'running');
}

export function playSound(id: SoundId): void {
  if (!unlocked) return;
  const def = SOUNDS[id];
  const howl = howlFor(id);
  if (def.channel === 'sfx') duckMusic();
  howl.volume(channelVolume(id));
  const soundId = howl.play();
  if (def.pitchSpread) {
    // A little spread each time, so repeated steps never sound mechanical.
    const rate = 1 + (Math.random() * 2 - 1) * def.pitchSpread;
    howl.rate(rate, soundId);
  }
}

export function stopSound(id: SoundId): void {
  howls.get(id)?.stop();
}

/** Start the background loop, if it is not already running. */
export function startMusic(): void {
  if (!unlocked) return;
  const howl = howlFor('roomTone');
  if (!howl.playing()) howl.play();
}

export function getAudioSettings(): AudioSettings {
  return settings;
}

export function setAudioSettings(next: Partial<AudioSettings>): void {
  settings = {
    master: clamp01(next.master ?? settings.master),
    music: clamp01(next.music ?? settings.music),
    sfx: clamp01(next.sfx ?? settings.sfx),
    muted: next.muted ?? settings.muted,
  };
  persist();
  applyVolumes();
  for (const listener of listeners) listener(settings);
}

export function toggleMute(): boolean {
  setAudioSettings({ muted: !settings.muted });
  return settings.muted;
}

export function onAudioSettingsChange(listener: (settings: AudioSettings) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
