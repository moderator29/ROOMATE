/**
 * The sound engine: zones, beds, emitters, voices and the mix, on one clock.
 *
 * `docs/design/SOUND.md` is the plan; `rules.ts` is every decision; this
 * file is the part with a speaker attached. It owns the bus graph on
 * Howler's audio context and plays through Web Audio directly, so every
 * gain is an AudioParam ramp rather than a timer, a looping voice can be
 * given up and resumed in phase, and a panner puts each emitter where it
 * stands.
 *
 * One 5 Hz loop does the work: which zone the ear is in, how much of the
 * zone outside comes through, which beds play at what level, which emitters
 * hold one of the tier's few voices, the pulses due in the next moment, and
 * once a second the scattered life. The listener is written once a frame by
 * `SoundListener`, with no allocation. Nothing here runs per emitter per
 * frame, and nothing here is React state.
 */

import { Howler } from 'howler';
import {
  ACCENT_SOUNDS,
  AUDIO_DUCKING,
  AUDIO_MIX,
  CLUB_SOUNDS,
  DECODED_AUDIO_MB,
  EMITTER_CLASSES,
  OCCLUSION,
  SOUND_ENGINE,
  SOUND_ZONES,
  VOICE_CAPS,
  type AudioLevelName,
  type ClubSound,
  type EmitterClass,
  type SoundPortalKind,
  type SoundTier,
  type SoundZoneId,
} from '@roomate/content';
import { SOUNDS, type SoundId } from '../sounds.ts';
import { setRoomWet } from '../reverb.ts';
import { storyScene } from '../storyScene.ts';
import { BufferBank } from './buffers.ts';
import {
  busReadout,
  buildGraph,
  duckHold,
  duckPulse,
  setBusLevels,
  type BusGraph,
  type BusLevels,
} from './graph.ts';
import {
  allocateVoices,
  bedTargets,
  emitterScore,
  inScoringRange,
  loopOffset,
  nearestInBox,
  openingWait,
  peopleShare,
  setAtBar,
  throughWalls,
  resolveZone,
  scattersNow,
  shapeScatterIn,
  stealFor,
  tierOf,
  zoneLevels,
  type FloorBox,
  type MixContext,
  type PortalShape,
  type Vec3,
  type VoiceCandidate,
  type WeatherAudio,
  type ZoneLevel,
} from './rules.ts';

/** What the shell hands the engine on each tick: where, when, under what sky. */
export interface SceneSample {
  readonly place: string;
  readonly hour: number;
  readonly weather: WeatherAudio;
  /** The hold of the crossing in progress, if any: a door is short, stairs long. */
  readonly crossingSeconds: number | null;
}

/* ------------------------------------------------------------- the state */

interface Chain {
  readonly gain: GainNode;
  readonly filter: BiquadFilterNode;
  readonly panner: PannerNode;
}

interface SpatialVoice {
  readonly id: number;
  readonly sound: SoundId;
  readonly source: AudioBufferSourceNode;
  readonly chain: Chain;
  readonly url: string;
  score: number;
  ended: boolean;
}

interface BedVoice {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
  readonly url: string;
  target: number;
  /** When the bed went quiet, in context seconds; it is stopped a while after. */
  idleSince: number | null;
}

interface Group {
  readonly zone: SoundZoneId;
  readonly input: GainNode;
  readonly filter: BiquadFilterNode;
  level: ZoneLevel;
  leaving: boolean;
  leftAt: number;
  readonly beds: Map<SoundId, BedVoice>;
  /** When each scatter is next due, in context seconds. */
  readonly due: Map<string, number>;
  /** The zone's own fixed emitters, registered while the group lives. */
  readonly emitters: EmitterHandle[];
}

interface Emitter {
  readonly id: number;
  readonly sound: SoundId;
  readonly position: (() => Vec3 | null) | null;
  readonly box: FloorBox | null;
  readonly height: number;
  readonly cls: EmitterClass;
  readonly loop: boolean;
  readonly bus: 'world' | 'music';
  readonly zone: SoundZoneId | null;
  readonly pulse: { readonly first: number; readonly every: readonly [number, number] } | null;
  /** Heard from inside a zone, or through its door from the district outside. */
  readonly through: Through | null;
  /** A stem of a set: its level follows the bar it is in. */
  readonly bars: Bars | null;
  gain: number;
  rate: number;
  active: boolean;
  startedAt: number;
  nextAt: number | null;
  voice: SpatialVoice | null;
  score: number;
  at: Vec3 | null;
}

/** A sound inside a zone that the street outside hears through its door. */
export interface Through {
  readonly zone: SoundZoneId;
  readonly insulation: number;
  readonly door: FloorBox;
  readonly doorAt: Vec3;
}

interface Bars {
  readonly seconds: number;
  readonly gainAt: (bar: number) => number;
}

export interface EmitterHandle {
  setActive(active: boolean): void;
  /** A state of the object (fan speed 2 of 3), never a mix level. */
  setGain(gain: number): void;
  setRate(rate: number): void;
  dispose(): void;
}

export interface EmitterOptions {
  readonly sound: SoundId;
  /** Read by the engine at 5 Hz; no per-frame work for the caller. */
  readonly at?: () => Vec3 | null;
  /** An area emitter: heard from the nearest point of this box. */
  readonly box?: FloorBox;
  /** Height of a box emitter, metres. */
  readonly height?: number;
  readonly cls?: EmitterClass;
  /** For occlusion; null or absent means wherever the ear is. */
  readonly zone?: SoundZoneId | null;
  readonly loop?: boolean;
  /** `music` for music from a thing in the world (the home's radio). */
  readonly bus?: 'world' | 'music';
  readonly gain?: number;
  readonly active?: boolean;
  readonly pulse?: { readonly first: number; readonly every: readonly [number, number] };
  readonly through?: Through;
}

export interface PortalOptions {
  readonly to: SoundZoneId;
  readonly kind: SoundPortalKind;
  readonly x: readonly [number, number];
  readonly z: readonly [number, number];
  readonly open?: boolean;
}

export interface PortalHandle {
  setOpen(open: boolean): void;
  dispose(): void;
}

