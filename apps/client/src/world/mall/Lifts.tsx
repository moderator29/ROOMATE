/**
 * The atrium's glass lifts, working: a car that rides its shaft on the one
 * shared lift machine (`packages/sim/src/lift`, Lane 10's vertical kit),
 * centre-opening doors on the car and on every landing (the landing pair opens only where the car is), and a lit
 * floor indicator over each landing that counts as the car passes.
 *
 * Each lift's leaves are one draw and its signs another, whatever the floors.
 *
 * Calls come from a `LiftDesk`: the harness's panel today, the player's
 * interaction and the people-in-a-place system tomorrow. With `ambient` on,
 * each car also takes a fixed round of calls, the way shoppers would.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  type Group,
  type InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from 'three';
import {
  MALL_LEVELS,
  MALL_LIFT,
  MALL_LIFT_TUNING,
  MALL_LIFTS,
  mallLevelY,
  type LiftDef,
} from '@roomate/content';
import {
  liftCarCall,
  liftDisplayStop,
  liftInit,
  liftSpec,
  liftStep,
  type LiftState,
} from '@roomate/sim';
import { playAt } from '../../audio/engine/engine.ts';
import { MallBuilder } from './mallGeometry.ts';
import { mallMaterials, type MallMaterialKey } from './mallMaterials.ts';

/** Where calls are posted and where each car's state can be read. */
export class LiftDesk {
  private readonly queue: { lift: string; stop: number }[] = [];
  readonly states = new Map<string, LiftState>();

  call(lift: string, stop: number): void {
    this.queue.push({ lift, stop });
  }

  /** Hand over the calls for one car. */
  take(lift: string): number[] {
    const mine = this.queue.filter((entry) => entry.lift === lift).map((entry) => entry.stop);
    for (let i = this.queue.length - 1; i >= 0; i -= 1)
      if (this.queue[i]?.lift === lift) this.queue.splice(i, 1);
    return mine;
  }
}

function stopsOf(lift: LiftDef): number[] {
  return lift.stops.map((stop) => mallLevelY(stop));
}

function plateOf(lift: LiftDef, index: number): string {
  const id = lift.stops[index];
  return MALL_LEVELS.find((level) => level.id === id)?.plate ?? '';
}

/** The car, in its own coordinates: floor at y 0, doors facing +x. */
function carGeometry(): Map<MallMaterialKey, BufferGeometry> {
  const b = new MallBuilder<MallMaterialKey>();
  const w = MALL_LIFT.carWidth / 2;
  const d = MALL_LIFT.carDepth / 2;
  const h = MALL_LIFT.carHeight;
  b.span('steel', -d - 0.05, -0.25, -w - 0.05, d + 0.05, 0, w + 0.05);
  b.span('floor', -d, 0, -w, d, 0.02, w);
  b.span('steel', -d - 0.05, h, -w - 0.05, d + 0.05, h + 0.2, w + 0.05);
  b.span('lightLine', -d + 0.2, h - 0.02, -w + 0.2, d - 0.2, h, w - 0.2);
  /* Glass on three sides in a dark frame, a stainless handrail round them. */
  b.span('glass', -d, 0.05, -w, -d + 0.02, h, w);
  b.span('glass', -d, 0.05, -w, d, h, -w + 0.02);
  b.span('glass', -d, 0.05, w - 0.02, d, h, w);
  for (const [x, z] of [
    [-d, -w],
    [-d, w],
    [d, -w],
    [d, w],
  ] as const) {
    b.span('darkMetal', x - 0.04, 0, z - 0.04, x + 0.04, h, z + 0.04);
  }
  b.span('steel', -d + 0.05, 0.9, -w + 0.06, -d + 0.09, 0.94, w - 0.06);
  b.span('steel', -d + 0.06, 0.9, -w + 0.05, d - 0.3, 0.94, -w + 0.09);
  b.span('steel', -d + 0.06, 0.9, w - 0.09, d - 0.3, 0.94, w - 0.05);
  /* The door head and the jambs either side of the opening. */
  const door = MALL_LIFT.doorWidth / 2;
  b.span('steel', d - 0.04, 2.1, -w, d + 0.02, h, w);
  b.span('steel', d - 0.04, 0, -w, d + 0.02, 2.1, -door);
  b.span('steel', d - 0.04, 0, door, d + 0.02, 2.1, w);
  return b.build();
}

