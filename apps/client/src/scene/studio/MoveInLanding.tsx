/**
 * What is through the front door: the landing, with its globe lit and the
 * stairs going up. Real steps with a real rail, so it has depth from any
 * angle a screen looks in at, and nothing on it is painted on a card.
 */

import { useMemo } from 'react';
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  Shape,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STAGE_HOME } from '@roomate/content';
import { LampGlow } from './MoveInAlive.tsx';
import { setMaterial } from './moveInMaterial.ts';

const { landing, stair, wall } = STAGE_HOME;

type At = readonly [number, number, number];

function box(size: At, at: At): BufferGeometry {
  return new BoxGeometry(...size).applyMatrix4(new Matrix4().makeTranslation(...at));
}

type Part = 'risers' | 'treads' | 'runner' | 'edging' | 'string' | 'posts' | 'rail';

/**
 * The closed flight, a mesh for each paint. Every step is a solid riser with a
 * nosed tread on it, the runner is carried over both, and the open side is
 * shut by a string: the sloped board the balusters stand on.
 */
function flight(): Readonly<Record<Part, BufferGeometry>> {
  const risers: BufferGeometry[] = [];
  const treads: BufferGeometry[] = [];
  const runner: BufferGeometry[] = [];
  const edging: BufferGeometry[] = [];
  const posts: BufferGeometry[] = [];
  const middle = stair.left + stair.width / 2;
  const nosing = 0.022;
  const slope = stair.rise / stair.going;
  for (let step = 0; step < stair.steps; step += 1) {
    const front = stair.z - step * stair.going;
    const top = (step + 1) * stair.rise;
    risers.push(
      box([stair.width, top, stair.going], [middle, top / 2 - 0.012, front - stair.going / 2]),
    );
    treads.push(
      box(
        [stair.width, 0.024, stair.going + nosing],
        [middle, top, front - stair.going / 2 + nosing / 2],
      ),
    );
    /* The runner and its two bound edges, over the tread, round the nose and down the riser. */
    const lay = (wide: number, x: number, lift: number, into: BufferGeometry[]): void => {
      into.push(
        box(
          [wide, 0.008, stair.going + nosing],
          [x, top + 0.015 + lift, front - stair.going / 2 + nosing / 2 + 0.006],
        ),
        box([wide, 0.034, 0.01], [x, top - 0.002, front + nosing + 0.004 + lift]),
        box(
          [wide, stair.rise - 0.018, 0.01],
          [x, top - stair.rise / 2 - 0.018, front + 0.005 + lift],
        ),
      );
    };
    lay(stair.runnerWidth, middle, 0, runner);
    for (const side of [-1, 1] as const) {
      lay(0.028, middle + side * (stair.runnerWidth / 2 - 0.03), 0.002, edging);
    }
    for (const along of [0.25, 0.75]) {
      const z = front - stair.going * along;
      const foot = (stair.z - z) * slope + stair.rise + 0.05;
      posts.push(
        new CylinderGeometry(0.013, 0.015, stair.railHeight, 8).applyMatrix4(
          new Matrix4().makeTranslation(stair.left - 0.015, foot + stair.railHeight / 2, z),
        ),
      );
    }
  }
  const run = stair.steps * stair.going;
  const climb = stair.steps * stair.rise;
  const newel = stair.z + 0.07;
  const tall = stair.railHeight + stair.rise + 0.14;
  /* The string: from the floor at the newel, up the line of the noses, and back down it. */
  const side = new Shape();
  side.moveTo(0, 0);
  side.lineTo(0, stair.rise + 0.06);
  side.lineTo(run, climb + stair.rise + 0.06);
  side.lineTo(run, 0);
  side.closePath();
  const string = new ExtrudeGeometry(side, { depth: 0.04, bevelEnabled: false })
    .rotateY(Math.PI / 2)
    .translate(stair.left - 0.035, 0, stair.z);
  const rail = [
    new BoxGeometry(0.07, 0.055, Math.hypot(run, climb) + 0.1).applyMatrix4(
      new Matrix4()
        .makeTranslation(
          stair.left - 0.015,
          stair.rise + 0.05 + climb / 2 + stair.railHeight,
          stair.z - run / 2,
        )
        .multiply(new Matrix4().makeRotationX(Math.atan2(climb, run))),
    ),
    box([0.1, tall, 0.1], [stair.left - 0.015, tall / 2, newel]),
    box([0.13, 0.03, 0.13], [stair.left - 0.015, tall + 0.01, newel]),
    box([0.075, 0.05, 0.075], [stair.left - 0.015, tall + 0.045, newel]),
  ];
  return {
    risers: mergeGeometries(risers),
    treads: mergeGeometries(treads),
    runner: mergeGeometries(runner),
    edging: mergeGeometries(edging),
    string,
    posts: mergeGeometries(posts),
    rail: mergeGeometries(rail),
  };
}

export function MoveInLanding(): React.JSX.Element {
  const parts = useMemo(flight, []);
  const materials = useMemo(
    () => ({
      wall: setMaterial({
        surface: 'landing',
        colour: landing.wall,
        second: landing.panelling,
        third: landing.rail,
      }),
      risers: setMaterial({ colour: stair.riser }),
      treads: setMaterial({ colour: stair.tread }),
      runner: setMaterial({ colour: stair.runner }),
      edging: setMaterial({ colour: stair.runnerEdge }),
      string: setMaterial({ colour: stair.string }),
      posts: setMaterial({ colour: stair.post }),
      rail: setMaterial({ colour: stair.rail }),
    }),
    [],
  );
  const deep = wall.z - wall.thick;
  const middle = (landing.left + landing.right) / 2;
  const wide = landing.right - landing.left;
  const long = deep - landing.back;
  return (
    <group>
      <mesh position={[middle, landing.ceiling / 2, landing.back]} material={materials.wall}>
        <planeGeometry args={[wide, landing.ceiling]} />
      </mesh>
      <mesh
        position={[landing.right, landing.ceiling / 2, deep - long / 2]}
        rotation={[0, -Math.PI / 2, 0]}
        material={materials.wall}
      >
        <planeGeometry args={[long, landing.ceiling]} />
      </mesh>
      {/* No wall on the near side: from any stage it would be edge on, a one-pixel line. */}
      <mesh geometry={parts.risers} material={materials.risers} />
      <mesh geometry={parts.treads} material={materials.treads} />
      <mesh geometry={parts.runner} material={materials.runner} />
      <mesh geometry={parts.edging} material={materials.edging} />
      <mesh geometry={parts.string} material={materials.string} />
      <mesh geometry={parts.posts} material={materials.posts} />
      <mesh geometry={parts.rail} material={materials.rail} />

      <LampGlow />
      {/* The globe, on its flex from the ceiling. */}
      <mesh position={landing.lamp}>
        <sphereGeometry args={[landing.lampRadius, 24, 16]} />
        <meshBasicMaterial color={landing.lampColour} toneMapped={false} />
      </mesh>
      <mesh
        position={[landing.lamp[0], landing.lamp[1] + landing.lampRadius + 0.5, landing.lamp[2]]}
      >
        <cylinderGeometry args={[0.008, 0.008, 1, 6]} />
        <meshBasicMaterial color={stair.rail} toneMapped={false} />
      </mesh>
    </group>
  );
}