let graph: BusGraph | null = null;
let bank: BufferBank | null = null;
let tier: SoundTier = 'desktop';
let levels: BusLevels = {
  master: AUDIO_MIX.defaults.master,
  muted: false,
  music: AUDIO_MIX.defaults.music,
  ambience: AUDIO_MIX.defaults.ambience,
  world: AUDIO_MIX.defaults.sfx,
  voice: AUDIO_MIX.defaults.voice,
};
let sampler: (() => SceneSample) | null = null;
/** Sounds fetched as soon as the engine is up, so their first use is not silent. */
let preload: readonly SoundId[] = [];
let timer: number | null = null;

const listener = { x: 0, y: SOUND_ENGINE.listenerHeight, z: 0, fx: 0, fz: -1 };
let current: SoundZoneId | null = null;
let subZone: SoundZoneId | null = null;
let crossing: number = SOUND_ENGINE.minCrossing;
let changedAt = 0;
let lastLevels: readonly ZoneLevel[] = [];
let lastScatterAt = -Infinity;
let lastContext: MixContext | null = null;
let weatherOverride: WeatherAudio | null = null;
/** People near the ear as a share of a busy street, when a scene counts them. */
let people: number | null = null;

const groups = new Map<SoundZoneId, Group>();
const emitters = new Map<number, Emitter>();
const portals = new Map<number, PortalShape>();
const inputs = new Map<string, number>();
const oneShots = new Map<number, SpatialVoice>();
let ambienceShots = 0;
let centreShots = 0;
let nextId = 1;

let musicWanted: SoundId | null = null;
const music = new Map<SoundId, { source: AudioBufferSourceNode; gain: GainNode; url: string }>();

const counts = { played: 0, dropped: 0, stolen: 0 };
const cost = { total: 0, count: 0, max: 0 };
/** Where a tick's time goes, summed over every tick, in milliseconds. */
const sections = { zones: 0, groups: 0, beds: 0, emitters: 0, scatters: 0, music: 0 };

const chainPool: Chain[] = [];

/* ------------------------------------------------------------ the wiring */

function running(): AudioContext | null {
  return graph !== null && graph.context.state === 'running' ? graph.context : null;
}

function urlOf(sound: SoundId, take = 0): string {
  const def = SOUNDS[sound];
  return def.takes[take] ?? def.takes[0];
}

function randomTake(sound: SoundId): number {
  return Math.floor(Math.random() * SOUNDS[sound].takes.length);
}

/** Write an AudioParam only when it actually moves, so ramps never pile up. */
const lastTargets = new WeakMap<AudioParam, number>();
function follow(param: AudioParam, target: number, at: number, timeConstant: number): void {
  const last = lastTargets.get(param);
  if (last !== undefined && Math.abs(last - target) < 1e-3) return;
  lastTargets.set(param, target);
  param.setTargetAtTime(target, at, Math.max(0.005, timeConstant));
}

function takeChain(context: AudioContext, bus: GainNode): Chain {
  const chain = chainPool.pop() ?? {
    gain: context.createGain(),
    filter: context.createBiquadFilter(),
    panner: context.createPanner(),
  };
  chain.gain.gain.cancelScheduledValues(0);
  chain.filter.frequency.cancelScheduledValues(0);
  lastTargets.delete(chain.gain.gain);
  lastTargets.delete(chain.filter.frequency);
  chain.filter.type = 'lowpass';
  chain.panner.panningModel = 'equalpower';
  chain.panner.distanceModel = 'inverse';
  chain.gain.connect(chain.filter);
  chain.filter.connect(chain.panner);
  chain.panner.connect(bus);
  return chain;
}

function releaseChain(chain: Chain): void {
  chain.gain.disconnect();
  chain.filter.disconnect();
  chain.panner.disconnect();
  chainPool.push(chain);
}

function placePanner(panner: PannerNode, at: Vec3, context: AudioContext, glide: boolean): void {
  if (panner.positionX === undefined) {
    panner.setPosition(at.x, at.y, at.z);
    return;
  }
  if (glide) {
    follow(panner.positionX, at.x, context.currentTime, 0.05);
    follow(panner.positionY, at.y, context.currentTime, 0.05);
    follow(panner.positionZ, at.z, context.currentTime, 0.05);
    return;
  }
  panner.positionX.value = at.x;
  panner.positionY.value = at.y;
  panner.positionZ.value = at.z;
}

interface SpatialStart {
  readonly sound: SoundId;
  readonly take: number;
  readonly at: Vec3;
  readonly cls: EmitterClass;
  readonly gain: number;
  readonly rate: number;
  readonly lowpassHz: number;
  readonly loop: boolean;
  readonly bus?: 'world' | 'music';
  readonly when: number;
  readonly offset: number;
  readonly fadeIn: number;
  readonly score: number;
}

function startSpatial(context: AudioContext, start: SpatialStart): SpatialVoice | null {
  if (graph === null || bank === null) return null;
  const url = urlOf(start.sound, start.take);
  const buffer = bank.get(url, context.currentTime);
  if (buffer === null) return null;
  const chain = takeChain(context, graph.inputs[start.bus ?? 'world']);
  const { ref, max, rolloff } = EMITTER_CLASSES[start.cls];
  chain.panner.refDistance = ref;
  chain.panner.maxDistance = max;
  chain.panner.rolloffFactor = rolloff;
  placePanner(chain.panner, start.at, context, false);
  chain.filter.frequency.value = start.lowpassHz;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = start.loop;
  source.playbackRate.value = start.rate;
  source.connect(chain.gain);
  if (start.fadeIn > 0) {
    chain.gain.gain.setValueAtTime(0, start.when);
    chain.gain.gain.linearRampToValueAtTime(start.gain, start.when + start.fadeIn);
  } else {
    chain.gain.gain.value = start.gain;
  }
  lastTargets.set(chain.gain.gain, start.gain);
  const voice: SpatialVoice = {
    id: nextId++,
    sound: start.sound,
    source,
    chain,
    url,
    score: start.score,
    ended: false,
  };
  bank.hold(url, 1);
  source.onended = () => {
    voice.ended = true;
    source.disconnect();
    releaseChain(chain);
    bank?.hold(url, -1);
    oneShots.delete(voice.id);
  };
  source.start(start.when, start.offset);
  return voice;
}

/** Fade a voice out and stop it: never a cut. */
function fadeStop(source: AudioBufferSourceNode, gain: GainNode, seconds: number): void {
  const context = graph?.context;
  if (context === undefined) return;
  const now = context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setTargetAtTime(0, now, seconds / 3);
  lastTargets.set(gain.gain, 0);
  try {
    source.stop(now + seconds * 1.5);
  } catch {
    // Already stopped: nothing to do.
  }
}

