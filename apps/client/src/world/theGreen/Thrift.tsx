/**
 * What is not worth drawing from where he stands. Indoors, nobody sees the
 * shade under the ducks' queue or the coals on the deck; out on the lawn,
 * nobody sees the cups in the cafe. Checked a few times a second, and only
 * the switch itself touches the scene.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Object3D } from 'three';
import { house, indoors } from './greenPlan.ts';

/** Seen only from the park, and shadows only the park would show. */
const PARK_ONLY = ['green-crisp', 'green-detail', 'green-tracks'];
const PARK_SHADOWS = ['green-ducks', 'green-tubs', 'green-bank-trees'];
/** The cafe's furniture, and how near its doors he has to be to see it, metres. */
const FITTINGS = ['green-hall', 'green-hallMetal', 'green-shade'];
const NEAR = 26;
const EVERY_S = 0.25;

type Where = 'in' | 'near' | 'far';

export interface ThriftProps {
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
}

function each(scene: Object3D, names: readonly string[], act: (object: Object3D) => void): void {
  scene.traverse((object) => {
    if (names.includes(object.name)) act(object);
  });
}

export function Thrift({ viewerRef }: ThriftProps): null {
  const was = useRef<Where | null>(null);
  const since = useRef(EVERY_S);
  useFrame(({ scene }, delta) => {
    since.current += delta;
    if (since.current < EVERY_S) return;
    since.current = 0;
    const { x, z } = viewerRef.current;
    const { at } = house();
    const now: Where = indoors(x, z)
      ? 'in'
      : Math.hypot(x - at.x, z - at.z) < NEAR
        ? 'near'
        : 'far';
    if (now === was.current) return;
    was.current = now;
    each(scene, PARK_ONLY, (object) => {
      object.visible = now !== 'in';
    });
    each(scene, PARK_SHADOWS, (object) => {
      object.castShadow = now !== 'in';
    });
    each(scene, FITTINGS, (object) => {
      object.visible = now !== 'far';
    });
  });
  return null;
}
