/**
 * The mark on the floor under whoever is busy.
 *
 * Lesson 9 of the founder's experience references, from reference 18: at a
 * raised camera the floor is most of what you can see, so activity reads
 * from the floor rather than from a silhouette that is small and half the
 * time behind the sofa. A raccoon scrubbing the sink and a raccoon standing
 * at it looked identical from the resting camera; now one of them is
 * standing in a mark and the other is not.
 *
 * What it costs. A mark is one merged mesh — every part of it shares a
 * surface, a colour and an opacity (`floorMarkParts.test.ts` asserts it) —
 * and it is a decal, so it never enters the shadow map and costs one draw
 * call rather than two. The geometry for each of the fifteen is built once
 * and cached for the life of the page, so four raccoons doing four things
 * are four calls, and four raccoons doing the *same* thing are still four
 * meshes but share one material out of the flat's own cache.
 *
 * It keeps no per-frame React state: where a mark sits and how far it has
 * grown is written straight onto the transform, the way the prop animator
 * writes a door.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { GOAL_FLOOR_MARK, VERB_FLOOR_MARK, type FloorMarkId } from '@roomate/content';
import { composeMatrix, mergeParts, placeParts, type MergedMesh } from '../props/shapes.tsx';
import { materialFor } from '../props/materials.ts';
import { roomInSight } from '../../perf/worldLoad.ts';
import { homeAndSeen } from '../whoIsHome.ts';
import { useGameStore, type AgentView } from '../../game/store.ts';
import { floorMarkParts } from './floorMarkParts.ts';

/** The actor id the flat gives the player. */
const LOCAL = 'local';

/** How long a mark takes to open out, and to close again, in seconds. */
const GROW_SECONDS = 0.35;

/** How often the layer asks who is busy. Far below the frame rate. */
const TICK_MS = 160;

/** Seconds from his first sight of the room in which no new mark opens: what he sees is a flat already lived in. */
const SETTLED_SECONDS = 2;

/** One mark that is up, or on its way out. */
interface Standing {
  readonly actorId: string;
  readonly mark: FloorMarkId;
  /** False once the thing it was drawn for has finished. */
  readonly live: boolean;
}

/** The merged geometry of each mark, built once per page. */
const CACHE = new Map<FloorMarkId, readonly MergedMesh[]>();

function meshesFor(mark: FloorMarkId): readonly MergedMesh[] {
  const held = CACHE.get(mark);
  if (held) return held;
  const built = mergeParts(placeParts(floorMarkParts(mark), composeMatrix([0, 0, 0], [0, 0, 0])));
  CACHE.set(mark, built);
  return built;
}

/** What the player's own mark is right now, or null while he is idle. */
function playerMark(): FloorMarkId | null {
  const { action } = useGameStore.getState();
  if (action === null) return null;
  return VERB_FLOOR_MARK[action.verb];
}

/** What a roommate's mark is: the verb in hand first, then the goal behind it. */
function agentMark(agent: AgentView): FloorMarkId | null {
  if (agent.objectId === null) return null;
  const fromVerb = agent.verb === null ? null : VERB_FLOOR_MARK[agent.verb];
  if (fromVerb !== null) return fromVerb;
  return agent.goal === null ? null : GOAL_FLOOR_MARK[agent.goal];
}

/** Everybody who should be standing in a mark this moment. */
function busyNow(): readonly Omit<Standing, 'live'>[] {
  const out: Omit<Standing, 'live'>[] = [];
  const mine = playerMark();
  if (mine !== null) out.push({ actorId: LOCAL, mark: mine });
  for (const agent of useGameStore.getState().agents) {
    const mark = agentMark(agent);
    if (mark !== null && homeAndSeen(agent.id)) out.push({ actorId: agent.id, mark });
  }
  return out;
}

export interface FloorMarksProps {
  /** The local raccoon's live position, written every frame by the scene. */
  readonly focusRef: { readonly current: readonly [number, number, number] };
}

export function FloorMarks({ focusRef }: FloorMarksProps): React.JSX.Element | null {
  const [shown, setShown] = useState<readonly Standing[]>([]);

  useEffect(() => {
    let seenAt: number | null = null;
    const timer = window.setInterval(() => {
      if (roomInSight()) seenAt ??= performance.now();
      const settling = seenAt !== null && performance.now() - seenAt < SETTLED_SECONDS * 1000;
      setShown((current) => {
        const busy = busyNow().filter(
          (one) =>
            !settling ||
            one.actorId === LOCAL ||
            current.some((old) => old.actorId === one.actorId && old.mark === one.mark),
        );
        const next: Standing[] = busy.map((one) => ({ ...one, live: true }));
        /* Anything that has stopped stays one beat longer, shrinking, so a
           mark never blinks out from under a raccoon. */
        for (const old of current) {
          if (!old.live) continue;
          if (busy.some((one) => one.actorId === old.actorId && one.mark === old.mark)) continue;
          next.push({ ...old, live: false });
        }
        const same =
          next.length === current.length &&
          next.every((one, index) => {
            const was = current[index];
            return (
              was !== undefined &&
              was.actorId === one.actorId &&
              was.mark === one.mark &&
              was.live === one.live
            );
          });
        return same ? current : next;
      });
    }, TICK_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

  if (shown.length === 0) return null;

  return (
    <group>
      {shown.map((one) => (
        <Mark
          key={`${one.actorId}-${one.mark}`}
          standing={one}
          focusRef={focusRef}
          onGone={() => {
            setShown((current) => current.filter((other) => other !== one));
          }}
        />
      ))}
    </group>
  );
}

function Mark({
  standing,
  focusRef,
  onGone,
}: {
  readonly standing: Standing;
  readonly focusRef: { readonly current: readonly [number, number, number] };
  readonly onGone: () => void;
}): React.JSX.Element {
  const group = useRef<Group>(null);
  /* One that was there before the room could be seen does not open in front of him. */
  const grown = useRef(roomInSight() ? 0 : 1);
  const meshes = useMemo(() => meshesFor(standing.mark), [standing.mark]);

  useFrame((_state, delta) => {
    const root = group.current;
    if (!root) return;

    const step = delta / GROW_SECONDS;
    grown.current = standing.live
      ? Math.min(1, grown.current + step)
      : Math.max(0, grown.current - step);
    if (!standing.live && grown.current === 0) {
      onGone();
      return;
    }

    /* Ease out, so it opens quickly and settles rather than snapping. */
    const eased = 1 - (1 - grown.current) * (1 - grown.current);
    root.scale.setScalar(Math.max(0.0001, eased));

    if (standing.actorId === LOCAL) {
      root.position.set(focusRef.current[0], 0, focusRef.current[2]);
      return;
    }
    const agent = useGameStore.getState().agents.find((one) => one.id === standing.actorId);
    if (agent !== undefined) root.position.set(agent.x, 0, agent.z);
  });

  return (
    <group ref={group} scale={0.0001}>
      {meshes.map((mesh) => (
        <mesh
          key={mesh.key}
          geometry={mesh.geometry}
          material={materialFor(mesh.surface, mesh.colour, mesh.opacity)}
          renderOrder={2}
        />
      ))}
    </group>
  );
}
