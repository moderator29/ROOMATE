/**
 * Somebody's coat, hung by its loop. Cloth pulled down from one point: it
 * drapes over nothing at the shoulders, falls in folds that start at the hook
 * and open towards a hem that is not straight, with its collar stood up at
 * the back and its sleeves hanging flat and creased.
 *
 * Each vertex also carries how deep in a fold it is (in its texture
 * coordinate), so the dips are dark at any size a screen draws it.
 */

import { useMemo } from 'react';
import { Float32BufferAttribute, PlaneGeometry, SphereGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STAGE_HOME } from '@roomate/content';
import { setMaterial } from './moveInMaterial.ts';

const { coat } = STAGE_HOME;

const ease = (from: number, to: number, at: number): number => {
  const x = Math.min(1, Math.max(0, (at - from) / (to - from)));
  return x * x * (3 - 2 * x);
};

/** A sheet of cloth from a rule: where each point of it goes, and how lit it is. */
function cloth(
  across: number,
  down: number,
  rule: (side: number, fall: number) => readonly [number, number, number, number],
): BufferGeometry {
  const sheet = new PlaneGeometry(1, 1, across, down);
  const at = sheet.getAttribute('position');
  const points: number[] = [];
  const shade: number[] = [];
  for (let i = 0; i < at.count; i += 1) {
    const [x, y, z, light] = rule(at.getX(i) * 2, 0.5 - at.getY(i));
    points.push(x, y, z);
    shade.push(light, 0);
  }
  sheet.setAttribute('position', new Float32BufferAttribute(points, 3));
  sheet.setAttribute('uv', new Float32BufferAttribute(shade, 2));
  sheet.computeVertexNormals();
  return sheet;
}

/** How far a fold stands out here, -1 to 1: five of them, no two alike, fanning from the hook. */
function foldAt(side: number, fall: number): number {
  const lean = side + 0.16 * Math.sin(fall * 2.4 + 0.6);
  return (
    Math.sin(lean * 7.4 + 0.7) * 0.62 +
    Math.sin(lean * 13.1 - 1.2 + fall * 1.3) * 0.28 * ease(0.25, 0.9, fall) +
    Math.sin(lean * 3.1 + fall * 5) * 0.2
  );
}

const body = (): BufferGeometry =>
  cloth(56, 36, (side, fall) => {
    /* Hung by the neck: steep at the shoulders, in at the waist, out at the hem. */
    const half =
      0.03 +
      0.105 * ease(0.02, 0.2, fall) -
      0.014 * ease(0.2, 0.5, fall) +
      0.062 * ease(0.45, 1, fall);
    const round = Math.sqrt(Math.max(0, 1 - side * side * 0.96));
    const fold = foldAt(side, fall);
    const deep = 0.006 + 0.024 * ease(0.08, 0.95, fall);
    /* The front edge laps over, off centre, and swings away from it at the hem. */
    const lap = side - 0.14 - 0.1 * ease(0.55, 1, fall);
    const over = 0.016 * ease(-0.02, 0.03, lap);
    const hem = 0.022 * Math.sin(side * 5.2 + 0.4) + 0.012 * fold;
    const pull = 0.03 * side * side * (1 - ease(0, 0.3, fall));
    const light =
      0.62 + 0.42 * fold - 0.75 * Math.exp(-(((lap + 0.03) / 0.045) ** 2)) - 0.25 * side ** 6;
    return [
      side * half * (1 + 0.05 * fold * fall),
      -fall * coat.length - pull - hem * ease(0.75, 1, fall),
      0.014 + round * (0.05 + 0.03 * fall) + (fold * deep + over) * round,
      Math.min(1, Math.max(0, light)),
    ];
  });

const sleeve = (hand: 1 | -1): BufferGeometry =>
  cloth(14, 30, (side, fall) => {
    /* It leaves the shoulder, falls almost straight, and folds in a little at the elbow. */
    const middle =
      hand * (0.088 + 0.062 * ease(0, 0.28, fall) + 0.012 * Math.sin(fall * 4.4 + hand));
    const half = 0.034 + 0.012 * ease(0.1, 0.4, fall) - 0.004 * ease(0.7, 1, fall);
    const round = Math.sqrt(Math.max(0, 1 - side * side * 0.98));
    /* Creases bunch at the elbow and run slantwise. */
    const crease =
      Math.sin((fall * 34 + side * 2.2 * hand) * (0.8 + 0.2 * hand)) *
      Math.exp(-(((fall - 0.5) / 0.17) ** 2));
    const long = Math.sin(side * 5 + 0.5 * hand) * 0.5;
    const cuff = ease(0.93, 0.95, fall) * 0.004;
    return [
      middle + side * (half + cuff),
      -0.045 - fall * coat.length * 0.74,
      0.028 + round * (0.036 + cuff) + crease * 0.006 * round,
      Math.min(
        1,
        Math.max(
          0,
          0.56 +
            0.22 * long +
            0.34 * crease +
            0.2 * round -
            0.4 * side ** 6 -
            ease(0.915, 0.93, fall) * ease(0.95, 0.935, fall) * 0.6,
        ),
      ),
    ];
  });

/** The collar: stood up round the back of the neck and turned over at the front, both sides. */
const collar = (hand: 1 | -1): BufferGeometry =>
  cloth(10, 10, (side, fall) => {
    const along = (side + 1) / 2;
    const x = hand * (0.004 + along * 0.075);
    const drop = 0.028 + along * 0.052 + fall * (0.05 + 0.03 * along);
    return [
      x + hand * fall * 0.018,
      -drop + 0.034,
      0.062 + 0.02 * Math.sin(fall * Math.PI) + 0.018 * (1 - along),
      Math.min(1, 0.95 - 0.55 * Math.exp(-((fall / 0.14) ** 2)) - 0.2 * along),
    ];
  });

export function MoveInCoat(): React.JSX.Element {
  const parts = useMemo(
    () => mergeGeometries([body(), sleeve(1), sleeve(-1), collar(1), collar(-1)]),
    [],
  );
  const buttons = useMemo(
    () =>
      mergeGeometries(
        [0.3, 0.47, 0.64].map((fall) =>
          new SphereGeometry(0.0085, 10, 8)
            .scale(1, 1, 0.5)
            .translate(0.036, -fall * coat.length, 0.1),
        ),
      ),
    [],
  );
  const materials = useMemo(
    () => ({
      cloth: setMaterial({ surface: 'cloth', colour: coat.colour, twoSided: true }),
      button: setMaterial({ colour: coat.button }),
    }),
    [],
  );
  return (
    <group position={coat.at} rotation={[0, 0.06, 0.025]}>
      <mesh geometry={parts} material={materials.cloth} receiveShadow />
      <mesh geometry={buttons} material={materials.button} />
    </group>
  );
}
