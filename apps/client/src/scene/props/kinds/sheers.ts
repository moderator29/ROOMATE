/**
 * Curtains from the ceiling to the floor: a fall of linen gathered at each
 * side of the window and a veil across the glass that lets the light through.
 * `width` is the whole run of the track.
 */

import { KIT_COLOURS, type InteriorObjectDef } from '@roomate/content';
import type { Part, Vec3 } from '../shapes.tsx';
import { cloth } from '../softForms.ts';
import { box } from '../shapes.tsx';
import { DEVICE_NODE } from './home.ts';

/** Each gathered fall takes this much of the track, in metres, and one fold this much of the fall. */
const FALL = 0.3;
const FOLD = 0.06;
/** A wide window's veil is left parted this far: the lit windows across the street are for looking at. */
const WIDE = 1.3;
const PARTED = 0.45;
/** As the glass the flat already draws, so the veil is no surface of its own. */
const VEIL_OPACITY = 0.35;

export function sheers({ width, height }: InteriorObjectDef): Part[] {
  const hang = (z: number): readonly Vec3[] => [
    [0, height - 0.02, z],
    [0, 0.012, z],
  ];
  const across = width - FALL;
  const half = (across - PARTED) / 2;
  const veils =
    width < WIDE
      ? [{ x: 0, wide: across }]
      : [-1, 1].map((side) => ({ x: (side * (PARTED + half)) / 2, wide: half }));
  return [
    box(KIT_COLOURS.frame, [0, height - 0.01, 0.01], [width, 0.02, 0.06]),
    ...veils.map(({ x, wide }): Part => ({
      shape: {
        form: 'made',
        geometry: cloth(hang(-0.02), wide, {
          folds: Math.max(1, Math.round(wide / 0.13)),
          depth: 0.012,
          steps: 1,
          oneSided: true,
        }),
      },
      colour: KIT_COLOURS.curtain,
      at: [x, 0, 0],
      surface: 'glass',
      opacity: VEIL_OPACITY,
    })),
    ...[-1, 1].map((side): Part => ({
      shape: {
        form: 'made',
        geometry: cloth(hang(0.02), FALL, {
          folds: Math.round(FALL / FOLD),
          depth: 0.024,
          flare: 1.12,
          steps: 2,
        }),
      },
      colour: KIT_COLOURS.curtain,
      at: [(side * (width - FALL)) / 2, 0, 0],
      node: side < 0 ? DEVICE_NODE.drapeLeft : DEVICE_NODE.drapeRight,
      pivot: [(side * (width - FALL)) / 2, height, 0],
    })),
  ];
}