function drawIndicator(context: CanvasRenderingContext2D, plate: string, heading: number): void {
  context.fillStyle = '#0d0f12';
  context.fillRect(0, 0, 128, 64);
  context.fillStyle = '#ffd9a0';
  context.font = '700 42px "Baloo 2", system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(plate, 76, 36);
  if (heading !== 0) {
    context.beginPath();
    const y = 32;
    if (heading > 0) {
      context.moveTo(18, y + 10);
      context.lineTo(40, y + 10);
      context.lineTo(29, y - 12);
    } else {
      context.moveTo(18, y - 10);
      context.lineTo(40, y - 10);
      context.lineTo(29, y + 12);
    }
    context.fill();
  }
}

/** A door leaf and a floor sign, one unit across, sized by their instance. */
const LEAF = new BoxGeometry(1, 1, 1);
const SIGN = new PlaneGeometry(1, 0.5);
const LEAF_WIDTH = MALL_LIFT.doorWidth / 2;
const UP = new Vector3(0, 1, 0);
const scratch = {
  at: new Vector3(),
  turn: new Quaternion(),
  size: new Vector3(),
  m: new Matrix4(),
};

function setBox(
  mesh: InstancedMesh | null,
  index: number,
  x: number,
  y: number,
  z: number,
  thick: number,
  height: number,
): void {
  scratch.turn.identity();
  scratch.size.set(thick, height, LEAF_WIDTH);
  mesh?.setMatrixAt(index, scratch.m.compose(scratch.at.set(x, y, z), scratch.turn, scratch.size));
}

function setSign(
  mesh: InstancedMesh | null,
  index: number,
  x: number,
  y: number,
  z: number,
  turn: number,
  width: number,
): void {
  scratch.turn.setFromAxisAngle(UP, turn);
  scratch.size.setScalar(width);
  mesh?.setMatrixAt(index, scratch.m.compose(scratch.at.set(x, y, z), scratch.turn, scratch.size));
}

interface CarProps {
  readonly lift: LiftDef;
  readonly desk: LiftDesk;
  readonly ambient: boolean;
  readonly seconds: () => number;
}

/** A fixed round of calls for each car, so the atrium's lifts are always in use. */
const ROUNDS: Readonly<Record<string, readonly number[]>> = {
  'atrium-south': [3, 1, 2, 0, 1],
  'atrium-north': [0, 2, 1, 3, 1],
};

