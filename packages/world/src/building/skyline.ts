/**
 * Tower stand-ins for the skyline band (DECISIONS R-30): the city beyond
 * the streamed districts, from about 260 m to 1,500 m out.
 *
 * Each stand-in is one or two far-family boxes with the window grid drawn on
 * by the shader, a coping, and sometimes a mast or a set-back crown, so the
 * band is a single draw call and a few thousand triangles for a whole
 * horizon of towers. Heights are graded the way `docs/research/city-scale.md`
 * reads the reference: mid-rise slabs in front, a few tall towers breaking
 * the line, the tallest never in the middle.
 *
 * Lane 2 sets the band's radii and where it is dense; this only grows it.
 */

import { SKYLINE_BAND, FINISHES } from '@roomate/content';
import { createRng, nextRandom, seedFromString, type RngState } from '@roomate/sim';
import { PartSink } from './sink.js';
import type { KitParts } from './types.js';

export interface SkylineRing {
  /** The middle of the city, metres. */
  readonly x: number;
  readonly z: number;
  readonly inner: number;
  readonly outer: number;
  readonly count: number;
  readonly seed: string;
}

const TINTS = [
  FINISHES['stone-pale'].tint,
  FINISHES['concrete-grey'].tint,
  FINISHES['metal-graphite'].tint,
  FINISHES['cladding-sand'].tint,
  FINISHES['concrete-pale'].tint,
] as const;

export function skylineStandIns(ring: SkylineRing): KitParts {
  const sink = new PartSink();
  let rng: RngState = createRng(seedFromString(ring.seed));
  const roll = (): number => {
    const next = nextRandom(rng);
    rng = next.state;
    return next.value;
  };
  for (let i = 0; i < ring.count; i += 1) {
    const angle = (i / ring.count) * Math.PI * 2 + roll() * 0.25;
    const radius = ring.inner + (ring.outer - ring.inner) * Math.sqrt(roll());
    const cx = ring.x + Math.sin(angle) * radius;
    const cz = ring.z + Math.cos(angle) * radius;
    /* Most are mid-rise; one in five is a tower, one in twelve a tall one. */
    const kind = roll();
    const height =
      kind < SKYLINE_BAND.tallShare
        ? SKYLINE_BAND.tallMin + roll() * (SKYLINE_BAND.tallMax - SKYLINE_BAND.tallMin)
        : kind < SKYLINE_BAND.tallShare + SKYLINE_BAND.towerShare
          ? SKYLINE_BAND.towerMin + roll() * (SKYLINE_BAND.tallMin - SKYLINE_BAND.towerMin)
          : SKYLINE_BAND.slabMin + roll() * (SKYLINE_BAND.towerMin - SKYLINE_BAND.slabMin);
    const tall = height > SKYLINE_BAND.towerMin;
    const width = tall ? 24 + roll() * 16 : 18 + roll() * 30;
    const depth = tall ? 24 + roll() * 16 : 14 + roll() * 12;
    const glassy = tall && roll() < 0.6;
    const tint = glassy
      ? FINISHES['glass-far'].tint
      : (TINTS[Math.floor(roll() * TINTS.length)] ?? TINTS[0]);
    const storey = glassy ? 3.5 : 3.0;
    const grid = {
      bay: glassy ? 1.5 : 2.4 + roll(),
      storey,
      glass: glassy ? 0.9 : 0.45 + roll() * 0.25,
      base: 4.5,
    };
    sink.farBox(
      tint,
      cx - width / 2,
      cx + width / 2,
      0,
      height,
      cz - depth / 2,
      cz + depth / 2,
      grid,
    );
    sink.span(
      'metal-graphite',
      cx - width / 2,
      cx + width / 2,
      height,
      height + 1.2,
      cz - depth / 2,
      cz + depth / 2,
    );
    if (tall && roll() < 0.6) {
      /* A set-back crown. */
      const crown = height * (0.06 + roll() * 0.08);
      sink.farBox(
        tint,
        cx - width * 0.35,
        cx + width * 0.35,
        height,
        height + crown,
        cz - depth * 0.35,
        cz + depth * 0.35,
        { ...grid, base: height },
      );
      if (roll() < 0.5) sink.cylinder('steel', cx, height + crown + 6, cz, 0.4, 12);
    } else if (roll() < 0.5) {
      sink.span('concrete-pale', cx - 2, cx + 2, height, height + 3.4, cz - 2, cz + 2);
    }
  }
  return { boxes: sink.boxes, cylinders: sink.cylinders, blobs: sink.blobs, quads: sink.quads };
}
