/**
 * The coat on the hook. Cloth, not a box: a shell that hangs from one point,
 * falls in folds and opens at the hem, with two sleeves beside it.
 */

import { useMemo } from 'react';
import {
  CatmullRomCurve3,
  Float32BufferAttribute,
  PlaneGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STAGE_HOME } from '@roomate/content';
import { setMaterial } from './moveInMaterial.ts';

const { coat } = STAGE_HOME;

const ease = (from: number, to: number, at: number): number => {
  const x = Math.min(1, Math.max(0, (at - from) / (to - from)));
  return x * x * (3 - 2 * x);
};

/** The body: a sheet wrapped over a hidden shoulder, folds deepening to the hem. */
function body(): BufferGeometry {
  const sheet = new PlaneGeometry(1, 1, 40, 28);
  const at = sheet.getAttribute('position');
  const points: number[] = [];
  for (let i = 0; i < at.count; i += 1) {
    const side = at.getX(i) * 2;
    const down = 0.5 - at.getY(i);
    // Hung by its collar the shoulders slope away, then it falls nearly straight.
    const half = 0.035 + 0.115 * ease(0, 0.24, down) + 0.045 * ease(0.3, 1, down);
    const round = Math.sqrt(Math.max(0, 1 - side * side));
    const fold = Math.sin(side * 8.2 + down * 1.6) * 0.016 + Math.sin(side * 15 + 1.1) * 0.006;
    // One front laid over the other, down the middle.
    const lap = 0.012 * ease(-0.02, 0.05, side - 0.12);
    points.push(
      side * half,
      -down * coat.length,
      0.012 + round * (0.05 + 0.045 * down) + (fold * ease(0.1, 0.8, down) + lap) * round,
    );
  }
  sheet.setAttribute('position', new Float32BufferAttribute(points, 3));
  sheet.computeVertexNormals();
  return sheet;
}

function sleeve(side: 1 | -1): BufferGeometry {
  const line = new CatmullRomCurve3([
    new Vector3(side * 0.085, -0.05, 0.045),
    new Vector3(side * 0.16, -0.16, 0.055),
    new Vector3(side * 0.19, -0.34, 0.05),
    new Vector3(side * 0.185, -coat.length * 0.74, 0.062),
  ]);
  return new TubeGeometry(line, 18, 0.043, 12);
}

export function MoveInCoat(): React.JSX.Element {
  const cloth = useMemo(
    () => mergeGeometries([body(), sleeve(1), sleeve(-1)].map((part) => part.toNonIndexed())),
    [],
  );
  const material = useMemo(() => setMaterial({ surface: 'cloth', colour: coat.colour }), []);
  return <mesh geometry={cloth} material={material} position={coat.at} receiveShadow />;
}
