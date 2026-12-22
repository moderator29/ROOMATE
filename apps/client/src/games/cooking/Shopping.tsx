/**
 * What he bought, round the cooking: what is still waiting for the knife,
 * the tins and packets that were opened, and what came out of them lying in
 * the pan under the food.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Euler,
  SphereGeometry,
  Vector3,
} from 'three';
import { COOK_TIPS, FOOD_PROPS, PRODUCE_PROPS, type CookTip } from '@roomate/content';
import { FOOD_KINDS, foodParts, type FoodKind } from '../../scene/props/food/index.ts';
import { dice } from '../../scene/props/food/form.ts';
import { paintedMaterialFor } from '../../scene/props/materials.ts';
import { paintParts, placeParts } from '../../scene/props/shapes.tsx';
import { ease } from '../kit/index.ts';
import { KITCHEN } from './look.ts';
import { panTip, platePlace, type FrameRef } from './frame.ts';

const isFood = (kind: string): kind is FoodKind => (FOOD_KINDS as readonly string[]).includes(kind);

/** A thing as it came from the shop, no wider than `wide` metres. Null when it has no model. */
export function shopThing(itemId: string, wide: number, turn: number): Group | null {
  const fresh = PRODUCE_PROPS[itemId];
  const packed = FOOD_PROPS[itemId];
  const row = fresh ?? packed;
  if (row === undefined) return null;
  const parts =
    fresh !== undefined
      ? foodParts(fresh.kind, fresh.height)
      : isFood(row.kind)
        ? foodParts(row.kind, row.height)
        : null;
  if (parts === null) return null;
  const group = new Group();
  for (const { geometry, surface, opacity } of paintParts(placeParts(parts, new Matrix4()))) {
    const mesh = new Mesh(geometry, paintedMaterialFor(surface, opacity));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.scale.setScalar(Math.min(1, wide / Math.max(row.width, row.depth)));
  group.rotation.y = turn;
  return group;
}

/* Clear of the board, the crock and the plate; then past the hob. */
const WAITS = [
  { x: -0.44, z: 0.7, turn: 0.35 },
  { x: -0.25, z: 0.71, turn: -0.3 },
] as const;
const OPENED = [
  { x: 0.67, z: 0.36, turn: -0.35 },
  { x: 0.68, z: 0.52, turn: -0.1 },
] as const;

function release(group: Group | null): void {
  for (const child of group?.children ?? []) {
    if (child instanceof Mesh && child.geometry instanceof BufferGeometry) child.geometry.dispose();
  }
}

export function Shopping({
  frame,
  opened,
}: {
  readonly frame: FrameRef;
  /** What went in out of its tin, by shop id. */
  readonly opened: readonly string[];
}): React.JSX.Element {
  const { top } = frame.current;
  const things = useMemo(() => {
    const { board } = frame.current.state;
    const first = board[0]?.itemId;
    const later = [...new Set(board.map((one) => one.itemId))].filter((id) => id !== first);
    return {
      waiting: later.slice(0, WAITS.length).map((itemId, i) => ({
        /** The load it is next cut for. */
        load: board.findIndex((one) => one.itemId === itemId),
        thing: shopThing(itemId, 0.15, WAITS[i]?.turn ?? 0),
      })),
      opened: opened
        .filter((itemId) => FOOD_PROPS[itemId] !== undefined)
        .slice(0, OPENED.length)
        .map((itemId, i) => shopThing(itemId, 0.1, OPENED[i]?.turn ?? 0)),
    };
  }, [frame, opened]);
  useEffect(
    () => () => {
      for (const { thing } of things.waiting) release(thing);
      for (const thing of things.opened) release(thing);
    },
    [things],
  );
  useFrame(() => {
    const { state } = frame.current;
    for (const { load, thing } of things.waiting)
      if (thing !== null) thing.visible = state.load < load;
  });
  return (
    <>
      {things.waiting.map(({ load, thing }, i) =>
        thing === null ? null : (
          <group key={load} position={[WAITS[i]?.x ?? 0, top, WAITS[i]?.z ?? 0]}>
            <primitive object={thing} />
          </group>
        ),
      )}
      {things.opened.map((thing, i) =>
        thing === null ? null : (
          <group key={thing.uuid} position={[OPENED[i]?.x ?? 0, top, OPENED[i]?.z ?? 0]}>
            <primitive object={thing} />
          </group>
        ),
      )}
    </>
  );
}

const BITS = 70;

/** One bit of what was in the packet: a grain, a bean or a short tube. */
function bitShape(kind: NonNullable<CookTip['bits']>): BufferGeometry {
  if (kind === 'grain') return new SphereGeometry(1, 5, 4).scale(0.0022, 0.0052, 0.0022);
  if (kind === 'bean') return new SphereGeometry(1, 7, 5).scale(0.0055, 0.0088, 0.0055);
  return new CylinderGeometry(0.0042, 0.0042, 0.026, 7);
}

const place = new Vector3();
const goal = new Vector3();
const turned = new Quaternion();
const spun = new Euler();
const one = new Vector3(1, 1, 1);
const matrix = new Matrix4();

/** The oil in the pan, or the sauce, and the rice or the beans in it. They go on the plate first, under the rest. */
export function PanBase({
  frame,
  opened,
}: {
  readonly frame: FrameRef;
  readonly opened: readonly string[];
}): React.JSX.Element {
  const pool = useRef<Mesh>(null);
  const bed = useRef<Mesh>(null);
  const tips = opened.flatMap((id) => COOK_TIPS[id] ?? []);
  const sauce = tips.find((tip) => tip.sauce !== null)?.sauce ?? null;
  const loose = tips.find((tip) => tip.bits !== null);
  const [kind, colour] = [loose?.bits ?? null, loose?.colour ?? '#ffffff'];
  const bits = useMemo(() => {
    if (kind === null) return null;
    const mesh = new InstancedMesh(
      bitShape(kind),
      new MeshStandardMaterial({ color: colour, roughness: 0.4 }),
      BITS,
    );
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    const roll = dice(53);
    const spots = Array.from({ length: BITS }, () => ({
      far: Math.sqrt(roll()),
      round: roll() * Math.PI * 2,
      spin: roll() * Math.PI,
      up: roll(),
    }));
    return { mesh, spots };
  }, [kind, colour]);
  const wet = useMemo(
    () =>
      new MeshStandardMaterial({
        color: new Color(sauce ?? '#d9a53a'),
        roughness: sauce === null ? 0.16 : 0.42,
        transparent: true,
        opacity: sauce === null ? 0.2 : 0.9,
        depthWrite: false,
      }),
    [sauce],
  );
  useEffect(
    () => () => {
      bits?.mesh.geometry.dispose();
      bits?.mesh.dispose();
      wet.dispose();
    },
    [bits, wet],
  );
  useFrame((_, delta) => {
    const now = frame.current;
    const { pan, plate } = KITCHEN;
    const { state, top } = now;
    const on = state.heated && state.phase === 'cook';
    const go =
      state.phase === 'plate' ? Math.min(1, Math.max(0, (now.sincePlated - 0.5) / 0.45)) : 0;
    const p = pool.current;
    if (p !== null) {
      const want = on ? 0.94 : 0.001;
      p.scale.setScalar(ease(p.scale.x, want, on ? 2.5 : 8, delta));
      p.rotation.y = Math.sin(state.spoon.x * 0.02) * 0.4;
      p.visible = p.scale.x > 0.02;
    }
    const b = bed.current;
    if (b !== null) {
      b.visible = sauce !== null && go > 0;
      b.scale.setScalar(Math.max(0.001, go));
    }
    if (bits === null) return;
    const lifted = panTip(now);
    const onto = platePlace(now);
    const hop = Math.sin(Math.PI * go) * 0.1;
    bits.spots.forEach((spot, i) => {
      place.set(
        pan.x + Math.cos(spot.round) * spot.far * pan.radius * 0.84 + (go < 1 ? lifted.x : 0),
        top + pan.sits + 0.013 + spot.up * 0.004 + (go < 1 ? lifted.y : 0),
        pan.z + Math.sin(spot.round) * spot.far * pan.radius * 0.84,
      );
      goal.set(
        onto.x + Math.cos(spot.round) * spot.far * plate.radius * 0.82,
        onto.y + 0.026 + spot.up * 0.008,
        onto.z + Math.sin(spot.round) * spot.far * plate.radius * 0.8,
      );
      place.lerp(goal, go);
      place.y += hop;
      turned.setFromEuler(spun.set(Math.PI / 2, 0, spot.spin + go * 2));
      bits.mesh.setMatrixAt(i, matrix.compose(place, turned, one));
    });
    bits.mesh.instanceMatrix.needsUpdate = true;
  });
  const disc = useMemo(() => new CircleGeometry(1, 36).rotateX(-Math.PI / 2), []);
  const { board, pan, plate } = KITCHEN;
  const { top } = frame.current;
  return (
    <>
      <group position={[pan.x, top + pan.sits + 0.0095, pan.z]} scale={pan.radius * 0.93}>
        <mesh ref={pool} geometry={disc} material={wet} scale={0.001} />
      </group>
      <group
        position={[plate.x, top + board.thick + 0.006 + 0.0225, plate.z]}
        scale={plate.radius * 0.72}
      >
        <mesh ref={bed} geometry={disc} material={wet} scale={0.001} receiveShadow />
      </group>
      {bits === null ? null : <primitive object={bits.mesh} />}
    </>
  );
}
