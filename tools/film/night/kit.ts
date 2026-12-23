/**
 * What every shot of The City Never Sleeps is written with: a stage that
 * changes at beats, cuts inside a shot, and a mouth that follows the take.
 */

import { readFileSync } from 'node:fs';
import type {
  StillActor,
  StillLens,
  StillSpec,
} from '../../../apps/client/src/stills/stillStage.ts';
import { envelopeOf, LIP_RATE } from '../../../apps/client/src/scene/face/lipFlap.ts';
import { PITCH2_LINES, PITCH2_TAKES } from '../../../packages/content/src/film/pitch2.ts';
import { cleanTake } from '../../audio/voiceover.ts';
import { specAt, type Beat } from '../../stills/clip.ts';
import { NIGHT_LINES } from '../../voiceover/film2.ts';
import type { Caption, SoundCue, FilmShot } from '../shot.ts';
import { FFMPEG } from '../verdict.ts';

export type Who = StillActor['id'];

/** Somebody on the stage. Facing in degrees, 0 is +z, 90 is +x. */
export function actor(
  id: Who,
  x: number,
  z: number,
  facing: number,
  rest: Partial<StillActor> = {},
): StillActor {
  return { id, x, z, facing, ...rest };
}

export function lens(pos: StillLens['pos'], look: StillLens['look'], fov: number): StillLens {
  return { pos, look, fov };
}

/** A take, by its number, and the second of the shot it starts. */
export interface Said {
  readonly id: string;
  readonly t: number;
  /** Told over the picture: nobody on the stage moves his mouth to it. */
  readonly over?: boolean;
}

const LIPS = JSON.parse(
  readFileSync(
    new URL('../../../apps/client/public/assets/voiceover/lips.json', import.meta.url),
    'utf8',
  ),
) as { readonly takes: Readonly<Record<string, string>> };
/** Each take's loudness, 0 to 255, a byte a level. */
const LEVELS = new Map(
  Object.entries(LIPS.takes).map(([id, packed]) => [id, Buffer.from(packed, 'base64')]),
);

/**
 * Takes that are not in `PITCH2_LINES`. F2-42 is cut from one the library
 * holds: F2-01 without its middle ("Market, train, club"), joined in the two
 * pauses.
 */
const OWN_TAKES: readonly { readonly id: string; readonly who: string; readonly text: string }[] = [
  ...NIGHT_LINES.map(({ id, who, words }) => ({ id, who, text: words })),
  { id: 'F2-42', who: 'boss', text: 'Plan. Home by one.' },
  /* Recorded for the noodle bar, 16 December; the game's own line list stops at F2-39. */
  { id: 'F2-40', who: 'freeloader', text: 'Do noodles count as a free sample?' },
  { id: 'F2-41', who: 'billpayer', text: 'No.' },
];
/** The rate the mouths of the other takes were measured at is as good as any for these. */
const MEASURED_AT = 24_000;
const OWN_SECONDS = new Map<string, number>();
for (const { id } of OWN_TAKES) {
  const heard = cleanTake('assets/library/voiceover', id, MEASURED_AT, FFMPEG);
  if (heard === null) throw new Error(`No take ${id}`);
  OWN_SECONDS.set(id, heard.length / MEASURED_AT);
  LEVELS.set(
    id,
    Buffer.from(Uint8Array.from(envelopeOf(heard, MEASURED_AT).levels, (x) => Math.round(x * 255))),
  );
}

function lineOf(id: string): { who: string; text: string; seconds: number } {
  const line = OWN_TAKES.find((one) => one.id === id) ?? PITCH2_LINES.find((one) => one.id === id);
  const seconds = OWN_SECONDS.get(id) ?? PITCH2_TAKES[id];
  if (line === undefined || seconds === undefined) throw new Error(`No take ${id}`);
  return { who: line.who, text: line.text, seconds };
}

/** How long a take runs, seconds. */
export const lasts = (id: string): number => lineOf(id).seconds;

