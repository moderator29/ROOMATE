/**
 * What the site's photographer asks a page to stage (`tools/stills/`):
 * development builds only, behind `&film=still`. A spec is the camera, and
 * any raccoons placed in the shot, on the game's own rig with its own
 * clips and faces.
 */

import type { WaterRing } from '../film4/WaterRings.tsx';
import type { WorldStage } from '../perf/worldLoad.ts';
import type { FaceLight } from './faceLight.ts';
import type { StillFood } from './food/stillFood.ts';
import type {
  AnimHint,
  CharacterClip,
  CharacterId,
  Expression,
  HandTool,
  Outfit,
} from '@roomate/content';

export type Vec3 = readonly [number, number, number];

export interface StillLens {
  readonly pos: Vec3;
  readonly look: Vec3;
  readonly fov: number;
}

export interface StillActor {
  readonly id: CharacterId;
  readonly x: number;
  readonly z: number;
  /** Height of the floor he stands on, metres. */
  readonly y?: number;
  /** Degrees, 0 is +Z. */
  readonly facing: number;
  readonly speed?: number;
  readonly clip?: CharacterClip | null;
  readonly action?: AnimHint | null;
  readonly face?: Expression | null;
  readonly look?: Vec3;
  readonly talk?: number;
  /** Sat down: the height of the seat under him, metres. */
  readonly seat?: number;
  /** Sat down the game's own way: a thing in one of the homes, and which of its seats. */
  readonly on?: {
    readonly home: 'flat' | 'glasshouse';
    readonly thing: string;
    readonly seat: number;
  };
  /**
   * Both paws under an armful, whatever his legs do: how far ahead of him,
   * how high off his floor and how far apart they are, metres.
   */
  readonly armful?: { readonly ahead: number; readonly up: number; readonly apart: number };
  /** What he has picked up, by item id, as the game puts it on him. */
  readonly carrying?: readonly string[];
  /** What his paw is closed on. */
  readonly held?: HandTool;
  /** Things from the wardrobe, by where they are worn. */
  readonly worn?: Outfit;
}

/** The World's red chair (`film4/ChairProp.tsx`): where its feet are, and how it is held. */
export interface StageChair {
  readonly at: Vec3;
  /** Degrees about the upright: 0, its front is to +Z. */
  readonly turn: number;
  /** Degrees its front goes down, and its right side. */
  readonly tilt?: number;
  readonly roll?: number;
  /**
   * On its back on somebody's head, both his paws free: who, how far above
   * his head bone it lies, and how far behind it its feet are, metres.
   * It rides on the head itself, so it nods when he does; `at` is not used.
   */
  readonly on?: { readonly id: CharacterId; readonly up: number; readonly back: number };
  /** A lamp of its own from above, so that the eye finds it in a dark room: its power, colour and height. */
  readonly lit?: { readonly power: number; readonly color: string; readonly height: number };
}

/** A ploughed ridge of snow, for the foreground of a winter street. */
export interface StillBank {
  readonly x: number;
  readonly y?: number;
  readonly z: number;
  /** Degrees about the upright, 0 lies along x. */
  readonly turn?: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly seed?: number;
  /** Points of the mesh to a metre: fewer for a whole road under snow. */
  readonly grain?: number;
  /** How far in from each end it takes to reach its full height, metres. */
  readonly slope?: number;
  /** Below 1 the ends rise fast and then roll over, like a shoulder. Default 1. */
  readonly round?: number;
  /** Where somebody walked, in the bank's own metres: along it, across it. */
  readonly prints?: readonly (readonly [number, number])[];
}

export interface StillSpec {
  readonly cam?: StillLens;
  readonly cast?: readonly StillActor[];
  readonly banks?: readonly StillBank[];
  readonly chair?: StageChair;
  /** The food pilot: on the floor, or in a paw. */
  readonly food?: readonly StillFood[];
  /** Names of parts of the page's scene to leave out: the traffic, the skyline. */
  readonly without?: readonly string[];
  /** The photographer's light: how bright the sky is shown, how thick the air, how strong the bounce on the cast. */
  readonly light?: {
    readonly sky?: number;
    readonly haze?: number;
    readonly fill?: number;
    /** How much of the page's own light from everywhere is left, 0 to 1: less of it, and a sun has something to do. */
    readonly room?: number;
    /** A soft light on faces alone, from a source the picture has (`faceLight.ts`). */
    readonly face?: FaceLight;
  };
  /** A low sun of the photographer's own, over the hour's: which way it comes from, how strong, and round which spot. */
  readonly sun?: {
    /** Degrees round from the camera's side, and up from the road. */
    readonly from: readonly [number, number];
    readonly at: Vec3;
    readonly power: number;
    readonly color: string;
    /** Metres each way that it throws shadows. */
    readonly reach: number;
    /** False: a light with no shadows of its own, over a page whose own sun has them. */
    readonly shadow?: boolean;
  };
  /**
   * The station's clock (`rail.html`), or the mall's (`mall.html`): seconds since the `hour` and `minute`
   * of the page's address, at the pace the trains really keep. Left out, it
   * runs from the moment the page loaded.
   */
  readonly station?: number;
  /** A soft dark on the floor under standing feet and the chair, for a room that throws no shadows. */
  readonly contact?: boolean;
  /** In the sea: a thin ring of foam on the water round what stands in it. */
  readonly rings?: readonly WaterRing[];
  /** Leave out every raccoon the page itself stands there. */
  readonly alone?: boolean;
}

/** What is standing in the scene, for aiming a shot. */
export interface StillFinding {
  readonly name: string;
  readonly head: Vec3;
}

declare global {
  interface Window {
    roomateStill?: {
      set: (spec: StillSpec) => void;
      /** Every raccoon drawn, by its head, and the camera the page itself chose. */
      find: () => { heads: StillFinding[]; eye: Vec3; toward: Vec3; ready: boolean };
      /** The raccoons as a white shape on black, the bank before them cut out, as a PNG. */
      matte: () => string;
      /** The box round each staged raccoon as drawn, in per cent: left, top, right, bottom. */
      boxes: () => { id: string; box: readonly [number, number, number, number] }[];
      /** Where each staged raccoon's face is in the frame, in shares of it: its middle, and how far it reaches up and down. */
      faces: () => { id: string; x: number; y: number; r: number }[];
      /** How far along the game's own world is; `ready` once two real frames are drawn. */
      world: () => WorldStage;
      /** Shader programs the renderer has built, and how many of the cast have arrived. */
      tally: () => { readonly programs: number; readonly cast: number };
      /** The page's own top-level parts, by name, with how much each draws. */
      parts: () => string[];
      /** What a ray straight down from a point lands on: the floor's height. */
      floor: (x: number, y: number, z: number) => number | null;
    };
  }
}
