/**
 * The terminal hall's finish for the upgraded look (`docs/ART-DIRECTION.md`):
 * the size of the terrazzo's chips, the warm pools of light on the floor,
 * and the travellers' luggage standing about the hall. Drawn by
 * `apps/client/src/world/airport/buildings/HallDressing.tsx`. None of it
 * collides: every bag stands beside a seat, on a belt or on a scale, clear
 * of the plan's walking lines (`terminal.ts`).
 */

/** The terrazzo, and the glow that warm ceiling light leaves on it. */
export const AIRPORT_HALL_LOOK = {
  /** One repeat of the terrazzo scan, in metres: small chips, as a real hall's. */
  floorTileM: 0.7,
  /** The floor's sheen: lower is wetter. */
  floorRoughness: 0.24,
  /** The ceiling pools' light. */
  poolColour: '#ffd2a0',
  poolIntensity: 11,
  /** And this many times as strong with the night behind the glass. */
  poolByNight: 2.4,
  poolReachM: 10,
  /** The painted glow under every pool and lamp, as a radius in metres and a strength. */
  glowRadiusM: 3.4,
  glowStrength: 0.42,
  glowColour: '#ffc98e',
  /** Where the floor glows without a light of its own: desks, the gate, the boards. */
  glowOnly: [
    [3.6, 18.6],
    [9.8, 18.6],
    [41.6, 17.6],
    [8.4, 27.4],
    [2.6, 26.5],
  ],
} as const;

export type LuggageKind = 'check' | 'cabin' | 'duffel' | 'backpack';

export interface LuggagePiece {
  readonly kind: LuggageKind;
  readonly x: number;
  /** The height it stands on: the floor, a belt or a scale. */
  readonly y: number;
  readonly z: number;
  /** Yaw in radians. */
  readonly yaw: number;
  readonly colour: string;
}

/** Sizes, width by height by depth, in metres. */
export const LUGGAGE_SIZE: Readonly<Record<LuggageKind, readonly [number, number, number]>> = {
  check: [0.48, 0.7, 0.28],
  cabin: [0.36, 0.52, 0.22],
  duffel: [0.62, 0.3, 0.32],
  backpack: [0.32, 0.44, 0.2],
};

/** Calm, travel-worn colours: no brand, no logo. */
const NAVY = '#2f4a5c';
const BRICK = '#8c3b32';
const TAN = '#b99460';
const MOSS = '#3e5e4a';
const CREAM = '#d8d2c6';
const SLATE = '#5a5f66';
const PLUM = '#7a4a63';
const MUSTARD = '#c99a2e';

const BELT_Y = 0.55;
const SCALE_Y = 0.34;

export const AIRPORT_LUGGAGE: readonly LuggagePiece[] = [
  /* On the scales at the desks. */
  { kind: 'check', x: 4.44, y: SCALE_Y, z: 17.45, yaw: 0.1, colour: BRICK },
  { kind: 'check', x: 9.64, y: SCALE_Y, z: 17.45, yaw: -0.08, colour: NAVY },
  /* Riding the bag belt behind the desks. */
  { kind: 'check', x: 2.6, y: BELT_Y, z: 15.8, yaw: Math.PI / 2, colour: MOSS },
  { kind: 'duffel', x: 5.4, y: BELT_Y, z: 15.8, yaw: 0, colour: TAN },
  { kind: 'check', x: 8.1, y: BELT_Y, z: 15.8, yaw: Math.PI / 2, colour: SLATE },
  { kind: 'cabin', x: 10.6, y: BELT_Y, z: 15.8, yaw: Math.PI / 2, colour: PLUM },
  { kind: 'duffel', x: 12.6, y: BELT_Y, z: 15.8, yaw: 0.05, colour: NAVY },
  /* Beside the landside bench. */
  { kind: 'check', x: 1.0, y: 0, z: 31.2, yaw: 0.3, colour: MUSTARD },
  { kind: 'backpack', x: 5.85, y: 0, z: 31.1, yaw: -0.4, colour: MOSS },
  /* At the recombine bench after the scanner. */
  { kind: 'backpack', x: 22.4, y: 0, z: 21.4, yaw: 1.2, colour: BRICK },
  { kind: 'cabin', x: 22.5, y: 0, z: 23.9, yaw: 1.5, colour: CREAM },
  /* At the gate rows: the bags travellers keep at their feet. */
  { kind: 'cabin', x: 26.7, y: 0, z: 17.75, yaw: 0.2, colour: NAVY },
  { kind: 'backpack', x: 28.4, y: 0, z: 17.8, yaw: -0.3, colour: MUSTARD },
  { kind: 'cabin', x: 31.0, y: 0, z: 17.75, yaw: -0.15, colour: BRICK },
  { kind: 'duffel', x: 35.2, y: 0, z: 17.7, yaw: 0.1, colour: MOSS },
  { kind: 'cabin', x: 38.6, y: 0, z: 17.75, yaw: 0.25, colour: SLATE },
  { kind: 'backpack', x: 27.6, y: 0, z: 20.1, yaw: 0.4, colour: PLUM },
  { kind: 'cabin', x: 32.1, y: 0, z: 20.05, yaw: -0.2, colour: TAN },
  { kind: 'check', x: 35.0, y: 0, z: 20.05, yaw: 0.05, colour: CREAM },
  { kind: 'backpack', x: 39.6, y: 0, z: 20.1, yaw: -0.5, colour: NAVY },
  /* Waiting by the gate desk. */
  { kind: 'cabin', x: 40.2, y: 0, z: 17.6, yaw: 0.6, colour: BRICK },
];
