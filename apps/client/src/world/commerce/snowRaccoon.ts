/**
 * The raccoon somebody built out of the plaza's snow (`SNOW_RACCOON`): two
 * great balls, ears, a ringed tail, sunglasses, a scarf and a cup from the
 * kiosk, with his sign stuck in the snow before him. Two pieces: the snow of
 * him, and what they dressed him in.
 */

import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three';
import { boxAt, mergeTinted, type Tinted } from './tinted.ts';

const SNOW = '#eef2f6';
const COAL = '#24262b';
const LENS = '#121519';
const GOLD = '#d9a441';
const WOOL = '#c8402f';
const WOOL_DARK = '#8f2b22';
const CARD = '#b98d5e';
const STICK = '#6b4a30';
/** Snow with ash in it, for the rings of his tail and the inside of his ears. */
const GREY = `#${new Color('#c3d0de').multiplyScalar(0.62).getHexString()}`;

const ball = (
  r: number,
  at: readonly [number, number, number],
  squash: readonly [number, number, number] = [1, 1, 1],
  fine = 18,
): BufferGeometry =>
  new SphereGeometry(r, fine, Math.round(fine * 0.66)).scale(...squash).translate(...at);

export function snowRaccoon(): { readonly snow: BufferGeometry; readonly worn: BufferGeometry } {
  const snow: Tinted[] = [
    [ball(0.56, [0, 0.42, 0], [1, 0.9, 1], 22), SNOW],
    [ball(0.45, [0, 1.17, 0.04], [1.14, 0.92, 0.96], 22), SNOW],
    /* A paw laid on his belly, feet stuck out in front, and his muzzle. */
    [ball(0.16, [-0.34, 0.66, 0.36], [1, 0.8, 1], 12), SNOW],
    [ball(0.19, [-0.26, 0.1, 0.5], [0.85, 0.7, 1.25], 12), SNOW],
    [ball(0.19, [0.26, 0.1, 0.5], [0.85, 0.7, 1.25], 12), SNOW],
    [ball(0.17, [0, 1.03, 0.4], [1.15, 0.8, 0.9], 14), SNOW],
  ];
  for (const s of [-1, 1] as const) {
    snow.push([
      new ConeGeometry(0.15, 0.27, 12).rotateZ(-s * 0.32).translate(s * 0.32, 1.6, 0.02),
      SNOW,
    ]);
    snow.push([
      new ConeGeometry(0.085, 0.17, 10).rotateZ(-s * 0.32).translate(s * 0.315, 1.575, 0.075),
      GREY,
    ]);
  }
  /* The tail comes round his side, where it is seen. */
  for (let k = 0; k < 6; k += 1) {
    const turn = -0.5 + k * 0.3;
    snow.push([
      ball(
        0.19 - k * 0.012,
        [Math.cos(turn) * 0.72, 0.17 + k * 0.045, -Math.sin(turn) * 0.62 - 0.02],
        [1, 1, 1],
        12,
      ),
      k % 2 === 0 ? SNOW : GREY,
    ]);
  }

  const worn: Tinted[] = [
    /* The mask of coal dust behind the glasses, and a proper nose. */
    [ball(0.15, [-0.2, 1.21, 0.36], [1.2, 0.72, 0.5], 12), '#565c66'],
    [ball(0.15, [0.2, 1.21, 0.36], [1.2, 0.72, 0.5], 12), '#565c66'],
    [ball(0.06, [0, 1.09, 0.545], [1.15, 0.85, 0.9], 10), COAL],
    /* Sunglasses: two lenses, a gold bridge, an arm down each side. */
    [boxAt([0.27, 0.17, 0.035], [-0.185, 1.235, 0.475]), LENS],
    [boxAt([0.27, 0.17, 0.035], [0.185, 1.235, 0.475]), LENS],
    [boxAt([0.78, 0.028, 0.045], [0, 1.325, 0.475]), GOLD],
    [boxAt([0.03, 0.028, 0.46], [-0.41, 1.325, 0.27]), GOLD],
    [boxAt([0.03, 0.028, 0.46], [0.41, 1.325, 0.27]), GOLD],
    /* The scarf, and its end down his front. */
    [new TorusGeometry(0.37, 0.075, 8, 24).rotateX(Math.PI / 2).translate(0, 0.83, 0.02), WOOL],
    [boxAt([0.15, 0.38, 0.05], [0.22, 0.66, 0.46]), WOOL],
    [boxAt([0.152, 0.05, 0.052], [0.22, 0.56, 0.461]), WOOL_DARK],
    [boxAt([0.152, 0.05, 0.052], [0.22, 0.72, 0.461]), WOOL_DARK],
    /* A stick for an arm, and on the end of it a cup from the kiosk: half full. */
    [new CylinderGeometry(0.022, 0.03, 0.62, 7).rotateZ(-0.95).translate(0.7, 0.86, 0.12), STICK],
    [new CylinderGeometry(0.075, 0.055, 0.17, 14).translate(0.98, 1.1, 0.12), '#fbeef0'],
    [new CylinderGeometry(0.077, 0.068, 0.07, 14).translate(0.98, 1.09, 0.12), '#a3465c'],
    [new CylinderGeometry(0.08, 0.08, 0.02, 14).translate(0.98, 1.19, 0.12), '#7d3346'],
    /* The card his words are on, and the stick it stands on. */
    [boxAt([1.21, 0.35, 0.03], [0, 0.44, 0.755]), CARD],
    [boxAt([0.045, 0.5, 0.03], [0, 0.22, 0.73]), STICK],
    /* What he has saved so far. */
    [new CylinderGeometry(0.15, 0.12, 0.1, 16, 1, true).translate(0.52, 0.07, 0.95), '#3b4a63'],
    [new CylinderGeometry(0.045, 0.045, 0.012, 10).translate(0.5, 0.05, 0.97), GOLD],
    [new CylinderGeometry(0.045, 0.045, 0.012, 10).translate(0.57, 0.056, 0.93), GOLD],
  ];
  return { snow: mergeTinted(snow), worn: mergeTinted(worn) };
}