/* --------------------------------------------------------------- zones */

function ensureGroup(context: AudioContext, zone: SoundZoneId): Group {
  const existing = groups.get(zone);
  if (existing !== undefined) {
    existing.leaving = false;
    return existing;
  }
  const input = context.createGain();
  input.gain.value = 0;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = OCCLUSION.openHz;
  input.connect(filter);
  // Engine exists whenever a context is running.
  filter.connect((graph as BusGraph).inputs.ambience);
  const group: Group = {
    zone,
    input,
    filter,
    level: { zone, gain: 0, lowpassHz: OCCLUSION.openHz },
    leaving: false,
    leftAt: 0,
    beds: new Map(),
    due: new Map(),
    emitters: (SOUND_ZONES[zone].emitters ?? []).map((emitter) =>
      registerEmitter({
        sound: emitter.sound,
        at: () => emitter.at,
        cls: emitter.cls,
        zone,
        loop: emitter.loop === true,
        bus: emitter.bus ?? 'world',
        gain: emitter.gain ?? 1,
        ...(emitter.pulse === undefined ? {} : { pulse: emitter.pulse }),
      }),
    ),
  };
  groups.set(zone, group);
  return group;
}

function disposeGroup(group: Group): void {
  for (const bed of group.beds.values()) {
    try {
      bed.source.stop();
    } catch {
      // Already stopped.
    }
    bed.source.disconnect();
    bed.gain.disconnect();
    bank?.hold(bed.url, -1);
  }
  group.beds.clear();
  for (const emitter of group.emitters) emitter.dispose();
  group.input.disconnect();
  group.filter.disconnect();
  groups.delete(group.zone);
}

function levelOf(zone: SoundZoneId | null): ZoneLevel | null {
  if (zone === null) return { zone: current ?? 'market-row', gain: 1, lowpassHz: OCCLUSION.openHz };
  return lastLevels.find((level) => level.zone === zone) ?? null;
}

/* ---------------------------------------------------------------- tick */

function tick(): void {
  const started = performance.now();
  const sample = sampler?.();
  if (sample === undefined) return;
  const zone = resolveZone(sample.place, storyScene(), subZone);
  const context = running();
  const now = context?.currentTime ?? 0;
  if (zone !== current) {
    current = zone;
    crossing = Math.max(SOUND_ENGINE.minCrossing, sample.crossingSeconds ?? 0);
    changedAt = now;
  }
  const mix: MixContext = {
    hour: sample.hour,
    weather: weatherOverride ?? sample.weather,
    inputs,
    people,
  };
  lastContext = mix;
  lastLevels = zoneLevels(zone, listener, [...portals.values()]);
  if (context === null) return;
  let mark = performance.now();
  const lap = (key: keyof typeof sections): void => {
    const at = performance.now();
    sections[key] += at - mark;
    mark = at;
  };
  lap('zones');
  updateGroups(context, now);
  lap('groups');
  updateBeds(context, now, mix);
  lap('beds');
  updateEmitters(context, now);
  lap('emitters');
  if (now - lastScatterAt >= SOUND_ENGINE.scatterEverySeconds) {
    lastScatterAt = now;
    updateScatters(context, now, mix);
  }
  lap('scatters');
  syncMusic(context);
  lap('music');
  const reverbInput = SOUND_ZONES[zone].reverbInput;
  setRoomWet(reverbInput === undefined ? 0 : (inputs.get(reverbInput) ?? 0));

  const spent = performance.now() - started;
  cost.total += spent;
  cost.count += 1;
  cost.max = Math.max(cost.max, spent);
}

function updateGroups(context: AudioContext, now: number): void {
  const inCrossing = now - changedAt < crossing;
  const timeConstant = inCrossing ? crossing / 3 : 0.15;
  const wanted = new Set<SoundZoneId>();
  for (const level of lastLevels) {
    wanted.add(level.zone);
    const group = ensureGroup(context, level.zone);
    group.level = level;
    follow(group.input.gain, level.gain, now, timeConstant);
    follow(group.filter.frequency, level.lowpassHz, now, timeConstant);
  }
  for (const group of [...groups.values()]) {
    if (wanted.has(group.zone)) continue;
    if (!group.leaving) {
      group.leaving = true;
      group.leftAt = now;
      group.level = { zone: group.zone, gain: 0, lowpassHz: group.level.lowpassHz };
      follow(group.input.gain, 0, now, crossing / 3);
    } else if (now - group.leftAt > crossing * 2 + 0.5) {
      disposeGroup(group);
    }
  }
}

function updateBeds(context: AudioContext, now: number, mix: MixContext): void {
  if (bank === null) return;
  interface Want {
    readonly group: Group;
    readonly sound: SoundId;
    readonly target: number;
    readonly heard: number;
  }
  const wants: Want[] = [];
  for (const group of groups.values()) {
    const level = group.leaving ? group.input.gain.value : group.level.gain;
    for (const [sound, target] of bedTargets(SOUND_ZONES[group.zone], mix)) {
      wants.push({ group, sound, target, heard: target * level * SOUNDS[sound].volume });
    }
  }
  const chosen = new Set(
    wants
      .filter((want) => want.target > SOUND_ENGINE.silent && want.heard > SOUND_ENGINE.silent)
      .sort((a, b) => b.heard - a.heard)
      .slice(0, VOICE_CAPS.beds),
  );
  for (const want of wants) {
    const { group, sound } = want;
    const existing = group.beds.get(sound);
    const level = chosen.has(want) ? want.target * SOUNDS[sound].volume : 0;
    if (existing === undefined) {
      if (level <= SOUND_ENGINE.silent) continue;
      const url = urlOf(sound);
      const buffer = bank.get(url, now);
      // Not here yet: it fades in when it lands, on a later tick.
      if (buffer === null) continue;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.connect(group.input);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain);
      source.start(now);
      bank.hold(url, 1);
      lastTargets.delete(gain.gain);
      follow(gain.gain, level, now, SOUND_ENGINE.bedFadeIn / 3);
      group.beds.set(sound, { source, gain, url, target: level, idleSince: null });
      continue;
    }
    existing.target = level;
    follow(existing.gain.gain, level, now, SOUND_ENGINE.bedFollow / 3);
    if (level > SOUND_ENGINE.silent) {
      existing.idleSince = null;
    } else if (existing.idleSince === null) {
      existing.idleSince = now;
    } else if (now - existing.idleSince > SOUND_ENGINE.bedFollow * 4) {
      // Gone quiet and stayed quiet: let the voice and its buffer go.
      existing.source.stop();
      existing.source.disconnect();
      existing.gain.disconnect();
      bank.hold(existing.url, -1);
      group.beds.delete(sound);
    }
  }
}

