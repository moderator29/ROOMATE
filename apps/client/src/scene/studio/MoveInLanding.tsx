/**
 * What is through the front door: the landing, with its globe lit and the
 * stairs going up. Real steps with a real rail, so it has depth from any
 * angle a screen looks in at, and nothing on it is painted on a card.
 */

import { useMemo } from 'react';
import { BoxGeometry, CylinderGeometry, Matrix4, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STAGE_HOME } from '@roomate/content';
import { LampGlow } from './MoveInAlive.tsx';
import { setMaterial } from './moveInMaterial.ts';

const { landing, stair, wall } = STAGE_HOME;

type At = readonly [number, number, number];

function box(size: At, at: At): BufferGeometry {
  return new BoxGeometry(...size).applyMatrix4(new Matrix4().makeTranslation(...at));
}

/** Every step's part, one mesh each: the flight is five draw calls, not fifty. */
function flight(): Readonly<
  Record<'risers' | 'treads' | 'runner' | 'posts' | 'rail', BufferGeometry>
> {
  const risers: BufferGeometry[] = [];
  const treads: BufferGeometry[] = [];
  const runner: BufferGeometry[] = [];
  const posts: BufferGeometry[] = [];
  const middle = stair.left + stair.width / 2;
  const nosing = 0.03;
  for (let step = 0; step < stair.steps; step += 1) {
    const front = stair.z - step * stair.going;
    const top = (step + 1) * stair.rise;
    risers.push(
      box([stair.width, top, stair.going], [middle, top / 2 - 0.02, front - stair.going / 2]),
    );
    treads.push(
      box(
        [stair.width + 0.05, 0.036, stair.going + nosing],
        [middle, top, front - stair.going / 2 + nosing / 2],
      ),
    );
    runner.push(
      box(
        [stair.runnerWidth, 0.012, stair.going + nosing],
        [middle, top + 0.022, front - stair.going / 2 + nosing / 2 + 0.006],
      ),
      box([stair.runnerWidth, stair.rise, 0.012], [middle, top - stair.rise / 2, front + 0.012]),
    );
    for (const along of [0.25, 0.75]) {
      const foot = top;
      const lift = stair.railHeight + (along - 0.5) * stair.rise;
      posts.push(
        new CylinderGeometry(0.014, 0.017, lift, 8).applyMatrix4(
          new Matrix4().makeTranslation(
            stair.left + 0.05,
            foot + lift / 2,
            front - stair.going * along,
          ),
        ),
      );
    }
  }
  const run = stair.steps * stair.going;
  const climb = stair.steps * stair.rise;
  const newel = stair.z + 0.09;
  const rail = [
    new BoxGeometry(0.07, 0.055, Math.hypot(run, climb) + 0.1).applyMatrix4(
      new Matrix4()
        .makeTranslation(
          stair.left + 0.05,
          stair.rise / 2 + climb / 2 + stair.railHeight + 0.02,
          stair.z - run / 2,
        )
        .multiply(new Matrix4().makeRotationX(Math.atan2(climb, run))),
    ),
    box(
      [0.1, stair.railHeight + stair.rise + 0.12, 0.1],
      [stair.left + 0.05, (stair.railHeight + stair.rise + 0.12) / 2, newel],
    ),
    box([0.14, 0.035, 0.14], [stair.left + 0.05, stair.railHeight + stair.rise + 0.13, newel]),
  ];
  return {
    risers: mergeGeometries(risers),
    treads: mergeGeometries(treads),
    runner: mergeGeometries(runner),
    posts: mergeGeometries(posts),
    rail: mergeGeometries(rail),
  };
}

export function MoveInLanding(): React.JSX.Element {
  const parts = useMemo(flight, []);
  const materials = useMemo(
    () => ({
      wall: setMaterial({ colour: landing.wall }),
      risers: setMaterial({ colour: stair.riser }),
      treads: setMaterial({ colour: stair.tread }),
      runner: setMaterial({ colour: stair.runner }),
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
      <mesh
        position={[landing.left, landing.ceiling / 2, deep - long / 2]}
        rotation={[0, Math.PI / 2, 0]}
        material={materials.wall}
      >
        <planeGeometry args={[long, landing.ceiling]} />
      </mesh>
      <mesh geometry={parts.risers} material={materials.risers} />
      <mesh geometry={parts.treads} material={materials.treads} />
      <mesh geometry={parts.runner} material={materials.runner} />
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
