/**
 * Two raccoons doing something together: which duet, where each stands,
 * which way each faces, and what each is doing at a given second.
 *
 * Pure and seeded. The client stages it (`apps/client/src/scene/duet/`);
 * the tuning is `DUETS` and `DUET_FOR_TONE` in `packages/content`.
 */

import {
  DUETS,
  DUET_FOR_TONE,
  type DuetKind,
  type DuetPart,
  type PairApproachId,
  type ResponseTone,
} from '@roomate/content';
import { pick, type RngState } from '../core/rng.js';

export interface DuetSpot {
  readonly x: number;
  readonly z: number;
  /** Heading in radians, the movement convention: x grows with sin, z with cos. */
  readonly facing: number;
}

export interface DuetPlan {
  readonly kind: DuetKind;
  readonly lead: DuetSpot;
  readonly other: DuetSpot;
}

/**
 * Where the two stand: on the line between them, about its middle, the
 * duet's spacing apart and facing each other. Two raccoons standing on the
 * same spot are split along the lead's own heading.
 */
export function planDuet(
  kind: DuetKind,
  lead: { readonly x: number; readonly z: number; readonly facing: number },
  other: { readonly x: number; readonly z: number },
): DuetPlan {
  const dx = other.x - lead.x;
  const dz = other.z - lead.z;
  const apart = Math.hypot(dx, dz);
  const ux = apart > 1e-6 ? dx / apart : Math.sin(lead.facing);
  const uz = apart > 1e-6 ? dz / apart : Math.cos(lead.facing);
  const midX = (lead.x + other.x) / 2;
  const midZ = (lead.z + other.z) / 2;
  const half = DUETS[kind].spacingM / 2;
  const towards = Math.atan2(ux, uz);
  return {
    kind,
    lead: { x: midX - ux * half, z: midZ - uz * half, facing: towards },
    other: { x: midX + ux * half, z: midZ + uz * half, facing: towards + Math.PI },
  };
}

export interface DuetMoment {
  readonly lead: DuetPart;
  readonly other: DuetPart;
  /** Index of the beat playing, so a caller can tell when it changes. */
  readonly beat: number;
  readonly done: boolean;
}

/** What each of the two is doing `seconds` into the duet. */
export function duetAt(kind: DuetKind, seconds: number): DuetMoment {
  const def = DUETS[kind];
  let beat = 0;
  for (let i = 0; i < def.beats.length; i += 1) {
    if (seconds >= (def.beats[i]?.at ?? Infinity)) beat = i;
  }
  const now = def.beats[beat];
  const idle: DuetPart = { clip: null, expression: null };
  return {
    lead: now?.lead ?? idle,
    other: now?.other ?? idle,
    beat,
    done: seconds >= def.seconds,
  };
}

/** The duet a pair interaction plays, from what was tried and how it landed. */
export function chooseDuet(
  rng: RngState,
  approach: PairApproachId,
  tone: ResponseTone,
): { readonly state: RngState; readonly value: DuetKind } {
  const options = DUET_FOR_TONE[approach][tone];
  const roll = pick(rng, options);
  return { state: roll.state, value: roll.value ?? 'chat' };
}
