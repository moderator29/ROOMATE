/**
 * Pigeons on the square (`STREET_MOTION.birds`): what each bird is doing,
 * worked out on the CPU for a few dozen birds a frame. They peck about
 * their flock's spot; when someone walks within `startleM` the whole flock
 * lifts off together, climbs away from them, circles, and comes back down
 * once the square is clear. Pure and seeded by the flock's spot, so it is
 * tested without a renderer (`pigeons.test.ts`); `Pigeons.tsx` draws it.
 */

import { STREET_MOTION } from '@roomate/content';
import type { SquareRecord } from '@roomate/world';
import { stableRoll } from './stableRoll.ts';

const P = STREET_MOTION.birds;

export interface Bird {
  /** Where it pecks, its flock's spot plus its own spread. */
  readonly homeX: number;
  readonly homeZ: number;
  x: number;
  y: number;
  z: number;
  /** Radians about Y; 0 faces +Z. */
  heading: number;
  /** Head down, 0 to 1, for a peck. */
  peck: number;
  /** How much the wings are out and beating, 0 to 1. */
  flap: number;
  readonly phase: number;
  readonly peckHz: number;
  readonly colour: string;
}

export interface Flock {
  readonly x: number;
  readonly z: number;
  readonly birds: Bird[];
  /** 'ground' pecking; 'up' flying, with the seconds left aloft. */
  mode: 'ground' | 'up';
  upLeft: number;
  /** Where around its spot the flock is in its circle, radians. */
  circle: number;
  readonly upFor: number;
}

