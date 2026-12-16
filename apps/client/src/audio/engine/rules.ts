/**
 * The sound engine's rules, with no speaker attached.
 *
 * Everything the engine decides is decided here: which zone the ear is in,
 * how much of the zone next door comes through the walls, which beds a zone
 * wants at an hour under a sky, how loud an emitter is at a distance, which
 * emitters get the few voices a phone has, and whether a new one-shot may
 * take one. Places, hours, weather and positions in; numbers out. No Web
 * Audio, no store and no clock, so every rule is tested on its own
 * (`rules.test.ts`) and the engine that plays them does no arithmetic of
 * its own.
 */

import {
  CROWD_DENSITY_BY_HOUR,
  DEEP_END_PLACE,
  CROWD_HEARING,
  EMITTER_CLASSES,
  HOME_BUILDING,
  HOME_UNIT,
  HOSPITAL,
  OCCLUSION,
  SEED_CITY,
  SEED_DISTRICT,
  SOUND_ENGINE,
  SOUND_ZONE_IDS,
  SOUND_ZONES,
  STORY_SCENE_ZONE,
  STREET_QUIET,
  WEATHER_AUDIO,
  venueAt,
  type AmbientScene,
  type AudioLevelName,
  type BedDrive,
  type EngineSound,
  type EmitterClass,
  type SoundPortalKind,
  type SetSection,
  type SoundTier,
  type StemRole,
  type SoundZone,
  type SoundZoneId,
  type WeatherId,
  type ZoneBed,
  type ZoneScatter,
} from '@roomate/content';
import { inWindow } from '../ambientLife.ts';
import { dayShare, nightShare } from '../placeTone.ts';

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** A box on the floor plan, for area emitters and portals. */
export interface FloorBox {
  readonly x: readonly [number, number];
  readonly z: readonly [number, number];
}

/** The weather as the ear hears it (SOUND.md §7). */
export interface WeatherAudio {
  /** 0 dry to 1 downpour. */
  readonly rain: number;
  /** 0 to 1: snow falling, which hushes the street (sleet). Left out, none. */
  readonly snow?: number;
  readonly windMps: number;
  /** The weather's share of the crowd that comes out: 1 bright, under 1 wet. */
  readonly crowd: number;
}

/** What a bed's level is worked out from, besides its zone. */
export interface MixContext {
  /** Fractional hour of the sim day. */
  readonly hour: number;
  readonly weather: WeatherAudio;
  /** Live numbers a scene hands in (the flat's room blend, the bathroom's tile). */
  readonly inputs: ReadonlyMap<string, number>;
  /**
   * The share of a busy street's people actually near the ear, 0 to 1, when
   * a scene counts them; null where nobody counts (indoors, a story).
   */
  readonly people?: number | null;
}

/* ---------------------------------------------------------------- zones */

/**
 * Which zone a place sounds like.
 *
 * The Mend first: it is an address under the Row like everything else.
 * Then the player's own flat, then the rest of Number 14 (its stairwell and
 * landings are indoors, and a landing is not a bedroom), then a shop or a
 * hall. Out of doors, the Row itself is the market; every other outdoor
 * address in the district (Fairlight Square, the forecourts, the pavements)
 * is the side street, which has the street bed too.
 */
/** Clubs with a room of their own: inside, the ear is in the club's zone and hears the full mix. */
const CLUB_PLACES: Readonly<Record<string, SoundZoneId>> = { [DEEP_END_PLACE]: 'deep-end' };

export function zoneOf(place: string): SoundZoneId {
  const club = CLUB_PLACES[place];
  if (club !== undefined) return club;
  if (place === HOSPITAL || place.startsWith(`${HOSPITAL}/`)) return 'the-mend';
  if (place === HOME_UNIT || place.startsWith(`${HOME_UNIT}/`)) return 'flat-3b';
  if (place === HOME_BUILDING || place.startsWith(`${HOME_BUILDING}/`)) return 'number-14';
  if (venueAt(place) !== undefined) return 'venue';
  if (place === SEED_DISTRICT) return 'market-row';
  const beyond = districtZoneOf(place);
  if (beyond !== null) return beyond;
  return 'market-row-side';
}

/**
 * A district beyond the Row (Lane 29): `riverside/lampside` out of doors
 * sounds like Lampside. A building inside a district, or a place of the
 * city that is not one of the sounded districts, answers null.
 */