/** The most a mouth opens: the founder found the old ones too big. */
const WIDEST = 0.6;

function mouth(who: string, said: readonly Said[], t: number): number {
  for (const one of said) {
    const line = lineOf(one.id);
    if (one.over === true || line.who !== who || t < one.t || t >= one.t + line.seconds) continue;
    const level = LEVELS.get(one.id)?.[Math.floor((t - one.t) * LIP_RATE)] ?? 0;
    return (level / 255) * WIDEST;
  }
  return 0;
}

/** Who is speaking at `t`, if anybody. */
function speaker(said: readonly Said[], t: number): string | undefined {
  const now = said.find(
    (one) => one.over !== true && t >= one.t - TURN_S && t < one.t + lineOf(one.id).seconds,
  );
  return now === undefined ? undefined : lineOf(now.id).who;
}

/** He turns to be seen this long before he speaks. */
const TURN_S = 0.3;
/** How far beside the lens a speaker looks, metres: at a friend, not at the viewer. */
const BESIDE_M = 0.45;

/** Just beside the lens, at a raccoon's height, so whoever speaks shows his face. */
function besideLens(cam: StillLens): StillLens['pos'] {
  const [x, , z] = cam.pos;
  const [dx, dz] = [cam.look[0] - x, cam.look[2] - z];
  const far = Math.hypot(dx, dz);
  return [
    x + (dz / far) * BESIDE_M,
    SPEAKER_EYES_M + (cam.look[1] - SPEAKER_CHEST_M),
    z - (dx / far) * BESIDE_M,
  ];
}

/** Where a standing speaker's gaze goes, over the height a lens usually aims at, metres. */
const SPEAKER_EYES_M = 1.1;
const SPEAKER_CHEST_M = 0.95;

/** A lens held or moved from `t` on, until the next one cuts in. */
export interface Cut {
  readonly t: number;
  readonly from: StillLens;
  readonly to?: StillLens;
}

const ease = (u: number): number => u * u * (3 - 2 * u);

function lensAt(cuts: readonly Cut[], seconds: number, t: number): StillLens {
  let i = 0;
  while (cuts[i + 1] !== undefined && t >= (cuts[i + 1]?.t ?? Infinity)) i += 1;
  const cut = cuts[i];
  if (cut === undefined) throw new Error('A shot needs a lens');
  const { from, to = from } = cut;
  const u = ease(Math.min(1, Math.max(0, (t - cut.t) / ((cuts[i + 1]?.t ?? seconds) - cut.t))));
  const mix = (a: number, b: number): number => a + (b - a) * u;
  const point = (a: StillLens['pos'], b: StillLens['pos']): StillLens['pos'] => [
    mix(a[0], b[0]),
    mix(a[1], b[1]),
    mix(a[2], b[2]),
  ];
  return {
    pos: point(from.pos, to.pos),
    look: point(from.look, to.look),
    fov: mix(from.fov, to.fov),
  };
}

/** Where to, x and z, and between which seconds. */
export type Walk = readonly [x: number, z: number, from?: number, until?: number];

export interface Staged {
  readonly seconds: number;
  readonly stage: Omit<StillSpec, 'cam'>;
  readonly cuts: readonly Cut[];
  readonly beats?: readonly Beat[];
  readonly said?: readonly Said[];
  /**
   * Who walks, from where he stands to here, at one even pace: his legs go by
   * the ground he really covers, so no foot slides. The whole shot, or from
   * one second to another; then he stands there as the beats say.
   */
  readonly walks?: Readonly<Partial<Record<Who, Walk>>>;
  /** The station's clock runs with the shot, from the minute in its address. */
  readonly onTime?: boolean;
  /** The second the phone's flash goes off: three frames up and out. */
  readonly flash?: number;
}

/** How bright the flash is at its height, and seconds it takes to die. */
const FLASH = { fill: 260, dies: 0.16 } as const;

