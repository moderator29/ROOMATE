/**
 * The people of a Leafy Modern lane: neighbours walking the pavements and
 * back, kids at a trot, and someone at their own front door. Drawn on the
 * cast's own rigs and clips (`CharacterRig`), at the cast's one size.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import { CHARACTER_SIZE, type CharacterBuild } from '@roomate/content';
import type { LaneStander, LaneWalker, LeafyLane } from '@roomate/world';
import { CharacterRig, type MotionRef } from '../../scene/CharacterRig.tsx';

const TURN_RATE = 6;

const YOUNG: CharacterBuild = { height: CHARACTER_SIZE.young.height, girth: 0.95, young: true };

/** Where a walker is on their loop after `t` seconds, and which way they face. */
function along(walker: LaneWalker, t: number): { x: number; z: number; facing: number } {
  const legs: number[] = [];
  let total = 0;
  const path = walker.path;
  for (let i = 0; i < path.length; i += 1) {
    const a = path[i];
    const b = path[(i + 1) % path.length];
    const length = a === undefined || b === undefined ? 0 : Math.hypot(b.x - a.x, b.z - a.z);
    legs.push(length);
    total += length;
  }
  let d = total > 0 ? (t * walker.pace) % total : 0;
  for (let i = 0; i < path.length; i += 1) {
    const length = legs[i] ?? 0;
    const a = path[i];
    const b = path[(i + 1) % path.length];
    if (a === undefined || b === undefined) break;
    if (d <= length || i === path.length - 1) {
      const f = length > 0 ? d / length : 0;
      return {
        x: a.x + (b.x - a.x) * f,
        z: a.z + (b.z - a.z) * f,
        facing: Math.atan2(b.x - a.x, b.z - a.z),
      };
    }
    d -= length;
  }
  const first = path[0];
  return { x: first?.x ?? 0, z: first?.z ?? 0, facing: 0 };
}

function Walker({
  walker,
  offset,
}: {
  readonly walker: LaneWalker;
  readonly offset: number;
}): React.JSX.Element {
  const start = useMemo(() => along(walker, offset), [walker, offset]);
  const motion = useMemo<MotionRef>(
    () => ({
      current: { x: start.x, z: start.z, facing: start.facing, speed: walker.pace, action: null },
    }),
    [start, walker.pace],
  );
  const clock = useRef(offset);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    clock.current += dt;
    const at = along(walker, clock.current);
    const m = motion.current;
    m.x = at.x;
    m.z = at.z;
    m.speed = walker.pace;
    const turn = Math.atan2(Math.sin(at.facing - m.facing), Math.cos(at.facing - m.facing));
    m.facing += turn * MathUtils.clamp(dt * TURN_RATE, 0, 1);
  });
  return (
    <CharacterRig
      unseen
      characterId={walker.model}
      motion={motion}
      build={walker.young ? YOUNG : undefined}
    />
  );
}

function Stander({ who }: { readonly who: LaneStander }): React.JSX.Element {
  const motion = useMemo<MotionRef>(
    () => ({ current: { x: who.x, z: who.z, facing: who.facing, speed: 0, action: null } }),
    [who],
  );
  return (
    <CharacterRig
      unseen
      characterId={who.model}
      motion={motion}
      build={who.young ? YOUNG : undefined}
    />
  );
}

export function LaneFolk({ lane }: { readonly lane: LeafyLane }): React.JSX.Element {
  return (
    /* Everyone here stands on the pavement or a step, a kerb's height above the road. */
    <group name="lane-folk" position-y={lane.def.section.pavementHeight}>
      {lane.walkers.map((walker, i) => (
        <Walker key={walker.id} walker={walker} offset={i * 7.3} />
      ))}
      {lane.standers.map((who) => (
        <Stander key={who.id} who={who} />
      ))}
    </group>
  );
}