export function districtZoneOf(place: string): SoundZoneId | null {
  const prefix = `${SEED_CITY}/`;
  if (!place.startsWith(prefix)) return null;
  const slug = place.slice(prefix.length);
  // The district's own street, not a building or room inside it.
  if (slug.includes('/')) return null;
  if (slug === 'market-row') return null;
  return (SOUND_ZONE_IDS as readonly string[]).includes(slug) &&
    SOUND_ZONES[slug as SoundZoneId].kind === 'district'
    ? (slug as SoundZoneId)
    : null;
}

/**
 * The zone the ear is in. A running story overrides the place (the body is
 * not put down until it arrives); a sub-zone named by a scene overrides
 * both, because it is more precise than either.
 */
export function resolveZone(
  place: string,
  story: AmbientScene | null,
  subZone: SoundZoneId | null,
): SoundZoneId {
  if (subZone !== null) return subZone;
  if (story !== null) return STORY_SCENE_ZONE[story];
  return zoneOf(place);
}

/** How far a point is from a box on the floor, in metres (0 inside it). */
export function distanceToBox(at: Vec3, box: FloorBox): number {
  const dx = Math.max(box.x[0] - at.x, 0, at.x - box.x[1]);
  const dz = Math.max(box.z[0] - at.z, 0, at.z - box.z[1]);
  return Math.hypot(dx, dz);
}

/** The nearest point of a box to a point: where an area emitter sounds from. */
export function nearestInBox(at: Vec3, box: FloorBox, y: number): Vec3 {
  return {
    x: Math.min(box.x[1], Math.max(box.x[0], at.x)),
    y,
    z: Math.min(box.z[1], Math.max(box.z[0], at.z)),
  };
}

/** How a zone is heard right now: its level and the filter on it. */
export interface ZoneLevel {
  readonly zone: SoundZoneId;
  readonly gain: number;
  readonly lowpassHz: number;
}

/** A portal as the rules need it: what kind, where, which zone it opens to. */
export interface PortalShape extends FloorBox {
  readonly to: SoundZoneId;
  readonly kind: SoundPortalKind;
  readonly open: boolean;
}

/**
 * How much of another zone comes through, given the walls and the portals.
 *
 * Through a wall: the interior's insulation, at the wall's low-pass. Each
 * portal to that zone opens it up as the listener nears it, across
 * `portalReach` metres, up to the portal's own gain and cut-off. A shut door
 * is a closed door, whatever it was registered as. The loudest way in wins:
 * two open windows do not make the street twice as loud.
 */
export function throughWalls(
  insulation: number,
  to: SoundZoneId,
  listener: Vec3,
  portals: readonly PortalShape[],
): { readonly gain: number; readonly lowpassHz: number } {
  let gain = insulation * OCCLUSION.wall.gain;
  let lowpassHz: number = OCCLUSION.wall.lowpassHz;
  for (const portal of portals) {
    if (portal.to !== to) continue;
    const kind: SoundPortalKind = portal.open ? portal.kind : 'closedDoor';
    const opening = OCCLUSION[kind];
    const near = Math.max(0, 1 - distanceToBox(listener, portal) / OCCLUSION.portalReach);
    if (near === 0) continue;
    const portalGain = gain + (opening.gain - gain) * near;
    // The cut-off opens on a log scale, the way the ear hears pitch.
    const portalHz = Math.exp(
      Math.log(lowpassHz) + (Math.log(opening.lowpassHz) - Math.log(lowpassHz)) * near,
    );
    if (portalGain > gain) {
      gain = portalGain;
      lowpassHz = Math.max(lowpassHz, portalHz);
    }
  }
  return { gain: Math.min(1, gain), lowpassHz };
}

/**
 * Every zone that should be heard, and how. The zone the ear is in is open;
 * the district an interior stands in comes through its walls. A district
 * has no walls to hear through, so out of doors only one zone plays.
 */
export function zoneLevels(
  current: SoundZoneId,
  listener: Vec3,
  extraPortals: readonly PortalShape[] = [],
): readonly ZoneLevel[] {
  const zone = SOUND_ZONES[current];
  const levels: ZoneLevel[] = [{ zone: current, gain: 1, lowpassHz: OCCLUSION.openHz }];
  if (zone.outside !== undefined && zone.outside !== current) {
    const portals: PortalShape[] = [
      ...(zone.portals ?? []).map((portal) => ({ ...portal, open: true })),
      ...extraPortals,
    ];
    const heard = throughWalls(zone.insulation ?? 0, zone.outside, listener, portals);
    levels.push({ zone: zone.outside, ...heard });
  }
  return levels;
}

