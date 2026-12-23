/**
 * Strings of warm bulbs hung across the street (`FESTOONS`): one instanced
 * call for the bulbs and one for the wires, whatever the number of runs.
 * The bulbs burn softly by day and come up with the lamps, so the street
 * at dusk has light overhead as well as at the kerb.
 */

import { useEffect, useMemo } from 'react';
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  MeshBasicMaterial,
} from 'three';
import { FESTOONS, type FestoonRun } from '@roomate/content';

/** A point on a run, `t` from 0 to 1: a straight line dropped by a parabola for the sag. */
export function festoonPoint(run: FestoonRun, t: number): readonly [number, number, number] {
  const x = run.from[0] + (run.to[0] - run.from[0]) * t;
  const z = run.from[1] + (run.to[1] - run.from[1]) * t;
  const [first, last] = run.high ?? [FESTOONS.height, FESTOONS.height];
  const y = first + (last - first) * t - (run.sag ?? FESTOONS.sag) * 4 * t * (1 - t);
  return [x, y, z];
}

/** Every bulb's place, all runs together. */
export function festoonBulbs(
  runs: readonly FestoonRun[] = FESTOONS.runs,
): readonly (readonly [number, number, number])[] {
  const out: (readonly [number, number, number])[] = [];
  for (const run of runs) {
    const length = Math.hypot(run.to[0] - run.from[0], run.to[1] - run.from[1]);
    const count = Math.max(2, Math.round(length / FESTOONS.spacing));
    for (let i = 1; i < count; i += 1) out.push(festoonPoint(run, i / count));
  }
  return out;
}

/** How many straight pieces draw one sagging wire. */
const WIRE_PIECES = 16;

export function Festoons({
  night,
  runs = FESTOONS.runs,
}: {
  readonly night: number;
  /** The Row's own, unless a place strings up others. */
  readonly runs?: readonly FestoonRun[];
}): React.JSX.Element {
  const made = useMemo(() => {
    const bulbs = festoonBulbs(runs);
    const material = new MeshBasicMaterial({ color: new Color(FESTOONS.bulb) });
    /* Lights, not surfaces: snow does not lie on a lit bulb. */
    material.userData.roomateSnow = true;
    const mesh = new InstancedMesh(
      /* Unlit, so only its outline shows, and that is a few pixels across. */
      new IcosahedronGeometry(FESTOONS.bulbM, 0),
      material,
      bulbs.length,
    );
    const m = new Matrix4();
    bulbs.forEach(([x, y, z], i) => mesh.setMatrixAt(i, m.makeTranslation(x, y - 0.08, z)));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.userData.roomateNoSnow = true;
    const points: number[] = [];
    for (const run of runs) {
      for (let i = 0; i < WIRE_PIECES; i += 1) {
        points.push(
          ...festoonPoint(run, i / WIRE_PIECES),
          ...festoonPoint(run, (i + 1) / WIRE_PIECES),
        );
      }
    }
    const wireGeometry = new BufferGeometry();
    wireGeometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    const wire = new LineSegments(
      wireGeometry,
      new LineBasicMaterial({ color: new Color(FESTOONS.wire) }),
    );
    return { mesh, material, wire };
  }, [runs]);
  const lit = Math.min(1, Math.max(0, night));
  made.material.color
    .set(FESTOONS.bulb)
    .multiplyScalar(FESTOONS.byDay + (FESTOONS.atNight - FESTOONS.byDay) * lit);
  useEffect(
    () => () => {
      made.mesh.geometry.dispose();
      made.material.dispose();
      made.wire.geometry.dispose();
      made.wire.material.dispose();
    },
    [made],
  );
  return (
    <>
      <primitive object={made.mesh} />
      <primitive object={made.wire} />
    </>
  );
}
