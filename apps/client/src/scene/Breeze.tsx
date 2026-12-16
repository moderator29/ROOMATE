/**
 * Moving air you can see: while a fan or an AC runs, the curtains in its
 * room swing on their track, and a fan on the living room's table end blows
 * the bills off it, one after another, onto the floor (the founder,
 * 16 December: "a fan that is switched on, with a breeze that moves paper").
 * Clearing the table puts them back.
 *
 * Reads the devices the sim keeps; decides nothing. Everything is a
 * function of the seconds since the device came on, so a film stepping its
 * own clock gets the same frame every render.
 */

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BoxGeometry, type Group, MeshStandardMaterial, type Object3D } from 'three';
import { BREEZE, type InteriorObjectDef } from '@roomate/content';
import type { DeviceState } from '@roomate/sim';
import { DEVICE_NODE } from './props/kinds/home.ts';
import { useGameStore } from '../game/store.ts';

const sheet = new BoxGeometry(0.21, 0.003, 0.15);
const paper = new MeshStandardMaterial({ color: '#f6f1e3', roughness: 0.9 });

function smooth(u: number): number {
  const t = Math.min(1, Math.max(0, u));
  return t * t * (3 - 2 * t);
}

export interface BreezeProps {
  readonly objects: readonly InteriorObjectDef[];
  /** The devices now, read every frame. */
  readonly devices: () => readonly DeviceState[];
  /** Seconds on the clock this scene runs on. */
  readonly seconds: () => number;
  /** True on the frames the table is being cleared: the bills go back. */
  readonly clearing: () => boolean;
  /**
   * When the bills' fan came on, on `seconds`' clock, for a film that knows
   * its cue sheet: a frame reached by a jump then matches one played to.
   */
  readonly fanOnAt?: () => number | null;
}

/** One bill's place: on the table, or part way to its spot on the floor. */
function billAt(
  bill: (typeof BREEZE.bills)[number],
  flown: number,
  t: number,
  index: number,
  out: Group,
): void {
  const u = smooth(flown);
  const lift = Math.sin(u * Math.PI) * 0.55;
  out.position.set(
    bill.x + (bill.floorX - bill.x) * u,
    BREEZE.billTableY * (1 - u) + 0.004 * u + lift,
    bill.z + (bill.floorZ - bill.z) * u,
  );
  const flutter = flown > 0 && flown < 1 ? Math.sin(t * 11 + index) * 0.6 : 0;
  out.rotation.set(flutter, bill.turn + (bill.floorTurn - bill.turn) * u, flutter * 0.5);
}

export function Breeze({
  objects,
  devices,
  seconds,
  clearing,
  fanOnAt,
}: BreezeProps): React.JSX.Element {
  const scene = useThree((s) => s.scene);
  const bills = useRef<(Group | null)[]>([]);
  /** When the bills' fan came on, and whether they are on the floor. */
  const fanSince = useRef<number | null>(null);
  const onFloor = useRef(false);
  const drapes = useRef(new Map<string, Object3D | null>());

  const drape = (objectId: string, name: string): Object3D | null => {
    const key = `${objectId}/${name}`;
    if (!drapes.current.has(key)) {
      drapes.current.set(key, scene.getObjectByName(objectId)?.getObjectByName(name) ?? null);
    }
    return drapes.current.get(key) ?? null;
  };

  useFrame(() => {
    const t = seconds();
    const running = devices().filter((d) => d.setting > 0 && d.kind !== 'tv');
    /* The curtains: each swings with the strongest air in its room that reaches it. */
    for (const id of BREEZE.swaying) {
      const curtain = objects.find((o) => o.id === id);
      if (curtain === undefined) continue;
      let air = 0;
      for (const device of running) {
        const at = objects.find((o) => o.id === device.objectId);
        if (at === undefined || at.room !== curtain.room) continue;
        const d = Math.hypot(at.x - curtain.x, at.z - curtain.z);
        air = Math.max(air, Math.max(0, 1 - d / BREEZE.reachM) * Math.min(1, device.setting / 2));
      }
      const swing = Math.sin(t * Math.PI * 2 * BREEZE.curtainHz) * 0.6 + Math.sin(t * 4.1) * 0.4;
      for (const [name, sign] of [
        [DEVICE_NODE.drapeLeft, 1],
        [DEVICE_NODE.drapeRight, -1],
      ] as const) {
        const node = drape(id, name);
        if (node === null) continue;
        node.rotation.x = air * BREEZE.curtainSwayRad * (0.6 + 0.4 * swing);
        node.rotation.z = air * BREEZE.curtainSwayRad * 0.35 * swing * sign;
      }
    }
    /* The bills: blown off by the fan, back on the table when it is cleared. */
    const fan = running.find((d) => d.objectId === BREEZE.billsFan);
    if (clearing()) {
      onFloor.current = false;
      fanSince.current = null;
    }
    if (fan === undefined) {
      /* Switched off once they had started to go, they land rather than fly back. */
      const went = fanSince.current;
      if (went !== null && t - went > BREEZE.billsAfterS) onFloor.current = true;
      fanSince.current = null;
    }
    else if (fanSince.current === null && !onFloor.current) fanSince.current = t;
    if (fanOnAt !== undefined) {
      fanSince.current = fanOnAt();
      onFloor.current = false;
    }
    BREEZE.bills.forEach((bill, i) => {
      const group = bills.current[i];
      if (!group) return;
      const since = fanSince.current;
      const flown =
        onFloor.current
          ? 1
          : since === null
            ? 0
            : (t - since - BREEZE.billsAfterS - i * BREEZE.billStaggerS) / BREEZE.billFlightS;
      const ruffle = fan !== undefined && flown <= 0 ? Math.sin(t * 13 + i * 2) * 0.05 : 0;
      billAt(bill, Math.max(0, flown), t, i, group);
      group.rotation.x += ruffle;
    });
    const since = fanSince.current;
    const last = BREEZE.bills.length - 1;
    if (
      since !== null &&
      t - since > BREEZE.billsAfterS + last * BREEZE.billStaggerS + BREEZE.billFlightS
    ) {
      onFloor.current = true;
    }
  });

  return (
    <group>
      {BREEZE.bills.map((bill, i) => (
        <group
          key={`${String(bill.x)}-${String(bill.z)}`}
          ref={(g) => {
            bills.current[i] = g;
          }}
        >
          <mesh geometry={sheet} material={paper} castShadow receiveShadow />
        </group>
      ))}
    </group>
  );
}

/** The flat's own air: the sim's devices, the game's clock, the player's clear-up. */
export function FlatBreeze({
  objects,
}: {
  readonly objects: readonly InteriorObjectDef[];
}): React.JSX.Element {
  const clock = useRef(0);
  useFrame((_, delta) => {
    clock.current += Math.min(delta, 0.1);
  });
  return (
    <Breeze
      objects={objects}
      devices={() => useGameStore.getState().devices}
      seconds={() => clock.current}
      clearing={() => useGameStore.getState().action?.interactionId === BREEZE.billsBackOn}
    />
  );
}