/* ---------------------------------------------------------------- beds */

/** The crowd share at a fractional hour, read across the turn of the hour. */
export function crowdShareAt(hour: number): number {
  const wrapped = ((hour % 24) + 24) % 24;
  const from = Math.floor(wrapped);
  const to = (from + 1) % 24;
  const through = wrapped - from;
  const a = CROWD_DENSITY_BY_HOUR[from] ?? 0.4;
  const b = CROWD_DENSITY_BY_HOUR[to] ?? 0.4;
  return a + (b - a) * through;
}

/** The weather as the ear hears it, from today's sky (until `WeatherNow`). */
export function weatherFromSky(id: WeatherId, crowd: number): WeatherAudio {
  return {
    rain: WEATHER_AUDIO.rain[id],
    snow: WEATHER_AUDIO.snow[id],
    windMps: WEATHER_AUDIO.windMps[id],
    crowd,
  };
}

export function isWet(weather: WeatherAudio): boolean {
  return weather.rain > WEATHER_AUDIO.wetAbove;
}

/** Wind as 0 (still) to 1 (gale). */
export function windLevel(weather: WeatherAudio): number {
  const { windCalmMps, windFullMps } = WEATHER_AUDIO;
  return clamp01((weather.windMps - windCalmMps) / (windFullMps - windCalmMps));
}

/** How much a bed's driver lets through, 0 to 1. */
export function driveLevel(drive: BedDrive, context: MixContext): number {
  const share = clamp01(crowdShareAt(context.hour) * context.weather.crowd);
  switch (drive) {
    case 'constant':
      return 1;
    case 'crowd':
      return STREET_QUIET + (1 - STREET_QUIET) * share;
    case 'stalls': {
      // The voices of the people who are actually here, when they are counted.
      const people = context.people ?? share;
      return clamp01(people) ** 2;
    }
    case 'rain': {
      const night = inWindow(WEATHER_AUDIO.nightHours, context.hour) ? WEATHER_AUDIO.nightRain : 1;
      return clamp01(context.weather.rain) * night;
    }
    case 'snow':
      return clamp01(context.weather.snow ?? 0);
    case 'wind':
      return windLevel(context.weather);
  }
}

/** A day or night bed's share of the hour (Lane 29's hand-over); 1 for any other bed. */
function phaseLevel(phase: 'day' | 'night' | undefined, hour: number): number {
  if (phase === 'night') return nightShare(hour);
  if (phase === 'day') return dayShare(hour);
  return 1;
}

function weatherAllows(wants: 'wet' | 'dry' | undefined, wet: boolean): boolean {
  if (wants === undefined) return true;
  return wants === 'wet' ? wet : !wet;
}

/** One bed's gain now, as a multiplier on the sound's own level. */
export function bedGain(bed: ZoneBed, context: MixContext): number {
  const window =
    bed.hours === undefined ? 1 : windowLevel(bed.hours, context.hour, SOUND_ENGINE.layerFadeHours);
  if (window === 0) return 0;
  if (!weatherAllows(bed.weather, isWet(context.weather))) return 0;
  const input =
    bed.input === undefined ? 1 : (context.inputs.get(bed.input) ?? bed.inputDefault ?? 0);
  const band =
    bed.windBand === undefined
      ? 1
      : bandLevel(context.weather.windMps, bed.windBand, WEATHER_AUDIO.windBandFadeMps);
  const people =
    bed.peopleBand === undefined
      ? 1
      : bandLevel(peopleNow(context) * (bed.share ?? 1), bed.peopleBand, CROWD_HEARING.bandFade);
  const drive = driveLevel(bed.drive ?? 'constant', context);
  const phase = phaseLevel(bed.phase, context.hour);
  return clamp01(bed.gain * drive * phase * input * window * band * people);
}

/** The people near the ear as a share of a busy street; the hour's crowd when nobody counts. */
function peopleNow(context: MixContext): number {
  return context.people ?? clamp01(crowdShareAt(context.hour) * context.weather.crowd);
}

/**
 * How far inside a band a value sits, 0 to 1: full between the edges, fading
 * over `fade` at each. A band from 0 is full from 0. Two beds whose bands
 * overlap by `fade` cross-fade across it (a light wind into a strong one).
 */