function LiftCar({ lift, desk, ambient, seconds }: CarProps): React.JSX.Element {
  const materials = mallMaterials();
  const parts = useMemo(() => carGeometry(), []);
  const spec = useMemo(() => liftSpec(stopsOf(lift), MALL_LIFT_TUNING), [lift]);
  const stops = spec.heights;
  const home = Math.max(0, lift.stops.indexOf('g'));
  const state = useRef<LiftState>(liftInit(spec, home));
  const last = useRef<number | null>(null);
  const idleSince = useRef(0);
  const round = useRef(0);
  const car = useRef<Group>(null);
  const leaves = useRef<InstancedMesh>(null);
  const signs = useRef<InstancedMesh>(null);
  const shown = useRef('');
  const indicator = useMemo(() => {
    const element = document.createElement('canvas');
    element.width = 128;
    element.height = 64;
    const texture = new CanvasTexture(element);
    texture.colorSpace = SRGBColorSpace;
    const material = new MeshBasicMaterial({ map: texture, toneMapped: false });
    return { element, texture, material };
  }, []);

  useEffect(
    () => () => {
      for (const geometry of parts.values()) geometry.dispose();
      indicator.texture.dispose();
      indicator.material.dispose();
    },
    [parts, indicator],
  );

  const doorX = lift.x + lift.doorsFace * (MALL_LIFT.shaftDepth / 2);

  useFrame(() => {
    const now = seconds();
    /* Run the car in thirtieths of a second whatever the frame rate, so a slow
       device sees the same lift as a fast one, only less often. */
    let remaining = last.current === null ? 0 : Math.min(120, now - last.current);
    last.current = now;
    let next = state.current;
    for (const stop of desk.take(lift.id)) next = liftCarCall(spec, next, stop);
    const resting =
      next.doors === 'shut' &&
      next.target === null &&
      next.carCalls.length + next.hallCalls.length === 0;
    if (ambient && resting) {
      if (now - idleSince.current > 2.5) {
        const sequence = ROUNDS[lift.id] ?? [home];
        const stop = sequence[round.current % sequence.length] ?? home;
        round.current += 1;
        next = liftCarCall(spec, next, stop);
      }
    } else {
      idleSince.current = now;
    }
    let chimeAt: number | null = null;
    while (remaining > 1e-6) {
      const dt = Math.min(1 / 30, remaining);
      const stepped = liftStep(spec, next, dt);
      for (const event of stepped.events)
        if (event.kind === 'chime') chimeAt = stops[event.stop] ?? null;
      next = stepped.state;
      remaining -= dt;
    }
    /* The chime the machine calls for as the car comes in: a world sound at the doors. */
    if (chimeAt !== null) {
      playAt('liftDing', { x: doorX, y: chimeAt + 2.4, z: lift.z });
    }
    state.current = next;
    desk.states.set(lift.id, next);

    if (car.current !== null) car.current.position.y = next.y;
    const slide = next.openness * (MALL_LIFT.doorWidth / 2 - 0.02);
    const half = MALL_LIFT.doorWidth / 4;
    const carDoorX = lift.x + lift.doorsFace * (MALL_LIFT.carDepth / 2 + 0.03);
    if (leaves.current !== null) {
      /* The car's own pair first, then each landing's, which opens only with the car at it. */
      for (const side of [-1, 1]) {
        const i = side === -1 ? 0 : 1;
        setBox(
          leaves.current,
          i,
          carDoorX,
          next.y + 1.05,
          lift.z + side * (half + slide),
          0.03,
          2.1,
        );
        stops.forEach((y, stop) => {
          const open = Math.abs(next.y - y) < 0.01 ? slide : 0;
          const x = doorX + lift.doorsFace * 0.1;
          setBox(
            leaves.current,
            2 + stop * 2 + i,
            x,
            y + 1.2,
            lift.z + side * (half + open),
            0.04,
            2.4,
          );
        });
      }
      leaves.current.instanceMatrix.needsUpdate = true;
    }
    if (signs.current !== null) {
      const turn = lift.doorsFace === 1 ? Math.PI / 2 : -Math.PI / 2;
      const inCar = lift.x - lift.doorsFace * (MALL_LIFT.carDepth / 2 - 0.04);
      setSign(signs.current, 0, inCar, next.y + 2.25, lift.z, turn, 0.32);
      stops.forEach((y, stop) => {
        const x = doorX + lift.doorsFace * 0.11;
        setSign(signs.current, 1 + stop, x, y + 2.68, lift.z, turn, 0.36);
      });
      signs.current.instanceMatrix.needsUpdate = true;
    }
    const floor = liftDisplayStop(spec, next);
    const heading = Math.sign(next.v);
    const key = `${floor}:${heading}`;
    if (key !== shown.current) {
      shown.current = key;
      const context = indicator.element.getContext('2d');
      if (context !== null) drawIndicator(context, plateOf(lift, floor), heading);
      indicator.texture.needsUpdate = true;
    }
  });

  return (
    <group>
      <group
        ref={car}
        position={[lift.x, stops[home] ?? 0, lift.z]}
        rotation={[0, lift.doorsFace === 1 ? 0 : Math.PI, 0]}
      >
        {[...parts.entries()].map(([key, geometry]) => (
          <mesh key={key} geometry={geometry} material={materials.byKey[key]} receiveShadow />
        ))}
      </group>
      <instancedMesh
        ref={leaves}
        args={[LEAF, materials.byKey.steel, 2 + stops.length * 2]}
        frustumCulled={false}
        receiveShadow
      />
      <instancedMesh
        ref={signs}
        args={[SIGN, indicator.material, 1 + stops.length]}
        frustumCulled={false}
      />
    </group>
  );
}

interface LiftsProps {
  readonly desk: LiftDesk;
  readonly ambient: boolean;
  readonly seconds: () => number;
}

export function Lifts({ desk, ambient, seconds }: LiftsProps): React.JSX.Element {
  return (
    <>
      {MALL_LIFTS.map((lift) => (
        <LiftCar key={lift.id} lift={lift} desk={desk} ambient={ambient} seconds={seconds} />
      ))}
    </>
  );
}
