/**
 * The street bench's shape, cut for a raccoon: his knee is under 0.35 m off
 * the floor, so the seat is 0.30 m up and shallow enough that his feet come
 * down in front of it (`docs/DECISIONS.md`, "The world is cut for raccoons").
 *
 * Shapes only, in the bench's own metres: x along the kerb, y up, and the
 * back on +z, towards the road, so a sitter looks at the shops.
 */

import { STREET_KIT } from '@roomate/content';

/** A seat or back slat's section, metres: how thick, and how wide. */
export const BENCH_SLAT = { thick: 0.035, wide: 0.1 } as const;

export interface BenchPiece {
  readonly role: 'seat' | 'back' | 'arm' | 'frame';
  readonly at: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  /** Leaning about x, radians. */
  readonly tilt: number;
}

export function benchPieces(): readonly BenchPiece[] {
  const { length, depth, seatY, armY } = STREET_KIT.bench;
  const { thick, wide } = BENCH_SLAT;
  const front = -depth / 2;
  const rear = depth / 2;
  const out: BenchPiece[] = [];
  /* Slats with gaps between them, dished in the middle of the seat. */
  for (let k = 0; k < 3; k += 1) {
    const y = seatY - thick / 2 - (k === 1 ? 0.01 : 0);
    const z = front + wide / 2 + 0.01 + k * 0.12;
    out.push({ role: 'seat', at: [0, y, z], size: [length, thick, wide], tilt: 0 });
  }
  for (let k = 0; k < 3; k += 1) {
    out.push({
      role: 'back',
      at: [0, seatY + 0.1 + k * 0.115, rear - 0.03 + k * 0.02],
      size: [length, thick, wide],
      tilt: Math.PI / 2 - 0.18,
    });
  }
  /* Two cast ends: legs, a rail under the seat, an arm on its post, and the upright. */
  for (const side of [-1, 1] as const) {
    const x = side * (length / 2 - 0.12);
    const iron = (
      role: 'arm' | 'frame',
      y: number,
      z: number,
      h: number,
      d: number,
      tilt = 0,
    ): void => {
      out.push({ role, at: [x, y, z], size: [0.05, h, d], tilt });
    };
    iron('frame', seatY / 2, front + 0.06, seatY - 0.02, 0.05, 0.08);
    iron('frame', seatY / 2, rear - 0.05, seatY - 0.02, 0.05, -0.12);
    iron('frame', seatY - thick - 0.02, 0, 0.04, depth - 0.04);
    iron('frame', seatY + 0.17, rear, 0.4, 0.045, 0.18);
    iron('arm', armY - 0.0175, -0.01, 0.035, depth - 0.06);
    iron('frame', (seatY + armY) / 2, front + 0.07, armY - seatY, 0.04);
  }
  return out;
}

/** What the snow leaves on it: a line along each seat slat and along the top of the back. */
export function benchSnow(): readonly Pick<BenchPiece, 'at' | 'size'>[] {
  const { thick, wide } = BENCH_SLAT;
  const deep = 0.014;
  const slats = benchPieces().filter(({ role }) => role === 'seat' || role === 'back');
  const top = Math.max(...slats.map(({ at }) => at[1]));
  return slats
    .filter(({ role, at }) => role === 'seat' || at[1] === top)
    .map(({ role, at: [x, y, z], size: [length] }) => {
      /* A back slat stands on its long edge. */
      const [tall, across] = role === 'seat' ? [thick, wide * 0.84] : [wide, thick];
      return { at: [x, y + tall / 2 + deep / 2 - 0.004, z], size: [length - 0.03, deep, across] };
    });
}