/** A building's footprint as far as a flock is concerned: a square round it, with room to spare. */
export interface Footprint {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

function clearOf(x: number, z: number, buildings: readonly Footprint[]): boolean {
  return buildings.every((b) => {
    const reach = Math.max(b.width, b.depth) / 2 + P.spreadM + 1.5;
    return Math.abs(x - b.x) > reach || Math.abs(z - b.z) > reach;
  });
}

/**
 * The flocks of a square: `flocks` spots in a ring round the middle, clear
 * of the fountain in the middle and of any building standing on the square
 * (a spot that lands on one is turned on round the ring until it is clear).
 */
export function squareFlocks(
  square: SquareRecord | null,
  buildings: readonly Footprint[] = [],
): Flock[] {
  if (square === null) return [];
  /* A square's x and z are its corner; the flocks ring its middle. */
  const middleX = square.x + square.width / 2;
  const middleZ = square.z + square.depth / 2;
  const ring = Math.min(square.width, square.depth) * 0.32;
  const out: Flock[] = [];
  for (let f = 0; f < P.flocks; f += 1) {
    const key = `${square.id}:flock${f}`;
    let angle = (f / P.flocks) * Math.PI * 2 + stableRoll(key) * 1.2;
    for (let turn = 0; turn < 24; turn += 1) {
      if (clearOf(middleX + Math.sin(angle) * ring, middleZ + Math.cos(angle) * ring, buildings)) {
        break;
      }
      angle += Math.PI / 12;
    }
    const x = middleX + Math.sin(angle) * ring;
    const z = middleZ + Math.cos(angle) * ring;
    const count = Math.round(
      P.perFlock[0] + (P.perFlock[1] - P.perFlock[0]) * stableRoll(`${key}:n`),
    );
    const birds: Bird[] = [];
    for (let b = 0; b < count; b += 1) {
      const bird = `${key}:${b}`;
      const spread = Math.sqrt(stableRoll(`${bird}:r`)) * P.spreadM;
      const turn = stableRoll(`${bird}:a`) * Math.PI * 2;
      const homeX = x + Math.sin(turn) * spread;
      const homeZ = z + Math.cos(turn) * spread;
      birds.push({
        homeX,
        homeZ,
        x: homeX,
        y: 0,
        z: homeZ,
        heading: stableRoll(`${bird}:h`) * Math.PI * 2,
        peck: 0,
        flap: 0,
        phase: stableRoll(`${bird}:p`) * Math.PI * 2,
        peckHz: P.peckHz[0] + (P.peckHz[1] - P.peckHz[0]) * stableRoll(`${bird}:hz`),
        colour:
          P.colours[Math.floor(stableRoll(`${bird}:c`) * P.colours.length) % P.colours.length] ??
          P.colours[0],
      });
    }
    out.push({
      x,
      z,
      birds,
      mode: 'ground',
      upLeft: 0,
      circle: angle,
      upFor: P.upS[0] + (P.upS[1] - P.upS[0]) * stableRoll(`${key}:up`),
    });
  }
  return out;
}

/** Turns `from` towards `to` by at most `step` radians. */
function turnTowards(from: number, to: number, step: number): number {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + Math.max(-step, Math.min(step, delta));
}

/**
 * One frame for every flock. `seconds` is the street's running clock (it
 * drives the pecking rhythm), `delta` the frame's length, `near` the people
 * who can startle a flock.
 */
export function stepFlocks(
  flocks: readonly Flock[],
  near: readonly { readonly x: number; readonly z: number }[],
  seconds: number,
  delta: number,
): void {
  const dt = Math.min(delta, 0.1);
  for (const flock of flocks) {
    const closest = near.reduce(
      (best, who) => Math.min(best, Math.hypot(who.x - flock.x, who.z - flock.z)),
      Number.POSITIVE_INFINITY,
    );
    const crowded = closest < P.startleM + P.spreadM;
    if (flock.mode === 'ground' && crowded) {
      flock.mode = 'up';
      flock.upLeft = flock.upFor;
    } else if (flock.mode === 'up') {
      flock.upLeft -= dt;
      /* Down again only when nobody is still standing in the flock's spot. */
      if (flock.upLeft <= 0 && !crowded) flock.mode = 'ground';
    }
    flock.circle += dt * (P.flyMps / P.circleM) * (flock.mode === 'up' ? 1 : 0);

    flock.birds.forEach((bird, i) => {
      const lag = i * 0.37;
      if (flock.mode === 'up') {
        /* Each bird keeps its own place in the circle, a little apart. */
        const angle = flock.circle + i * 0.45;
        const radius = P.circleM * (0.8 + 0.2 * Math.sin(bird.phase));
        const tx = flock.x + Math.sin(angle) * radius;
        const tz = flock.z + Math.cos(angle) * radius;
        const ty = P.circleM * 0.9 + Math.sin(seconds * 0.6 + bird.phase) * 0.8;
        const dx = tx - bird.x;
        const dz = tz - bird.z;
        const far = Math.hypot(dx, dz);
        const go = Math.min(far, P.flyMps * dt * 1.4);
        if (far > 1e-4) {
          bird.x += (dx / far) * go;
          bird.z += (dz / far) * go;
          bird.heading = turnTowards(bird.heading, Math.atan2(dx, dz), dt * 6);
        }
        bird.y = Math.min(ty, bird.y + P.climbMps * dt * (1 + lag * 0.2));
        bird.flap = Math.min(1, bird.flap + dt * 6);
        bird.peck = 0;
        return;
      }
      /* Landing, or on the ground: glide home, then peck about. */
      const dx = bird.homeX - bird.x;
      const dz = bird.homeZ - bird.z;
      const far = Math.hypot(dx, dz);
      if (bird.y > 0.001 || far > 0.05) {
        const go = Math.min(far, P.flyMps * 0.7 * dt);
        if (far > 1e-4) {
          bird.x += (dx / far) * go;
          bird.z += (dz / far) * go;
          bird.heading = turnTowards(bird.heading, Math.atan2(dx, dz), dt * 5);
        }
        /* Come down no steeper than the glide home allows. */
        const glide = far > 0.05 ? Math.max(0, bird.y - P.climbMps * 0.8 * dt) : 0;
        bird.y = far < 1.5 ? Math.min(glide, far * 1.2) : glide;
        bird.flap = bird.y > 0.05 ? Math.max(0.5, bird.flap - dt) : Math.max(0, bird.flap - dt * 4);
        bird.peck = 0;
        return;
      }
      bird.y = 0;
      bird.flap = Math.max(0, bird.flap - dt * 4);
      /* A peck is a quick dip on the beat; between them it looks about. */
      const beat = Math.sin(seconds * bird.peckHz * Math.PI * 2 + bird.phase);
      bird.peck = beat > 0.75 ? (beat - 0.75) * 4 : 0;
      bird.heading += Math.sin(seconds * 0.3 + bird.phase * 3) * dt * 0.6;
    });
  }
}