function emitterPosition(emitter: Emitter): Vec3 | null {
  if (emitter.box !== null) return nearestInBox(listener, emitter.box, emitter.height);
  return emitter.position?.() ?? null;
}

function distanceFromEar(at: Vec3): number {
  return Math.hypot(at.x - listener.x, at.y - listener.y, at.z - listener.z);
}

function playingWorld(): number {
  let count = oneShots.size;
  for (const emitter of emitters.values()) if (emitter.voice !== null) count += 1;
  return count;
}

function bedVoices(): number {
  let count = 0;
  for (const group of groups.values()) count += group.beds.size;
  return count;
}

function worldCap(): number {
  const total = VOICE_CAPS.total[tier];
  const others = bedVoices() + music.size + ambienceShots + centreShots;
  return Math.max(0, Math.min(VOICE_CAPS.world, total - others));
}

/** How an emitter is heard now, and from where, or null when it is not. */
function hearing(emitter: Emitter): { readonly heard: ZoneLevel; readonly at: Vec3 | null } | null {
  const through = emitter.through;
  if (through === null) {
    const heard = levelOf(emitter.zone);
    return heard === null ? null : { heard, at: emitterPosition(emitter) };
  }
  if (current === through.zone) {
    return {
      heard: { zone: through.zone, gain: 1, lowpassHz: OCCLUSION.openHz },
      at: emitterPosition(emitter),
    };
  }
  if (current === null || SOUND_ZONES[through.zone].outside !== current) return null;
  const walls = throughWalls(through.insulation, through.zone, listener, [
    { ...through.door, to: through.zone, kind: 'openDoor', open: true },
  ]);
  return { heard: { zone: through.zone, ...walls }, at: through.doorAt };
}

/** A stem's level in the bar playing now, and the next bar's set on the beat. */
function barGain(emitter: Emitter, now: number): number {
  const bars = emitter.bars;
  if (bars === null) return 1;
  return bars.gainAt(Math.floor(Math.max(0, now - emitter.startedAt) / bars.seconds));
}

function scheduleNextBar(emitter: Emitter, voice: SpatialVoice, base: number, now: number): void {
  const bars = emitter.bars;
  if (bars === null) return;
  const next = Math.floor(Math.max(0, now - emitter.startedAt) / bars.seconds) + 1;
  const at = emitter.startedAt + next * bars.seconds;
  if (at - now > SOUND_ENGINE.pulseLookahead) return;
  const target = base * bars.gainAt(next);
  voice.chain.gain.gain.setTargetAtTime(target, at, 0.02);
  lastTargets.set(voice.chain.gain.gain, target);
}

function updateEmitters(context: AudioContext, now: number): void {
  const candidates: VoiceCandidate[] = [];
  const heardNow = new Map<number, ZoneLevel>();
  for (const emitter of emitters.values()) {
    emitter.score = 0;
    const found = emitter.active ? hearing(emitter) : null;
    emitter.at = found?.at ?? null;
    const heard = found?.heard ?? null;
    if (emitter.at === null || heard === null || heard.gain <= 0) continue;
    heardNow.set(emitter.id, heard);
    const distance = distanceFromEar(emitter.at);
    if (!inScoringRange(emitter.cls, distance)) continue;
    const loudness = SOUNDS[emitter.sound].volume * emitter.gain * heard.gain;
    emitter.score = emitterScore(emitter.cls, distance, loudness);
    if (emitter.loop)
      candidates.push({ id: emitter.id, score: emitter.score, voiced: emitter.voice !== null });
    else if (emitter.pulse !== null) schedulePulses(context, now, emitter, heard);
  }

  const voiced = allocateVoices(candidates, worldCap() - oneShots.size);
  for (const emitter of emitters.values()) {
    if (!emitter.loop) continue;
    const voice = emitter.voice;
    if (voice !== null && (voice.ended || !voiced.has(emitter.id))) {
      if (!voice.ended) fadeStop(voice.source, voice.chain.gain, SOUND_ENGINE.voiceFadeIn);
      emitter.voice = null;
      continue;
    }
    const heard = heardNow.get(emitter.id);
    if (!voiced.has(emitter.id) || emitter.at === null || heard === undefined) continue;
    const base = SOUNDS[emitter.sound].volume * emitter.gain * heard.gain;
    const gain = base * barGain(emitter, now);
    if (voice === null) {
      const duration = bank?.get(urlOf(emitter.sound), now)?.duration ?? 0;
      emitter.voice = startSpatial(context, {
        sound: emitter.sound,
        take: 0,
        at: emitter.at,
        cls: emitter.cls,
        gain,
        rate: emitter.rate,
        lowpassHz: heard.lowpassHz,
        loop: true,
        bus: emitter.bus,
        when: now,
        offset: loopOffset(emitter.startedAt, now, duration),
        fadeIn: SOUND_ENGINE.voiceFadeIn,
        score: emitter.score,
      });
      continue;
    }
    voice.score = emitter.score;
    placePanner(voice.chain.panner, emitter.at, context, true);
    follow(voice.chain.gain.gain, gain, now, 0.08);
    scheduleNextBar(emitter, voice, base, now);
    follow(voice.chain.filter.frequency, heard.lowpassHz, now, 0.08);
    follow(voice.source.playbackRate, emitter.rate, now, 0.08);
  }
  updateRigs(context, now, heardNow);
}

