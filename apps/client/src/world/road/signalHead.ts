/**
 * The shapes a traffic signal is made of (`TrafficSignals.tsx` stands them):
 * a rounded housing with a door seam down its back, a dark face, a hood over
 * each lens, the push button on the pole. The first signals were one black
 * box in front of a wider black plate, and from the pavement, where a player
 * sees the back and the side of most of them, that was a slab in the sky
 * (founder's still, 22 December).
 *
 * Local metres: x out of the face, y up, z across it.
 */

import { BoxGeometry, type BufferGeometry, CylinderGeometry, Matrix4 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SIGNAL_HARDWARE as HW } from '@roomate/content';

export interface HeadPiece {
  readonly geometry: BufferGeometry;
  /** Its outline, for a few strides off. */
  readonly plain: BufferGeometry;
  /** Too small to be seen down the street. */
  readonly small?: true;
  readonly colour: string;
}

/** Both sides of an open shell, so a hood is dark inside and never see-through. */
function twoSided(shell: BufferGeometry): readonly BufferGeometry[] {
  const inner = shell.clone();
  const index = inner.getIndex();
  if (index !== null) {
    for (let i = 0; i < index.count; i += 3) {
      const b = index.getX(i + 1);
      index.setX(i + 1, index.getX(i + 2));
      index.setX(i + 2, b);
    }
    const normal = inner.getAttribute('normal');
    for (let i = 0; i < normal.count; i += 1)
      normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  }
  return [shell, inner];
}

/** A hood over a lens: most of a tube, open underneath, reaching `reach` out of the face. */
function hood(radius: number, reach: number, rise: number, from: number): readonly HeadPiece[] {
  const span = HW.hood.wrap * Math.PI * 2;
  const tube = (sides: number): readonly BufferGeometry[] => {
    const made = new CylinderGeometry(
      radius * 1.06,
      radius,
      reach,
      sides,
      1,
      true,
      -Math.PI / 2 - span / 2,
      span,
    );
    /* The tube's axis turned to point out of the face, its middle at the top. */
    made.rotateZ(-Math.PI / 2);
    made.translate(from + reach / 2, rise, 0);
    return twoSided(made);
  };
  const plain = tube(6);
  return tube(12).map((geometry, i) => ({
    geometry,
    plain: plain[i] ?? geometry,
    colour: HW.paint.face,
  }));
}

const box = (
  w: number,
  h: number,
  d: number,
  round: number,
  at: Matrix4,
): Pick<HeadPiece, 'geometry' | 'plain'> => ({
  geometry: new RoundedBoxGeometry(w, h, d, 1, round).applyMatrix4(at),
  plain: new BoxGeometry(w, h, d).applyMatrix4(at),
});

const move = (x: number, y: number, z = 0): Matrix4 => new Matrix4().makeTranslation(x, y, z);

/** The three-lens head, about its own middle. */
export function trafficHeadPieces(): readonly HeadPiece[] {
  const { depth, height, width } = HW.head;
  const pieces: HeadPiece[] = [
    { ...box(depth, height, width, 0.06, move(0, 0)), colour: HW.paint.housing },
    {
      ...box(0.03, height - 0.08, width - 0.06, 0.012, move(depth / 2 - 0.006, 0)),
      colour: HW.paint.face,
    },
    /* Two seams where the three sections bolt together. */
    ...[-0.5, 0.5].map((k) => ({
      ...box(depth + 0.012, 0.016, width + 0.012, 0.006, move(0, k * HW.lens.step)),
      small: true as const,
      colour: HW.paint.face,
    })),
  ];
  for (let k = -1; k <= 1; k += 1) {
    pieces.push(...hood(HW.lens.radius + 0.018, HW.hood.reach, k * HW.lens.step, depth / 2));
  }
  return pieces;
}

/** The walking-figure head, about its own middle. */
export function walkHeadPieces(): readonly HeadPiece[] {
  const { depth, height, width } = HW.walkHead;
  return [
    { ...box(depth, height, width, 0.045, move(0, 0)), colour: HW.paint.housing },
    {
      ...box(0.02, height - 0.05, width - 0.05, 0.009, move(depth / 2 - 0.007, 0)),
      colour: HW.paint.face,
    },
    /* One flat peak over the pair of figures. */
    {
      ...box(0.1, 0.016, width, 0.006, move(depth / 2 + 0.05, height / 2 - 0.02)),
      small: true,
      colour: HW.paint.face,
    },
  ];
}

/** The box a raccoon presses to cross, on the pole at paw height, facing the pavement. */
export function buttonPieces(): readonly HeadPiece[] {
  const cap = new CylinderGeometry(0.028, 0.028, 0.02, 10);
  cap.rotateZ(-Math.PI / 2);
  cap.translate(0.075, -0.045, 0);
  return [
    { ...box(0.1, 0.24, 0.13, 0.025, move(0.02, 0)), small: true, colour: HW.paint.button },
    { geometry: cap, plain: cap, small: true, colour: HW.paint.face },
  ];
}
