/**
 * The flat moves when somebody uses it.
 *
 * A2 leaves the moving parts of a prop in named child groups — the fridge and
 * the washing machine both carry a `door` hinged on its edge — so opening one
 * is a rotation on a node, not a new mesh. This watches what the player and
 * the three roommates are doing and swings the right door while they do it.
 *
 * Two things it is careful about, both from `docs/FEEL.md` §2:
 *
 * - **Opening and shutting are two beats.** A door that snapped shut the
 *   instant a ring filled was the clearest tell that nothing had happened.
 *   It swings open, stands open while he is working at it, waits
 *   `lingerSeconds` after he has finished, and is let go of more slowly than
 *   it was pushed.
 * - **It says how far open it is**, through `doorSwing.ts`, so the shelf of
 *   groceries behind the door is drawn only while there is a gap to see it
 *   through, and never disagrees with the leaf about whether there is one.
 *
 * It runs inside the canvas, writes straight to the object transforms and
 * keeps no React state: a door opening must not re-render the HUD.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Group, Object3D } from 'three';
import {
  CONTAINER_TIMING,
  OPENING_VERBS,
  containerFor,
  type InteriorObjectDef,
} from '@roomate/content';
import { playSound, type SoundId } from '../audio/index.ts';
import { useGameStore } from './store.ts';
import { approachOpen, forgetDoors, setDoorOpen } from './doorSwing.ts';
import { doorObjectAngle, inwardSide, objectLeaf } from '../scene/autoDoors.ts';
import { bodiesHere } from '../scene/bodiesHere.ts';
import { clearAngle } from '../scene/leafClear.ts';

/** The child group a prop hinges on, as the prop registry names it. */
const DOOR_NODE = 'door';

/**
 * How far a hinged leaf that is neither a container nor a door object (a
 * washing machine's porthole) swings, in radians. Door objects swing by
 * `doorObjectAngle`, the same angle walking up to them uses: into the room
 * they are opened from (the founder's ruling, 15 December).
 */
const PLAIN_SWING = -Math.PI / 2.2;

/**
 * Verbs that mean a door is standing open while they run.
 *
 * The container verbs are the ones a shut door makes impossible, named in
 * `packages/content`. The rest are the appliance jobs that were already
 * holding the washing machine open before containers existed.
 */
const OPENS: ReadonlySet<string> = new Set([...OPENING_VERBS, 'cook', 'wash', 'fold', 'dry']);

/** Which doors are worth a sound, and which one. A wardrobe is not a fridge. */
const DOOR_SOUNDS: Readonly<Record<string, { readonly open: SoundId; readonly shut: SoundId }>> = {
  fridge: { open: 'fridgeOpen', shut: 'fridgeClose' },
};

/** Past this a door counts as open, for the sound and for what is behind it. */
const AJAR = 0.02;

/** One door, mid-swing. */
interface Swing {
  /** How far open it is, 0 to 1. */
  open: number;
  /** Seconds left of standing open after the raccoon has finished. */
  linger: number;
}

interface PropAnimatorProps {
  /** The interior's objects, for which way each door object swings. */
  readonly objects: readonly InteriorObjectDef[];
}

export function PropAnimator({ objects }: PropAnimatorProps): null {
  const scene = useThree((state) => state.scene);
  const doors = useMemo(
    () => new Map(objects.filter((o) => o.kind === 'door').map((o) => [o.id, o])),
    [objects],
  );
  const swings = useRef(new Map<string, Swing>());

  // A fridge left open in one session must not come back open in the next.
  useEffect(() => forgetDoors, []);

  useFrame((_, delta) => {
    const { action, agents } = useGameStore.getState();

    const held = new Set<string>();
    if (action && OPENS.has(action.verb)) held.add(action.objectId);
    for (const agent of agents) {
      if (agent.objectId !== null && agent.verb !== null && OPENS.has(agent.verb)) {
        held.add(agent.objectId);
      }
    }
    for (const objectId of held) {
      /* A door walking up to it already opened carries on from there. */
      if (!swings.current.has(objectId)) {
        swings.current.set(objectId, { open: approachOpen(objectId), linger: 0 });
      }
    }

    for (const [objectId, swing] of swings.current) {
      const wanted = held.has(objectId);
      if (wanted) swing.linger = CONTAINER_TIMING.lingerSeconds;
      else swing.linger = Math.max(0, swing.linger - delta);

      const before = swing.open;
      const target = wanted || swing.linger > 0 ? 1 : 0;
      const seconds = target === 1 ? CONTAINER_TIMING.swingSeconds : CONTAINER_TIMING.shutSeconds;
      const step = delta / Math.max(0.01, seconds);
      swing.open = target === 1 ? Math.min(1, swing.open + step) : Math.max(0, swing.open - step);

      const sounds = DOOR_SOUNDS[objectId];
      if (sounds) {
        if (before <= AJAR && swing.open > AJAR) playSound(sounds.open);
        if (before > AJAR && swing.open <= AJAR) playSound(sounds.shut);
      }

      setDoorOpen(objectId, swing.open);
      const container = containerFor(objectId);
      const object = doors.get(objectId);
      const angle = container
        ? swing.open * ((container.swingDegrees * Math.PI) / 180)
        : object !== undefined
          ? doorObjectAngle(object, swing.open)
          : swing.open * PLAIN_SWING;
      const door = doorOf(scene, objectId);
      if (door && object !== undefined && container === undefined) {
        /* A flat's door stops against whoever stands in its swing, as `AutoDoors` has it. */
        const side = inwardSide(object);
        const leaf = objectLeaf(object, door.position);
        door.rotation.y = side * clearAngle(leaf, side, Math.abs(angle), [...bodiesHere()]);
      } else if (door) door.rotation.y = angle;

      // Shut and settled: stop paying for it until somebody opens it again.
      if (target === 0 && swing.open === 0) swings.current.delete(objectId);
    }
  });

  return null;
}

function doorOf(scene: Object3D, objectId: string): Group | undefined {
  const object = scene.getObjectByName(objectId);
  const door = object?.getObjectByName(DOOR_NODE);
  return door as Group | undefined;
}