function schedulePulses(
  context: AudioContext,
  now: number,
  emitter: Emitter,
  heard: ZoneLevel,
): void {
  const pulse = emitter.pulse;
  if (pulse === null || emitter.at === null) return;
  let next: number = emitter.nextAt ?? now + pulse.first;
  const [low, high] = pulse.every;
  while (next <= now + SOUND_ENGINE.pulseLookahead) {
    const when: number = next;
    next = when + low + (high - low) * Math.random();
    emitter.nextAt = next;
    // A pulse due while the tab slept is skipped, not played late in a heap.
    if (when < now - 0.05) continue;
    spatialShot(context, {
      sound: emitter.sound,
      take: randomTake(emitter.sound),
      at: emitter.at,
      cls: emitter.cls,
      gain: SOUNDS[emitter.sound].volume * emitter.gain * heard.gain,
      rate: emitter.rate,
      lowpassHz: heard.lowpassHz,
      loop: false,
      when,
      offset: 0,
      fadeIn: 0,
      score: emitter.score,
    });
  }
  emitter.nextAt = next;
}

/** A one-shot in the world: it takes a free voice, steals a weaker one, or is dropped. */
function spatialShot(context: AudioContext, start: SpatialStart): boolean {
  const playing: { id: number; score: number }[] = [...oneShots.values()].map((voice) => ({
    id: voice.id,
    score: voice.score,
  }));
  for (const emitter of emitters.values()) {
    if (emitter.voice !== null) playing.push({ id: emitter.voice.id, score: emitter.voice.score });
  }
  const decision = stealFor(start.score, playing, worldCap());
  if (decision.kind === 'drop') {
    counts.dropped += 1;
    return false;
  }
  if (decision.kind === 'steal') {
    const shot = oneShots.get(decision.victim);
    if (shot !== undefined) {
      fadeStop(shot.source, shot.chain.gain, SOUND_ENGINE.stealFade);
      oneShots.delete(shot.id);
    }
    for (const emitter of emitters.values()) {
      if (emitter.voice?.id !== decision.victim) continue;
      fadeStop(emitter.voice.source, emitter.voice.chain.gain, SOUND_ENGINE.stealFade);
      emitter.voice = null;
    }
    counts.stolen += 1;
  }
  const voice = startSpatial(context, start);
  if (voice === null) return false;
  oneShots.set(voice.id, voice);
  counts.played += 1;
  return true;
}

function updateScatters(context: AudioContext, now: number, mix: MixContext): void {
  for (const group of groups.values()) {
    // The life next door is only heard through a portal opened wide.
    if (group.leaving || group.level.gain < (group.zone === current ? 0 : 0.5)) {
      group.due.clear();
      continue;
    }
    for (const scatter of scattersNow(SOUND_ZONES[group.zone], mix)) {
      const key = `${scatter.sound}:${String(scatter.gap[0])}`;
      const due = group.due.get(key);
      if (due === undefined) {
        group.due.set(key, now + openingWait(scatter.gap, Math.random));
        // Fetched now, so the first one is not lost to a file still on its way.
        prefetch([scatter.sound]);
        continue;
      }
      if (now < due) continue;
      const shape = shapeScatterIn(scatter, mix.weather, Math.random, mix.people ?? null);
      const result = playScatter(context, group, scatter.sound, shape);
      // A file not here yet is tried again in a second, not a whole gap later.
      group.due.set(key, now + (result === 'not-loaded' ? 1 : shape.wait));
    }
  }
}

function playScatter(
  context: AudioContext,
  group: Group,
  sound: AudioLevelName,
  shape: { readonly gain: number; readonly rate: number; readonly pan: number },
): 'played' | 'dropped' | 'not-loaded' {
  if (bank === null) return 'not-loaded';
  if (
    bedVoices() + music.size + playingWorld() + ambienceShots + centreShots >=
    VOICE_CAPS.total[tier]
  ) {
    counts.dropped += 1;
    return 'dropped';
  }
  const url = urlOf(sound, randomTake(sound));
  const buffer = bank.get(url, context.currentTime);
  if (buffer === null) return 'not-loaded';
  const gain = context.createGain();
  gain.gain.value = SOUNDS[sound].volume * shape.gain;
  const pan = context.createStereoPanner();
  pan.pan.value = shape.pan;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = shape.rate;
  source.connect(gain);
  gain.connect(pan);
  pan.connect(group.input);
  ambienceShots += 1;
  bank.hold(url, 1);
  source.onended = () => {
    ambienceShots -= 1;
    source.disconnect();
    gain.disconnect();
    pan.disconnect();
    bank?.hold(url, -1);
  };
  source.start();
  counts.played += 1;
  return 'played';
}

/* ---------------------------------------------------------------- music */

function syncMusic(context: AudioContext): void {
  if (graph === null || bank === null) return;
  const fade = AUDIO_MIX.musicFadeSeconds;
  const now = context.currentTime;
  for (const [id, voice] of [...music.entries()]) {
    if (id === musicWanted) continue;
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setValueAtTime(voice.gain.gain.value, now);
    voice.gain.gain.linearRampToValueAtTime(0, now + fade);
    voice.source.stop(now + fade + 0.05);
    const url = voice.url;
    voice.source.onended = () => {
      voice.source.disconnect();
      voice.gain.disconnect();
      bank?.hold(url, -1);
    };
    music.delete(id);
  }
  if (musicWanted === null || music.has(musicWanted)) return;
  const url = urlOf(musicWanted);
  const buffer = bank.get(url, now);
  if (buffer === null) return;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(SOUNDS[musicWanted].volume, now + fade);
  gain.connect(graph.inputs.music);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(gain);
  source.start(now);
  bank.hold(url, 1);
  music.set(musicWanted, { source, gain, url });
}

/* ------------------------------------------------------------ the API */

/**
 * Bring the engine up on Howler's context, inside the unlocking gesture.
 * Idempotent. Howler's own auto-suspend is turned off: it only knows about
 * Howler's sounds, and would put the city to sleep after thirty seconds
 * without a footstep.
 */
export function attachEngine(): void {
  if (graph !== null) return;
  const context: AudioContext | null | undefined = Howler.ctx;
  const destination: GainNode | null | undefined = Howler.masterGain;
  if (
    context === null ||
    context === undefined ||
    destination === null ||
    destination === undefined
  ) {
    return;
  }
  Howler.autoSuspend = false;
  tier = tierOf(
    window.innerWidth,
    window.innerHeight,
    window.matchMedia('(pointer: coarse)').matches,
  );
  graph = buildGraph(context, destination);
  bank = new BufferBank(context, DECODED_AUDIO_MB[tier]);
  setBusLevels(graph, levels);
  writeListener();
  prefetch(preload);
  document.addEventListener('visibilitychange', onVisibility);
  tick();
}

