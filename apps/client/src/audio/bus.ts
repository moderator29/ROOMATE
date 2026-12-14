/**
 * The sound bus.
 *
 * One Howl per file, three volume sliders, a mute, and all of them
 * remembered between visits. Nothing plays until the player taps Play:
 * Safari on iPhone only lets an audio context start inside a real gesture,
 * so `unlockAudio()` is wired to the first tap anywhere (see
 * `platform/unlockAudioOnFirstTap.ts`) and every other call waits for it.
 *
 * The beds, the music and everything placed in the world are played by the
 * sound engine (`engine/engine.ts`) on its own bus graph; this file keeps
 * the one-shots that have no place of their own (a footstep under the
 * raccoon, an object's voice) and the settings every bus answers to. Music
 * ducks for a moment that lands (coins, a goal), on the engine's ramps.
 *
 * A sound may have several takes of itself — the footsteps have three per
 * surface — and `playSound` picks one at random, never the same one twice in
 * a row. That, with the pitch spread, is what stops a walk across the flat
 * sounding like a machine.
 */

import { Howl, Howler } from 'howler';
import { AUDIO_MIX } from '@roomate/content';
import { SOUNDS, type SoundDef, type SoundId } from './sounds.ts';
import {
  attachEngine,
  duckForSound,
  engineDecoded,
  enginePlayed,
  engineSounding,
  musicWantedNow,
  setEngineLevels,
  setMusic,
} from './engine/engine.ts';

const STORAGE_KEY = 'roomate.audio';

export interface AudioSettings {
  /** The master bus: every channel is multiplied by this. */
  readonly master: number;
  readonly music: number;
  /** The world bus: effects, foley, everything that happens somewhere. */
  readonly sfx: number;
  /** The beds and the life scattered over them. */
  readonly ambience: number;
  /** Other players' voice notes and live voice. */
  readonly voice: number;
  readonly muted: boolean;
}

const DEFAULTS: AudioSettings = { ...AUDIO_MIX.defaults, muted: false };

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
      ambience: clamp01(candidate.ambience ?? DEFAULTS.ambience),
      voice: clamp01(candidate.voice ?? DEFAULTS.voice),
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
/** Every Howl built so far, keyed by sound and take. */
const howls = new Map<string, Howl>();
/** The take each sound played last, so the next one is a different take. */
const lastTake = new Map<SoundId, number>();
/**
 * A live multiplier per sound, on top of its own volume. The room tones ride
 * this: the flat cross-fades them by moving a few numbers, and mute and the
 * sliders still have the last word because the multiplier is applied inside
 * `channelVolume` rather than on the Howl.
 */
const gains = new Map<SoundId, number>();
const listeners = new Set<(settings: AudioSettings) => void>();
/** Every `playSound` that actually reached a Howl. Read by the test probe. */
let played = 0;

function persist(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Nothing to do: the setting simply will not survive the visit.
  }
}

function keyOf(id: SoundId, take: number): string {
  return `${id}#${take}`;
}

function howlFor(id: SoundId, take = 0): Howl {
  const key = keyOf(id, take);
  const existing = howls.get(key);
  if (existing) return existing;
  const def = SOUNDS[id];
  const src = def.takes[take] ?? def.takes[0];
  const howl = new Howl({
    src: [src],
    loop: def.loop === true,
    volume: channelVolume(id),
    preload: true,
  });
  howls.set(key, howl);
  return howl;
}

/** Which take to play: random, but never the one that just played. */
function pickTake(id: SoundId): number {
  const count = SOUNDS[id].takes.length;
  if (count === 1) return 0;
  const previous = lastTake.get(id);
  let take = Math.floor(Math.random() * count);
  if (take === previous) take = (take + 1) % count;
  lastTake.set(id, take);
  return take;
}

/** The slider a sound's channel answers to. Each slider moves only its own. */
function sliderOf(channel: SoundDef['channel']): number {
  if (channel === 'sfx') return settings.sfx;
  if (channel === 'ambience') return settings.ambience;
  return settings.music;
}

function channelVolume(id: SoundId): number {
  const def = SOUNDS[id];
  if (settings.muted) return 0;
  return def.volume * sliderOf(def.channel) * settings.master * (gains.get(id) ?? 1);
}

