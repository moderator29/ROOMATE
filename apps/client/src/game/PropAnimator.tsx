/**
 * The flat moves when somebody uses it.
 *
 * A2 leaves the moving parts of a prop in named child groups — the fridge and
 * the washing machine both carry a `door` hinged on its edge — so opening one
 * is a rotation on a node, not a new mesh. This watches what the player and
 * the three roommates are doing and swings the right door while they do it.
 *
 * It runs inside the canvas, writes straight to the object transforms and
 * keeps no React state: a door opening must not re-render the HUD.
 */

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Group, Object3D } from 'three';
import { useGameStore } from './store.ts';

/** The child group a prop hinges on, as the prop registry names it. */
const DOOR_NODE = 'door';

/** How far a door swings, in radians, and how fast it gets there. */
const OPEN_ANGLE = -Math.PI / 2.2;
const SWING_PER_SECOND = 5;

/** Verbs that mean a door is standing open while they run. */
const OPENS: ReadonlySet<string> = new Set(['open', 'raid', 'cook', 'wash', 'fold', 'dry']);

export function PropAnimator(): null {
  const scene = useThree((state) => state.scene);
  const angles = useRef(new Map<string, number>());

  useFrame((_, delta) => {
    const { action, agents } = useGameStore.getState();

    const open = new Set<string>();
    if (action && OPENS.has(verbOf(action.interactionId))) open.add(action.objectId);
    for (const agent of agents) {
      if (agent.anim !== null && agent.openObjectId !== null) open.add(agent.openObjectId);
    }

    for (const [objectId, current] of angles.current) {
      if (!open.has(objectId) && current === 0) angles.current.delete(objectId);
    }
    for (const objectId of open) {
      if (!angles.current.has(objectId)) angles.current.set(objectId, 0);
    }

    for (const [objectId, current] of angles.current) {
      const wanted = open.has(objectId) ? OPEN_ANGLE : 0;
      const step = Math.min(1, delta * SWING_PER_SECOND);
      const next = current + (wanted - current) * step;
      angles.current.set(objectId, Math.abs(next - wanted) < 0.001 ? wanted : next);
      const door = doorOf(scene, objectId);
      if (door) door.rotation.y = next;
    }
  });

  return null;
}

function doorOf(scene: Object3D, objectId: string): Group | undefined {
  const object = scene.getObjectByName(objectId);
  const door = object?.getObjectByName(DOOR_NODE);
  return door as Group | undefined;
}

/** The verb an interaction id ends with: `fridge-raid` is a raid. */
function verbOf(interactionId: string): string {
  const parts = interactionId.split('-');
  return parts[parts.length - 1] ?? '';
}