/** A hidden tab stops the sound, as it stops the renderer. */
function onVisibility(): void {
  const context = graph?.context;
  if (context === undefined) return;
  if (document.visibilityState === 'hidden') void context.suspend().catch(() => undefined);
  else void context.resume().catch(() => undefined);
}

/** Start the engine's loop. The shell calls this once; it returns the stop. */
export function startSoundscape(
  sample: () => SceneSample,
  ahead: readonly SoundId[] = [],
): () => void {
  sampler = sample;
  preload = ahead;
  prefetch(preload);
  if (timer === null) timer = window.setInterval(tick, 1_000 / SOUND_ENGINE.scoreHz);
  tick();
  return () => {
    if (timer !== null) window.clearInterval(timer);
    timer = null;
    sampler = null;
    for (const group of [...groups.values()]) disposeGroup(group);
    current = null;
  };
}

export function setEngineLevels(next: BusLevels): void {
  levels = next;
  if (graph !== null) setBusLevels(graph, levels);
}

/**
 * Where the ear is and which way it faces: the raccoon's head, the camera's
 * heading (D-S3). Called once a frame; writes the AudioParams in place.
 */
export function setListener(x: number, z: number, forwardX: number, forwardZ: number): void {
  listener.x = x;
  listener.z = z;
  const length = Math.hypot(forwardX, forwardZ);
  // A camera looking straight down has no heading: keep the last one.
  if (length > 1e-3) {
    listener.fx = forwardX / length;
    listener.fz = forwardZ / length;
  }
  writeListener();
}

function writeListener(): void {
  const context = graph?.context;
  if (context === undefined) return;
  const ear = context.listener;
  if (ear.positionX === undefined) {
    ear.setPosition(listener.x, listener.y, listener.z);
    ear.setOrientation(listener.fx, 0, listener.fz, 0, 1, 0);
    return;
  }
  ear.positionX.value = listener.x;
  ear.positionY.value = listener.y;
  ear.positionZ.value = listener.z;
  ear.forwardX.value = listener.fx;
  ear.forwardY.value = 0;
  ear.forwardZ.value = listener.fz;
  ear.upX.value = 0;
  ear.upY.value = 1;
  ear.upZ.value = 0;
}

/** Where the ear is now, for a scene that picks which of its things to voice. */
export function listenerAt(): { readonly x: number; readonly z: number } {
  return listener;
}

/** A scene names a zone more precisely than its place does, or hands it back. */
export function setSubZone(zone: SoundZoneId | null): void {
  subZone = zone;
}

/** A live number a zone's beds follow: the flat's room blend, the bathroom's tile. */
export function setSoundInput(key: string, value: number | null): void {
  if (value === null) inputs.delete(key);
  else inputs.set(key, value);
}

/**
 * How many people are near the ear, counted by the scene that draws them
 * (`CrowdEar`); null hands back to the hour's crowd curve. A neat street
 * with a few people sounds calm.
 */
export function setNearbyPeople(count: number | null): void {
  people = count === null ? null : peopleShare(count);
}

/** Lane 2's weather, once `WeatherNow` exists. Null hands back to today's sky. */
export function setWeatherAudio(weather: WeatherAudio | null): void {
  weatherOverride = weather;
}

export function registerEmitter(options: EmitterOptions): EmitterHandle {
  return createEmitter(options, null, graph?.context.currentTime ?? 0).handle;
}

function createEmitter(
  options: EmitterOptions,
  bars: Bars | null,
  startedAt: number,
): { readonly id: number; readonly handle: EmitterHandle } {
  const id = nextId++;
  const emitter: Emitter = {
    id,
    sound: options.sound,
    position: options.at ?? null,
    box: options.box ?? null,
    height: options.height ?? 1,
    cls: options.cls ?? (options.box === undefined ? 'medium' : 'area'),
    loop: options.loop === true,
    bus: options.bus ?? 'world',
    zone: options.zone ?? null,
    pulse: options.pulse ?? null,
    through: options.through ?? null,
    bars,
    gain: options.gain ?? 1,
    rate: 1,
    active: options.active ?? true,
    startedAt,
    nextAt: null,
    voice: null,
    score: 0,
    at: null,
  };
  emitters.set(id, emitter);
  const silence = (): void => {
    if (emitter.voice !== null && !emitter.voice.ended) {
      fadeStop(emitter.voice.source, emitter.voice.chain.gain, SOUND_ENGINE.loopStopFade);
    }
    emitter.voice = null;
  };
  const handle: EmitterHandle = {
    setActive(active) {
      emitter.active = active;
      if (!active) {
        silence();
        emitter.nextAt = null;
      }
    },
    setGain(gain) {
      emitter.gain = Math.max(0, gain);
    },
    setRate(rate) {
      emitter.rate = Math.max(0.1, rate);
    },
    dispose() {
      silence();
      emitters.delete(id);
    },
  };
  return { id, handle };
}

/* ------------------------------------------------------------ club rigs */

interface Rig {
  readonly club: ClubSound;
  readonly barSeconds: number;
  readonly startedAt: number;
  readonly speakers: () => Vec3 | null;
  readonly through: Through;
  readonly stems: readonly { readonly id: number; readonly handle: EmitterHandle }[];
  cheered: number;
}

const rigs = new Map<number, Rig>();

export interface ClubRigPlace {
  /** The DJ booth's speakers, in the scene's metres. */
  readonly speakers: () => Vec3 | null;
  /** The club's street door, as a box on the plan, and its height. */
  readonly door: FloorBox;
  readonly doorHeight?: number;
}

/**
 * A club's music, from its speakers inside and through its door outside
 * (SOUND.md §8, §10). Four stems in step, switched on the bar by the club's
 * set; outside, the street hears it low-passed through the walls, opening
 * as the player nears the door. Lane 13 calls this from a club's scene with
 * the booth and the door; everything else comes from `CLUB_SOUNDS`.
 */