function walked(one: StillActor, to: Walk | undefined, seconds: number, t: number): StillActor {
  if (to === undefined) return one;
  const [x, z, from = 0, until = seconds] = to;
  if (t < from) return one;
  if (t > until) return { ...one, x, z };
  const [dx, dz] = [x - one.x, z - one.z];
  const u = (t - from) / (until - from);
  return {
    ...one,
    x: one.x + dx * u,
    z: one.z + dz * u,
    facing: (Math.atan2(dx, dz) * 180) / Math.PI,
    clip: null,
    speed: Math.hypot(dx, dz) / (until - from),
  };
}

/**
 * Clips of their own files that make these two half as tall again (found by
 * `check`, 23 December): refused here until the game reads them right.
 */
const GROWS: readonly string[] = ['look-around', 'phone', 'dance', 'wave', 'carry', 'push', 'jump'];
const GROWERS: readonly string[] = ['freeloader', 'billpayer'];

function sized(one: StillActor): StillActor {
  if (GROWERS.includes(one.id) && GROWS.includes(one.clip ?? ''))
    throw new Error(`${one.id} grows in ${String(one.clip)}: another clip, please`);
  return one;
}

/** Clear seconds between two captions: long enough for one to fade before the other. */
const CAPTION_GAP_S = 0.2;

/** An acted shot's `at`, and the captions and voices that go with its lines. */
export function staged({
  seconds,
  stage,
  cuts,
  beats = [],
  said = [],
  walks = {},
  flash,
  onTime,
}: Staged): {
  readonly seconds: number;
  readonly at: (t: number) => StillSpec;
  readonly captions: readonly Caption[];
  readonly sounds: readonly SoundCue[];
} {
  /* The stage reads them until the first that has not come yet: one out of order hid all after it. */
  const inOrder = [...beats].sort((a, b) => a.t - b.t);
  return {
    seconds,
    at: (t) => {
      const spec = specAt(stage, inOrder, t);
      const cam = lensAt(cuts, seconds, t);
      const talking = speaker(said, t);
      const lit = flash === undefined || t < flash ? 0 : Math.max(0, 1 - (t - flash) / FLASH.dies);
      return {
        ...spec,
        cam,
        ...(onTime === true ? { station: t } : {}),
        ...(lit === 0
          ? {}
          : { light: { ...spec.light, fill: (spec.light?.fill ?? 0) + FLASH.fill * lit } }),
        ...(spec.cast === undefined
          ? {}
          : {
              cast: spec.cast.map((one) => ({
                ...walked(sized(one), walks[one.id], seconds, t),
                ...(one.id === talking ? { look: besideLens(cam) } : {}),
                talk: mouth(one.id, said, t),
              })),
            }),
      };
    },
    captions: said.map(({ id, t }, i) => {
      const line = lineOf(id);
      /* Never two at once: a caption is gone before the next line begins. */
      const next = said[i + 1]?.t ?? seconds;
      return {
        t,
        until: Math.min(seconds, next - CAPTION_GAP_S, t + line.seconds + 0.35),
        who: line.who,
        text: line.text,
      };
    }),
    sounds: said.map(({ id, t }) => ({
      t,
      file: `assets/library/voiceover/${id}.mp3`,
      voice: true,
    })),
  };
}

/**
 * One stretch of an acted shot as a shot of its own, cut at a lens change: a
 * street page dies on long takes, and a hard cut hides the join.
 */
export function stretch(shot: FilmShot, id: string, from: number, to: number): FilmShot {
  const whole = shot.at;
  if (whole === undefined) throw new Error(`${shot.id} is not acted`);
  const within = ({ t }: { readonly t: number }): boolean => t >= from && t < to;
  return {
    ...shot,
    id,
    seconds: to - from,
    at: (t) => whole(t + from),
    captions: (shot.captions ?? [])
      .filter(within)
      .map((one) => ({ ...one, t: one.t - from, until: Math.min(one.until, to) - from })),
    sounds: (shot.sounds ?? []).filter(within).map((one) => ({ ...one, t: one.t - from })),
  };
}
