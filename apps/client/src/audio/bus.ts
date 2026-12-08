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
/**
 * A live multiplier per sound, on top of its own volume. The room tones ride
 * this: the flat cross-fades them by moving four numbers, and mute and the
 * sliders still have the last word because the multiplier is applied inside
 * `channelVolume` rather than on the Howl.
 */
const gains = new Map<SoundId, number>();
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
  const slider = def.channel === 'sfx' ? settings.sfx : settings.music;
  const duck = def.channel === 'music' && ducking ? DUCK_TO : 1;
  return def.volume * slider * settings.master * duck * (gains.get(id) ?? 1);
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
 * Start the audio context, from inside a real gesture. Returns whether it is
 * now running, so the caller can wait for another gesture and try again.
 *
 * The order here is the whole point. Howler builds its AudioContext lazily,
 * inside the first `new Howl(...)`, and every function in this file that
 * builds one waits on `unlocked` first. So on the first tap there is no
 * context yet: a version of this that only resumed `Howler.ctx` resumed
 * nothing at all and set the flag anyway. The context was then created later,
 * by the first sound we tried to play, outside any gesture — which on iPhone
 * is exactly the case that starts it suspended and silent.
 *
 * So: build a Howl here, while the gesture is still live, and resume the
 * context that creates. Only then is anything unlocked.
 */
export async function unlockAudio(): Promise<boolean> {
  if (unlocked) return true;
  // Forces the context into existence, inside the gesture. The room tone
  // because the flat wants it a moment later anyway.
  howlFor('roomTone');
  const context: AudioContext | undefined = Howler.ctx;
  if (context === undefined) {
    // No Web Audio at all: Howler has fallen back to HTML5 audio, which has
    // no context to unlock. Nothing to wait for.
    unlocked = true;
    applyVolumes();
    return true;
  }
  if (context.state !== 'running') {
    await context.resume().catch(() => undefined);
  }
  // Still not running means the gesture did not count. Stay locked, so the
  // next one gets a turn, rather than going quietly silent for the visit.
  if (context.state !== 'running') return false;
  unlocked = true;
  applyVolumes();
  return true;
}

/**
 * True once sound can actually play: the flag AND a running context.
 *
 * It reads the context's own state rather than trusting the flag, because
 * the flag is what went wrong before. If there is no context by now, nothing
 * built a Howl, so nothing is unlocked whatever the flag says.
 */
export function audioIsUnlocked(): boolean {
  if (!unlocked) return false;
  const context: AudioContext | undefined = Howler.ctx;
  return context === undefined ? true : context.state === 'running';
}

/** Per-call shaping, for a sound that has to vary with what caused it. */
export interface PlayOptions {
  /** Multiplies the sound's own volume. A footstep's left and right foot. */
  readonly gain?: number;
  /** Multiplies the playback rate, on top of the sound's own spread. */
  readonly rate?: number;
}

export function playSound(id: SoundId, options?: PlayOptions): void {
  if (!unlocked) return;
  const def = SOUNDS[id];
  const howl = howlFor(id);
  if (def.channel === 'sfx') duckMusic();
  howl.volume(channelVolume(id) * (options?.gain ?? 1));
  const soundId = howl.play();
  const spread = def.pitchSpread
    ? 1 + (Math.random() * 2 - 1) * def.pitchSpread
    : // A little spread each time, so repeated steps never sound mechanical.
      1;
  const rate = spread * (options?.rate ?? 1);
  if (rate !== 1) howl.rate(rate, soundId);
}

/**
 * Set a sound's live multiplier, 0 to 1. Used to cross-fade the room tones;
 * a sound left at 0 keeps playing silently, so arriving at a room is a fade
 * rather than a start.
 */
export function setSoundGain(id: SoundId, gain: number): void {
  const next = clamp01(gain);
  if (gains.get(id) === next) return;
  gains.set(id, next);
  howls.get(id)?.volume(channelVolume(id));
}

/** Start a looping bed, if it is not already running. */
export function loopSound(id: SoundId): void {
  if (!unlocked) return;
  const howl = howlFor(id);
  if (!howl.playing()) howl.play();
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