export function registerClubRig(venue: string, place: ClubRigPlace): EmitterHandle | null {
  const club = CLUB_SOUNDS.find((entry) => entry.venue === venue);
  if (club === undefined) return null;
  const barSeconds = (60 / club.tempo) * 4;
  const startedAt = graph?.context.currentTime ?? 0;
  const door = nearestInBox(
    {
      x: (place.door.x[0] + place.door.x[1]) / 2,
      y: 0,
      z: (place.door.z[0] + place.door.z[1]) / 2,
    },
    place.door,
    place.doorHeight ?? 1.5,
  );
  const through: Through = {
    zone: club.zone,
    insulation: club.insulation,
    door: place.door,
    doorAt: door,
  };
  const roles = ['drums', 'bass', 'chords', 'top'] as const;
  const stems = roles.map((role) =>
    createEmitter(
      {
        sound: club.stems[role],
        at: place.speakers,
        cls: 'large',
        loop: true,
        through,
      },
      {
        seconds: barSeconds,
        gainAt: (bar) => (setAtBar(club.set, bar).stems.has(role) ? 1 : 0),
      },
      startedAt,
    ),
  );
  const id = nextId++;
  rigs.set(id, {
    club,
    barSeconds,
    startedAt,
    speakers: place.speakers,
    through,
    stems,
    cheered: -1,
  });
  return {
    setActive(active) {
      for (const stem of stems) stem.handle.setActive(active);
    },
    setGain(gain) {
      for (const stem of stems) stem.handle.setGain(gain);
    },
    setRate() {
      // A set keeps its own tempo.
    },
    dispose() {
      for (const stem of stems) stem.handle.dispose();
      rigs.delete(id);
    },
  };
}

/** The crowd cheers when the drums come back: placed on the bar, at the booth or the door. */
function updateRigs(
  context: AudioContext,
  now: number,
  heardNow: ReadonlyMap<number, ZoneLevel>,
): void {
  for (const rig of rigs.values()) {
    const first = rig.stems[0];
    const heard = first === undefined ? undefined : heardNow.get(first.id);
    if (heard === undefined) continue;
    const next = Math.floor(Math.max(0, now - rig.startedAt) / rig.barSeconds) + 1;
    const at = rig.startedAt + next * rig.barSeconds;
    if (rig.cheered === next || at - now > SOUND_ENGINE.pulseLookahead) continue;
    if (!setAtBar(rig.club.set, next).cheer) continue;
    rig.cheered = next;
    const where = current === rig.club.zone ? rig.speakers() : rig.through.doorAt;
    if (where === null) continue;
    const gain = SOUNDS[rig.club.cheer].volume * heard.gain;
    spatialShot(context, {
      sound: rig.club.cheer,
      take: randomTake(rig.club.cheer),
      at: where,
      cls: 'large',
      gain,
      rate: 1,
      lowpassHz: heard.lowpassHz,
      loop: false,
      when: at,
      offset: 0,
      fadeIn: 0,
      score: emitterScore('large', distanceFromEar(where), gain),
    });
  }
}

/** A one-shot where something happened: a door, a horn, a ball. */
export function playAt(
  sound: SoundId,
  at: Vec3,
  options: {
    readonly cls?: EmitterClass;
    readonly gain?: number;
    readonly zone?: SoundZoneId;
  } = {},
): boolean {
  const context = running();
  if (context === null) return false;
  const cls = options.cls ?? 'medium';
  const heard = levelOf(options.zone ?? null);
  if (heard === null || heard.gain <= 0) return false;
  const distance = distanceFromEar(at);
  const gain = SOUNDS[sound].volume * (options.gain ?? 1) * heard.gain;
  const spread = SOUNDS[sound].pitchSpread ?? 0;
  return spatialShot(context, {
    sound,
    take: randomTake(sound),
    at,
    cls,
    gain,
    rate: 1 + (Math.random() * 2 - 1) * spread,
    lowpassHz: heard.lowpassHz,
    loop: false,
    when: context.currentTime,
    offset: 0,
    fadeIn: 0,
    score: emitterScore(cls, distance, gain),
  });
}

/**
 * A sound with no place of its own, on the world bus, at an exact moment
 * from now: the steps of a stairwell crossing, a lift's doors and its ding.
 */
export function playCentred(sound: SoundId, delaySeconds = 0, gain = 1): boolean {
  const context = running();
  if (context === null || graph === null || bank === null) return false;
  const url = urlOf(sound, randomTake(sound));
  const buffer = bank.get(url, context.currentTime);
  if (buffer === null) return false;
  const node = context.createGain();
  node.gain.value = SOUNDS[sound].volume * gain;
  node.connect(graph.inputs.world);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const spread = SOUNDS[sound].pitchSpread ?? 0;
  source.playbackRate.value = 1 + (Math.random() * 2 - 1) * spread;
  source.connect(node);
  centreShots += 1;
  bank.hold(url, 1);
  source.onended = () => {
    centreShots -= 1;
    source.disconnect();
    node.disconnect();
    bank?.hold(url, -1);
  };
  source.start(context.currentTime + Math.max(0, delaySeconds));
  counts.played += 1;
  return true;
}

/** The audio context while sound is on, for code that renders its own buffers. */
export function soundContext(): AudioContext | null {
  return running();
}

/** A file by url, through the shared bank: null until it has landed, asking for it if not. */
export function bufferAt(url: string): AudioBuffer | null {
  const context = running();
  if (context === null || bank === null) return null;
  return bank.get(url, context.currentTime);
}

/** How `playBuffer` plays one buffer. */
export interface BufferShot {
  readonly bus: 'world' | 'voice';
  readonly delaySeconds?: number;
  readonly gain?: number;
  readonly rate?: number;
  /** -1 left to 1 right. */
  readonly pan?: number;
}

/**
 * One decoded buffer played once, near the middle, on the world or voice
 * bus: the comedy's cues and the raccoons' voices (`comedy/sound/player.ts`).
 * Counted with the centred shots, so the voice caps still see it. False when
 * sound is off or the tier has no voice to spare.
 */
export function playBuffer(buffer: AudioBuffer, shot: BufferShot): boolean {
  const context = running();
  if (context === null || graph === null) return false;
  if (shot.bus === 'world' && worldCap() <= oneShots.size) return false;
  const gain = context.createGain();
  gain.gain.value = shot.gain ?? 1;
  const panner = context.createStereoPanner();
  panner.pan.value = Math.max(-1, Math.min(1, shot.pan ?? 0));
  gain.connect(panner);
  panner.connect(graph.inputs[shot.bus]);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = shot.rate ?? 1;
  source.connect(gain);
  centreShots += 1;
  source.onended = () => {
    centreShots -= 1;
    source.disconnect();
    gain.disconnect();
    panner.disconnect();
  };
  source.start(context.currentTime + Math.max(0, shot.delaySeconds ?? 0));
  counts.played += 1;
  return true;
}