function applyVolumes(): void {
  for (const [key, howl] of howls) {
    const id = key.slice(0, key.lastIndexOf('#')) as SoundId;
    howl.volume(channelVolume(id));
  }
  setEngineLevels({
    master: settings.master,
    muted: settings.muted,
    music: settings.music,
    ambience: settings.ambience,
    world: settings.sfx,
    voice: settings.voice,
  });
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
 * context that creates. Only then is anything unlocked. The light switch,
 * because it is the smallest file in the set; it is built, never played.
 * (It used to be the tap sound, which went with the rest of the button
 * noises on 10 December — a button has no sound of its own.)
 */
export async function unlockAudio(): Promise<boolean> {
  if (unlocked) return true;
  // Forces the context into existence, inside the gesture.
  howlFor('switchFlick');
  const context = audioContext();
  if (context === null) {
    // No Web Audio at all: Howler has fallen back to HTML5 audio, which has
    // no context to unlock and no graph for the engine. Effects still play.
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
  // The engine's graph is built on this context, inside the same gesture.
  attachEngine();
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
  const context = audioContext();
  return context === null ? true : context.state === 'running';
}

/**
 * Howler's own audio context, or none.
 *
 * It reads `null` as well as `undefined`, because Howler sets the field to
 * `null` before the first `new Howl(...)` builds one. A version of this that
 * only checked `undefined` threw on `state` on a page where nothing had
 * played yet, which is every page before the first tap.
 */
function audioContext(): AudioContext | null {
  const context: AudioContext | null | undefined = Howler.ctx;
  return context ?? null;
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
  const howl = howlFor(id, pickTake(id));
  duckForSound(id);
  howl.volume(channelVolume(id) * (options?.gain ?? 1));
  const soundId = howl.play();
  played += 1;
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
  for (let take = 0; take < SOUNDS[id].takes.length; take += 1) {
    howls.get(keyOf(id, take))?.volume(channelVolume(id));
  }
}

/** A bed being eased somewhere, so a second request replaces the first. */
const ramps = new Map<SoundId, ReturnType<typeof setInterval>>();

/**
 * Ease a bed's multiplier to a new value, rather than stepping it.
 *
 * For the beds that belong to an action — the kettle, the shower, the
 * television. A tap that started at full volume the frame the raccoon
 * reached the sink sounded like a cut, so these arrive and leave over a
 * third of a second. Stops the sound when it reaches silence, so a loop is
 * not left decoded and running for nothing.
 */
export function fadeSoundGain(id: SoundId, to: number, ms = 320): void {
  const existing = ramps.get(id);
  if (existing !== undefined) clearInterval(existing);
  const from = gains.get(id) ?? 0;
  const target = clamp01(to);
  if (from === target) {
    if (target === 0) stopSound(id);
    return;
  }
  const started = Date.now();
  const timer = setInterval(() => {
    const k = Math.min(1, (Date.now() - started) / ms);
    setSoundGain(id, from + (target - from) * k);
    if (k < 1) return;
    clearInterval(timer);
    ramps.delete(id);
    if (target === 0) stopSound(id);
  }, 40);
  ramps.set(id, timer);
}

/** Start a looping bed, if it is not already running. */
export function loopSound(id: SoundId): void {
  if (!unlocked) return;
  const howl = howlFor(id);
  if (!howl.playing()) howl.play();
}

export function stopSound(id: SoundId): void {
  for (let take = 0; take < SOUNDS[id].takes.length; take += 1) {
    howls.get(keyOf(id, take))?.stop();
  }
}

/**
 * Put a music bed on, fading the one before it out.
 *
 * Called with the bed the screen wants, every time the screen changes, so a
 * caller never has to know what was playing before. Idempotent. The engine
 * plays it on the music bus and does the cross-fade with ramps; a bed whose
 * file has not arrived yet fades in when it lands.
 */
export function playMusic(id: Extract<SoundId, 'musicTitle' | 'musicPlay'>): void {
  if (!unlocked) return;
  setMusic(id);
}

/** Take the music off, over the same fade. */
export function stopMusic(): void {
  setMusic(null);
}

/** Which bed is on, for the hook that decides. */
export function musicPlaying(): SoundId | null {
  return musicWantedNow();
}

/** What an end-to-end test can see of the bus, behind `?debug=1` only. */
export interface AudioProbe {
  readonly unlocked: boolean;
  /** The Web Audio context's own state, or none where there is no context. */
  readonly contextState: string | null;
  /** True once Howler has built the master gain node every sound hangs off. */
  readonly hasMasterGain: boolean;
  /** How many files have been decoded and held so far, by Howler and the engine. */
  readonly voices: number;
  /** Which sounds are making a noise this instant. */
  readonly playing: readonly string[];
  /** Every `playSound` that was not dropped for being locked. */
  readonly played: number;
  readonly music: string | null;
}

export function audioProbe(): AudioProbe {
  const context = audioContext();
  const sounding: string[] = [];
  for (const [key, howl] of howls) {
    if (howl.playing()) sounding.push(key.slice(0, key.lastIndexOf('#')));
  }
  sounding.push(...engineSounding());
  return {
    unlocked: audioIsUnlocked(),
    contextState: context === null ? null : context.state,
    hasMasterGain: Howler.masterGain !== undefined && Howler.masterGain !== null,
    voices: howls.size + engineDecoded(),
    playing: [...new Set(sounding)],
    played: played + enginePlayed(),
    music: musicWantedNow(),
  };
}

export function getAudioSettings(): AudioSettings {
  return settings;
}

export function setAudioSettings(next: Partial<AudioSettings>): void {
  settings = {
    master: clamp01(next.master ?? settings.master),
    music: clamp01(next.music ?? settings.music),
    sfx: clamp01(next.sfx ?? settings.sfx),
    ambience: clamp01(next.ambience ?? settings.ambience),
    voice: clamp01(next.voice ?? settings.voice),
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

/** How loud a flatmate's voice plays: the voice slider, under the master and mute. */
export function voiceLevel(settings: AudioSettings): number {
  return settings.muted ? 0 : clamp01(settings.voice * settings.master);
}
