/**
 * The cat and the ball of wool: she watches it, bats it away, watches it
 * stop, and hooks it back. The ball rolls the way a ball of wool does, off
 * quickly and to a slow stop, and turns as far as it has gone.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { type Group, MeshStandardMaterial, TorusGeometry, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CatClip } from '@roomate/content';
import { CatRig } from '../CatRig.tsx';

const RADIUS = 0.058;
/** Seconds: one whole game, when each paw lands in it, and how long the ball rolls after. */
const GAME = { length: 7.2, out: 2.3, home: 5.7, roll: 1.25, swing: 0.55, clip: 1.1 } as const;
/** How far a bat sends it, in metres. */
const REACH = 0.46;

/** Where along its run the ball is, 0 by her paws to 1 at the far end. */
export function woolAt(seconds: number): number {
  const t = seconds % GAME.length;
  const away = Math.min(1, Math.max(0, (t - GAME.out) / GAME.roll));
  const back = Math.min(1, Math.max(0, (t - GAME.home) / (GAME.roll * 0.8)));
  /* Hit hard, slowed by the pile: fast off the paw, easing to a stop. */
  return (1 - (1 - away) ** 3) * (1 - (1 - (1 - back) ** 3));
}

/** Which clip she is in: a paw is up `swing` seconds before it lands. */
export function catClipAt(seconds: number): CatClip {
  const t = seconds % GAME.length;
  const swiping = [GAME.out, GAME.home].some(
    (hit) => t > hit - GAME.swing && t < hit - GAME.swing + GAME.clip,
  );
  return swiping ? 'swipe' : 'idle-look';
}

export function CatAndWool({
  at,
  facing,
}: {
  readonly at: readonly [number, number, number];
  /** Radians, 0 is +Z: the way she faces, and the way the ball goes. */
  readonly facing: number;
}): React.JSX.Element {
  const wool = useMemo(() => {
    const loops = Array.from({ length: 11 }, (_, i) => {
      const loop = new TorusGeometry(RADIUS * 0.97, 0.0052, 4, 16);
      loop.rotateX(i * 1.13);
      loop.rotateY(i * 0.71);
      return loop;
    });
    const core = new SphereGeometry(RADIUS * 0.96, 14, 10);
    const ball = mergeGeometries([core, ...loops], false);
    for (const part of [core, ...loops]) part.dispose();
    return ball;
  }, []);
  const material = useMemo(
    () => new MeshStandardMaterial({ color: '#c4532f', roughness: 0.95 }),
    [],
  );
  useEffect(
    () => () => {
      wool.dispose();
      material.dispose();
    },
    [wool, material],
  );
  const ball = useRef<Group>(null);
  const [clip, setClip] = useState<CatClip>('idle-look');
  const playing = useRef(clip);
  useFrame(({ clock }) => {
    const now = catClipAt(clock.elapsedTime);
    if (now !== playing.current) {
      playing.current = now;
      setClip(now);
    }
    const run = 0.27 + woolAt(clock.elapsedTime) * REACH;
    if (ball.current !== null) {
      ball.current.position.set(
        at[0] + Math.sin(facing) * run,
        at[1] + RADIUS,
        at[2] + Math.cos(facing) * run,
      );
      ball.current.rotation.set(run / RADIUS, facing, 0, 'YXZ');
    }
  });
  return (
    <>
      <CatRig clip={clip} position={at} facing={facing} />
      <group ref={ball}>
        <mesh geometry={wool} material={material} castShadow receiveShadow />
      </group>
    </>
  );
}
