/**
 * One shot of the film Meet the Roommates
 * (`docs/films/meet-the-roommates/shots.md`): a directed scene on one of the
 * game's own interiors, in one light, with the voices that move its mouths.
 */

import { FLAT_3B } from '../../apartment/flat-3b.js';
import type { InteriorDef } from '../../apartment/types.js';
import type { CharacterId } from '../../characters.js';
import type { DirectedLine, DirectedScene, PlanPoint } from '../../comedy/directed.js';
import { CEILING_FIXTURES } from '../../comedy/film1Set.js';
import type { TakeSound, TakeVoice } from '../meetSlots.js';

export type MeetLight = 'breakfast' | 'morning' | 'day' | 'evening' | 'night' | 'thief';

export interface MeetShot {
  readonly id: string;
  readonly interior: InteriorDef;
  readonly light: MeetLight;
  readonly scene: DirectedScene;
  /** Seconds at the head that are only there for poses to settle: cut off. */
  readonly lead: number;
  readonly voices: readonly TakeVoice[];
  readonly sounds: readonly TakeSound[];
  /** The lens sees over the walls: a ceiling is laid on them. */
  readonly ceiling?: boolean;
  /** Walls the house takes away for the lens and the picture needs: their ends on the plan. */
  readonly panels?: readonly WallPanel[];
  /** The World's red chair, where it stands in this shot, metres and degrees. */
  readonly redChair?: RedChair;
  /** From this second everybody stands on his exact mark, near enough to hold each other. */
  readonly closerFrom?: number;
  /** A light that finds something during the shot. */
  readonly spot?: ChairLight;
  /** Moments at which somebody's ears twitch. */
  readonly pricks?: Pricks;
  /** Slow motion: from this second on, the scene's own clock goes at this share of the film's. */
  readonly slow?: SlowMotion;
}

export interface SlowMotion {
  readonly from: number;
  readonly rate: number;
}

/** The scene's own second at a second of the shot. */
export function sceneSecond({ slow }: Pick<MeetShot, 'slow'>, t: number): number {
  return slow === undefined || t <= slow.from ? t : slow.from + (t - slow.from) * slow.rate;
}

export type WallPanel = readonly [from: PlanPoint, to: PlanPoint];

export interface Pricks {
  readonly who: CharacterId;
  readonly at: readonly number[];
}

/** Comes up from nothing to `intensity` between two moments, from two metres over a point on the floor. */
export interface ChairLight {
  readonly at: PlanPoint;
  readonly from: number;
  readonly to: number;
  readonly intensity: number;
}

export interface RedChair {
  readonly at: readonly [number, number, number];
  readonly turn: number;
}

/** The run-up every shot has unless it says. */
export const LEAD_S = 0.8;

/** What a scene says for itself here; the rest is empty. */
export type SceneParts = Pick<DirectedScene, 'seconds' | 'hour' | 'cast' | 'camera'> &
  Partial<DirectedScene>;

export interface ShotParts {
  readonly light: MeetLight;
  readonly interior?: InteriorDef;
  readonly scene: SceneParts;
  /** A longer run-up, for somebody who has to lie down first. */
  readonly lead?: number;
  readonly voices?: readonly TakeVoice[];
  readonly sounds?: readonly TakeSound[];
  readonly ceiling?: boolean;
  readonly panels?: readonly WallPanel[];
  readonly redChair?: RedChair;
  readonly closerFrom?: number;
  readonly spot?: ChairLight;
  readonly pricks?: Pricks;
  readonly slow?: SlowMotion;
}

/** A shot, with a line for each voice so whoever speaks turns to the lens. */
export function shot(id: string, parts: ShotParts, spoken: readonly DirectedLine[] = []): MeetShot {
  const interior = parts.interior ?? FLAT_3B;
  return {
    id,
    interior,
    light: parts.light,
    lead: parts.lead ?? LEAD_S,
    voices: parts.voices ?? [],
    sounds: parts.sounds ?? [],
    ...(parts.ceiling === undefined ? {} : { ceiling: parts.ceiling }),
    ...(parts.panels === undefined ? {} : { panels: parts.panels }),
    ...(parts.redChair === undefined ? {} : { redChair: parts.redChair }),
    ...(parts.closerFrom === undefined ? {} : { closerFrom: parts.closerFrom }),
    ...(parts.spot === undefined ? {} : { spot: parts.spot }),
    ...(parts.pricks === undefined ? {} : { pricks: parts.pricks }),
    ...(parts.slow === undefined ? {} : { slow: parts.slow }),
    scene: {
      id: `meet-${id}`,
      title: 'Meet the Roommates',
      scenarios: [],
      lines: spoken,
      doors: [],
      props: [],
      fridge: [],
      dressing: [],
      ...parts.scene,
      struck: [...(interior === FLAT_3B ? CEILING_FIXTURES : []), ...(parts.scene.struck ?? [])],
    },
  };
}