/** Ask for a buffer ahead of need, so a crossing's sounds are ready on the tap. */
export function prefetch(sounds: readonly SoundId[]): void {
  const context = graph?.context;
  if (context === undefined || bank === null) return;
  for (const sound of sounds) {
    for (let take = 0; take < SOUNDS[sound].takes.length; take += 1) {
      bank.get(urlOf(sound, take), context.currentTime);
    }
  }
}

export function registerPortal(options: PortalOptions): PortalHandle {
  const id = nextId++;
  portals.set(id, {
    to: options.to,
    kind: options.kind,
    x: options.x,
    z: options.z,
    open: options.open ?? true,
  });
  return {
    setOpen(open) {
      const portal = portals.get(id);
      if (portal !== undefined) portals.set(id, { ...portal, open });
    },
    dispose() {
      portals.delete(id);
    },
  };
}

/** A PA chime in a zone, heard only by an ear in it; the subtitle is the caller's. */
export function announce(zone: SoundZoneId): boolean {
  const chime = SOUND_ZONES[zone].chime;
  if (zone !== current || chime === undefined || graph === null) return false;
  duckPulse(graph, AUDIO_DUCKING.announce);
  return playCentred(chime);
}

/** The music bed that should be on, or none. Fades are the engine's. */
export function setMusic(id: SoundId | null): void {
  musicWanted = id;
  const context = running();
  if (context !== null) syncMusic(context);
}

export function musicWantedNow(): SoundId | null {
  return musicWanted;
}

/** A sound that lands as a moment (coins, a goal) ducks the music for it. */
export function duckForSound(sound: SoundId): void {
  if (graph !== null && ACCENT_SOUNDS.includes(sound)) duckPulse(graph, AUDIO_DUCKING.accent);
}

/** Hold the mix down while a flatmate is speaking. */
export function duckForVoice(speaking: boolean): void {
  if (graph !== null) duckHold(graph, AUDIO_DUCKING.voice, speaking);
}

/* --------------------------------------------------------------- probe */

/** What a test or the debug overlay can see of the engine. */
export interface SoundProbe {
  readonly zone: SoundZoneId | null;
  readonly subZone: SoundZoneId | null;
  readonly tier: SoundTier;
  readonly contextState: string | null;
  readonly hour: number | null;
  readonly weather: WeatherAudio | null;
  readonly people: number | null;
  readonly listener: {
    readonly x: number;
    readonly z: number;
    readonly fx: number;
    readonly fz: number;
  };
  readonly zones: readonly {
    readonly zone: SoundZoneId;
    readonly gain: number;
    readonly lowpassHz: number;
    readonly leaving: boolean;
    readonly beds: readonly { readonly sound: SoundId; readonly gain: number }[];
  }[];
  readonly buses: Readonly<Record<string, number>> | null;
  readonly voices: {
    readonly beds: number;
    readonly music: number;
    readonly world: number;
    readonly scatter: number;
    readonly centred: number;
    readonly total: number;
    readonly cap: number;
  };
  readonly emitters: { readonly registered: number; readonly voiced: number };
  readonly music: SoundId | null;
  readonly played: number;
  readonly dropped: number;
  readonly stolen: number;
  readonly decoded: number;
  readonly decodedMB: number;
  readonly tick: {
    readonly avgMs: number;
    readonly maxMs: number;
    readonly count: number;
    /** Average milliseconds per tick in each part of it. */
    readonly parts: Readonly<Record<keyof typeof sections, number>>;
  };
}

export function soundProbe(): SoundProbe {
  let voiced = 0;
  for (const emitter of emitters.values()) if (emitter.voice !== null) voiced += 1;
  const beds = bedVoices();
  const world = playingWorld();
  return {
    zone: current,
    subZone,
    tier,
    contextState: graph?.context.state ?? null,
    hour: lastContext?.hour ?? null,
    weather: lastContext?.weather ?? null,
    people,
    listener: { x: listener.x, z: listener.z, fx: listener.fx, fz: listener.fz },
    zones: [...groups.values()].map((group) => ({
      zone: group.zone,
      gain: Math.round(group.input.gain.value * 1000) / 1000,
      lowpassHz: Math.round(group.filter.frequency.value),
      leaving: group.leaving,
      beds: [...group.beds.entries()].map(([sound, bed]) => ({
        sound,
        gain: Math.round(bed.target * 1000) / 1000,
      })),
    })),
    buses: graph === null ? null : busReadout(graph),
    voices: {
      beds,
      music: music.size,
      world,
      scatter: ambienceShots,
      centred: centreShots,
      total: beds + music.size + world + ambienceShots + centreShots,
      cap: VOICE_CAPS.total[tier],
    },
    emitters: { registered: emitters.size, voiced },
    music: musicWanted,
    played: counts.played,
    dropped: counts.dropped,
    stolen: counts.stolen,
    decoded: bank?.decoded ?? 0,
    decodedMB: Math.round(((bank?.bytes ?? 0) / 1024 / 1024) * 10) / 10,
    tick: {
      avgMs: cost.count === 0 ? 0 : Math.round((cost.total / cost.count) * 1000) / 1000,
      maxMs: Math.round(cost.max * 1000) / 1000,
      count: cost.count,
      parts: Object.fromEntries(
        Object.entries(sections).map(([key, total]) => [
          key,
          cost.count === 0 ? 0 : Math.round((total / cost.count) * 1000) / 1000,
        ]),
      ) as Record<keyof typeof sections, number>,
    },
  };
}

/** The engine's sounds making a noise now, for the bus's own probe. */
export function engineSounding(): readonly string[] {
  const sounding = new Set<string>();
  for (const group of groups.values()) {
    for (const [sound, bed] of group.beds)
      if (bed.target > SOUND_ENGINE.silent) sounding.add(sound);
  }
  for (const id of music.keys()) sounding.add(id);
  for (const emitter of emitters.values()) if (emitter.voice !== null) sounding.add(emitter.sound);
  for (const shot of oneShots.values()) sounding.add(shot.sound);
  return [...sounding];
}

export function enginePlayed(): number {
  return counts.played;
}

export function engineDecoded(): number {
  return bank?.decoded ?? 0;
}