export function bandLevel(value: number, band: readonly [number, number], fade: number): number {
  const [low, high] = band;
  if (value < low || value > high) return 0;
  if (fade <= 0) return 1;
  const rise = low <= 0 ? 1 : (value - low) / fade;
  const fall = (high - value) / fade;
  return clamp01(Math.min(rise, fall));
}

/**
 * How far into its hours a time layer is, 0 to 1: it rises over `edge`
 * hours after it opens and falls over `edge` hours before it closes, so the
 * night's bed arrives as the day's leaves instead of switching on the hour.
 * Two layers that overlap by an hour cross-fade across it.
 */
export function windowLevel(hours: readonly [number, number], hour: number, edge: number): number {
  const [from, to] = hours;
  const span = (((to - from) % 24) + 24) % 24;
  if (from === to || to - from === 24) return 1;
  const into = (((hour - from) % 24) + 24) % 24;
  if (into >= span) return 0;
  if (edge <= 0) return 1;
  return clamp01(Math.min(into, span - into) / edge);
}

/**
 * Every bed a zone wants now, by sound. A sound named twice takes the louder
 * claim, so two layers of the same loop never add up to twice the level.
 */
export function bedTargets(
  zone: SoundZone,
  context: MixContext,
): ReadonlyMap<AudioLevelName, number> {
  const targets = new Map<AudioLevelName, number>();
  for (const bed of zone.beds) {
    const gain = bedGain(bed, context);
    if (gain > (targets.get(bed.sound) ?? 0)) targets.set(bed.sound, gain);
    else if (!targets.has(bed.sound)) targets.set(bed.sound, 0);
  }
  return targets;
}

/** The scattered life a zone may play now. */
export function scattersNow(zone: SoundZone, context: MixContext): readonly ZoneScatter[] {
  const wet = isWet(context.weather);
  const nobody = context.people === 0;
  return zone.scatters.filter(
    (scatter) =>
      inWindow(scatter.hours, context.hour) &&
      weatherAllows(scatter.weather, wet) &&
      !(nobody && scatter.drive === 'people'),
  );
}

/* ------------------------------------------------------------ distance */

/**
 * How loud an emitter of a class is at a distance, 0 to 1: the inverse
 * model the Web Audio panner uses, so the score and what is heard agree,
 * and silent past the class's `max`.
 */
export function distanceGain(cls: EmitterClass, distance: number): number {
  const { ref, max, rolloff } = EMITTER_CLASSES[cls];
  if (distance > max) return 0;
  const d = Math.max(distance, ref);
  return ref / (ref + rolloff * (d - ref));
}

/** Whether an emitter is near enough to be scored at all. */
export function inScoringRange(cls: EmitterClass, distance: number): boolean {
  return distance <= EMITTER_CLASSES[cls].max + SOUND_ENGINE.cullMargin;
}

/**
 * An emitter's claim on a voice: what it would sound like at the ear, times
 * how much it matters.
 */
export function emitterScore(cls: EmitterClass, distance: number, loudness: number): number {
  return distanceGain(cls, distance) * loudness * EMITTER_CLASSES[cls].priority;
}

/* --------------------------------------------------------------- voices */

export interface VoiceCandidate {
  readonly id: number;
  readonly score: number;
  /** Already holding a voice: it keeps it unless a rival clearly beats it. */
  readonly voiced: boolean;
}

/**
 * Who gets a voice: the best claims up to the cap. A voice already playing
 * is scored up by `keepBias`, so two emitters at nearly the same distance do
 * not trade a voice back and forth five times a second.
 */
export function allocateVoices(
  candidates: readonly VoiceCandidate[],
  cap: number,
): ReadonlySet<number> {
  const ranked = candidates
    .filter((candidate) => candidate.score > 0)
    .map((candidate) => ({
      id: candidate.id,
      rank: candidate.score * (candidate.voiced ? SOUND_ENGINE.keepBias : 1),
    }))
    .sort((a, b) => b.rank - a.rank || a.id - b.id);
  return new Set(ranked.slice(0, Math.max(0, cap)).map((entry) => entry.id));
}

export type StealDecision =
  | { readonly kind: 'free' }
  | { readonly kind: 'steal'; readonly victim: number }
  | { readonly kind: 'drop' };

/**
 * May a new one-shot play? If a voice is free, yes. If not, it takes the
 * weakest playing voice when it beats it; otherwise it is dropped, which on
 * a busy street is the right answer for a quiet sound.
 */
