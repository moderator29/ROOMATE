/**
 * The doors that open by themselves (`AUTO_DOOR`).
 *
 * Every doorway in a full-height wall the view builds gets an oak leaf, or a
 * pair, that swings away from whoever walks up, stands open while anyone is
 * within reach and closes behind them, eased at both ends and with a soft
 * sound. It writes straight to the hinge transforms each frame and keeps no
 * React state, like `PropAnimator`.
 *
 * Who counts: the player (`focusRef`) and every roommate the household AI
 * moves (`agents`). The leaf never blocks the sim: the doorway stays open in
 * the obstacle grid, so a door is feel, never a gate.
 *
 * It stands aside for `PropAnimator`: while a scripted door object near a
 * doorway is open (`doorSwing.ts`), that doorway's leaf shuts and stays shut.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { AUTO_DOOR, type InteriorObjectDef, type WallDef } from '@roomate/content';
import { playSound } from '../audio/index.ts';
import { doorOpen } from '../game/doorSwing.ts';
import { useGameStore } from '../game/store.ts';
import { perfStats } from '../perf/stats.ts';
import { doorways, easeSwing, scriptedDoorsBy, sideOf, type Doorway } from './autoDoors.ts';

const DEG = Math.PI / 180;

interface Swing {
  /** Linear progress, 0 shut to 1 open; the leaf shows it eased. */
  open: number;
  /** Seconds it still stands open after the last person left. */
  hold: number;
  /** The side it swings to, fixed from the moment it starts to open. */
  side: 1 | -1;
}

interface AutoDoorsProps {
  readonly walls: readonly WallDef[];
  readonly objects: readonly InteriorObjectDef[];
  readonly doorHead: number;
  readonly focusRef: { readonly current: readonly [number, number, number] };
}

export function AutoDoors({
  walls,
  objects,
  doorHead,
  focusRef,
}: AutoDoorsProps): React.JSX.Element {
  const list = useMemo(() => doorways(walls, objects), [walls, objects]);
  const scripted = useMemo(
    () => new Map(list.map((door) => [door.id, scriptedDoorsBy(door, objects)])),
    [list, objects],
  );
  const hinges = useRef(new Map<string, Group[]>());
  const swings = useRef(new Map<string, Swing>());

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.1);
    const [px, , pz] = focusRef.current;
    const people: (readonly [number, number])[] = [[px, pz]];
    for (const agent of useGameStore.getState().agents) people.push([agent.x, agent.z]);

    let open = 0;
    for (const door of list) {
      let nearest: readonly [number, number] | null = null;
      let best: number = AUTO_DOOR.reach;
      for (const person of people) {
        const d = Math.hypot(person[0] - door.x, person[1] - door.z);
        if (d < best) {
          best = d;
          nearest = person;
        }
      }
      const swing = swings.current.get(door.id) ?? { open: 0, hold: 0, side: 1 };
      const wasShut = swing.open <= 0;
      const held = (scripted.get(door.id) ?? []).some((id) => doorOpen(id) > 0);
      if (held) {
        swing.hold = 0;
        nearest = null;
      }
      if (nearest !== null) {
        if (wasShut) swing.side = sideOf(door, nearest[0], nearest[1]);
        swing.hold = AUTO_DOOR.holdSeconds;
        swing.open = Math.min(1, swing.open + step / AUTO_DOOR.openSeconds);
      } else if (swing.hold > 0) {
        swing.hold -= step;
      } else if (swing.open > 0) {
        swing.open = Math.max(0, swing.open - step / AUTO_DOOR.closeSeconds);
        if (swing.open === 0) sound('doorClose', door, px, pz);
      }
      if (wasShut && swing.open > 0) sound('doorOpen', door, px, pz);
      swings.current.set(door.id, swing);
      if (swing.open > 0) open += 1;

      const leaves = hinges.current.get(door.id);
      if (leaves === undefined) continue;
      const angle = easeSwing(swing.open) * AUTO_DOOR.swing * DEG * swing.side;
      leaves.forEach((hinge, index) => {
        hinge.rotation.y = index === 0 ? angle : -angle;
      });
    }
    perfStats.doorsHung = list.length;
    perfStats.doorsOpen = open;
  });

  return (
    <group name="auto-doors">
      {list.map((door) => (
        <DoorLeaves
          key={door.id}
          door={door}
          height={doorHead}
          onHinges={(groups) => {
            if (groups.length === 0) hinges.current.delete(door.id);
            else hinges.current.set(door.id, groups);
          }}
        />
      ))}
    </group>
  );
}

function sound(id: 'doorOpen' | 'doorClose', door: Doorway, px: number, pz: number): void {
  const far = Math.hypot(px - door.x, pz - door.z);
  if (far > AUTO_DOOR.hearWithin) return;
  playSound(id, { gain: AUTO_DOOR.gain * (1 - far / AUTO_DOOR.hearWithin) });
}

interface DoorLeavesProps {
  readonly door: Doorway;
  readonly height: number;
  readonly onHinges: (groups: Group[]) => void;
}

/** One doorway's leaf or pair, each on a hinge group at its jamb. */
function DoorLeaves({ door, height, onHinges }: DoorLeavesProps): React.JSX.Element {
  const groups = useRef<(Group | null)[]>([]);
  const { gap, thickness, colours } = AUTO_DOOR;
  const span = door.width / door.leaves - gap * (door.leaves === 2 ? 1.5 : 2);
  const tall = height - gap * 2;
  const register = (index: number) => (group: Group | null) => {
    groups.current[index] = group;
    const live = groups.current.filter((g): g is Group => g !== null);
    onHinges(live.length === door.leaves ? live : []);
  };
  const jambs = door.leaves === 2 ? [-1, 1] : [-1];
  return (
    <group position={[door.x, 0, door.z]} rotation={[0, door.angle, 0]}>
      {jambs.map((end, index) => {
        /* The left leaf hangs from the start jamb and reaches +x; the right one mirrors it. */
        const reach = -end;
        return (
          <group key={end} ref={register(index)} position={[end * (door.width / 2 - gap), gap, 0]}>
            <mesh position={[(reach * span) / 2, tall / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[span, tall, thickness]} />
              <meshStandardMaterial color={colours.leaf} roughness={0.55} />
            </mesh>
            {/* A slim black pull on both faces, at hand height by the free edge. */}
            <mesh position={[reach * (span - 0.09), 1.0, 0]} castShadow>
              <boxGeometry args={[0.022, 0.34, thickness + 0.05]} />
              <meshStandardMaterial color={colours.pull} roughness={0.35} metalness={0.6} />
            </mesh>
            {/* The edge band the eye reads as a solid door rather than a board. */}
            <mesh position={[reach * (span - 0.004), tall / 2, 0]}>
              <boxGeometry args={[0.008, tall, thickness + 0.002]} />
              <meshStandardMaterial color={colours.edge} roughness={0.6} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