export function stealFor(
  score: number,
  playing: readonly { readonly id: number; readonly score: number }[],
  cap: number,
): StealDecision {
  if (playing.length < cap) return { kind: 'free' };
  let weakest: { readonly id: number; readonly score: number } | null = null;
  for (const voice of playing) {
    if (weakest === null || voice.score < weakest.score) weakest = voice;
  }
  if (weakest !== null && score > weakest.score) return { kind: 'steal', victim: weakest.id };
  return { kind: 'drop' };
}

/** The share of a busy street that `count` people within the radius make. */
export function peopleShare(count: number): number {
  return clamp01(count / CROWD_HEARING.busyCount);
}

/**
 * How an engine sounds at a speed with the throttle where it is: the rate
 * climbs with speed (the throttle pulls it up a little more, so pulling
 * away is heard), the level with how hard it is working. Throttle is 0 to 1;
 * a coasting car is 0, which is still a hum at its speed.
 */
export function engineVoice(
  engine: EngineSound,
  speedMps: number,
  throttle: number,
): { readonly rate: number; readonly gain: number } {
  const pace = clamp01(Math.abs(speedMps) / engine.topMps);
  const work = clamp01(Math.max(throttle, pace * 0.6));
  const rate = engine.idleRate + (engine.topRate - engine.idleRate) * clamp01(pace + work * 0.15);
  const gain = engine.idleGain + (engine.fullGain - engine.idleGain) * Math.max(work, pace);
  return { rate, gain: clamp01(gain) };
}

/** The voices a tier may hold at once. */
export function tierOf(width: number, height: number, coarsePointer: boolean): SoundTier {
  const short = Math.min(width, height);
  if (coarsePointer && short < 520) return 'phone';
  if (coarsePointer || short < 700) return 'tablet';
  return 'desktop';
}

/**
 * Where a looping voice picks up when it gets a voice back: time kept
 * passing for it while it was virtual, so it resumes in phase.
 */
export function loopOffset(startedAt: number, now: number, duration: number): number {
  if (duration <= 0) return 0;
  const elapsed = Math.max(0, now - startedAt);
  return elapsed % duration;
}

/**
 * The first wait for a scatter when a place has just been arrived in: a
 * fraction of its gap, so arriving and hearing nothing for half a minute
 * does not read as broken, and the first few are spread, not stacked.
 */
export function openingWait(gap: readonly [number, number], random: () => number): number {
  return between(gap, random()) * 0.35;
}

/**
 * Which of a club's stems play in a bar of its set, and whether the crowd
 * cheers on it (the first bar of a section marked `cheer`). The set is a
 * cycle: bar 40 of a 32-bar set is its bar 8.
 */
export function setAtBar(
  set: readonly SetSection[],
  bar: number,
): { readonly stems: ReadonlySet<StemRole>; readonly cheer: boolean } {
  const total = set.reduce((sum, section) => sum + section.bars, 0);
  if (total <= 0) return { stems: new Set(), cheer: false };
  let at = ((Math.floor(bar) % total) + total) % total;
  for (const section of set) {
    if (at < section.bars)
      return { stems: new Set(section.stems), cheer: at === 0 && section.cheer === true };
    at -= section.bars;
  }
  return { stems: new Set(), cheer: false };
}

/** One instance of a scattered event: how loud, how high, how long until the next. */
export function shapeScatterIn(
  scatter: ZoneScatter,
  weather: WeatherAudio,
  random: () => number,
  people: number | null = null,
): { readonly gain: number; readonly rate: number; readonly wait: number; readonly pan: number } {
  // How much the driver turns this up: wind for gusts, people for feet and voices.
  const level =
    scatter.drive === 'wind'
      ? windLevel(weather)
      : scatter.drive === 'people' && people !== null
        ? clamp01(people)
        : null;
  const gain = between(scatter.gain, random()) * (level === null ? 1 : 0.6 + level * 0.8);
  const rate = between(scatter.rate, random());
  const wait = between(scatter.gap, random()) * (level === null ? 1 : 1.4 - level * 0.8);
  // Somewhere to one side or the other, never dead centre every time.
  const pan = (random() * 2 - 1) * 0.6;
  return { gain, rate, wait, pan };
}

function between(range: readonly [number, number], at: number): number {
  return range[0] + (range[1] - range[0]) * at;
}

function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}
