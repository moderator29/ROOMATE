/**
 * A place's shop flows, drawn: the shoppers, the cashiers and the staff of a
 * `runShop` day by the street's own crowd renderer, what each one holds
 * (an item in the paw, a carton of stock), and the stock on every shelf
 * that declares its row, one block an item, so a shelf a shopper takes from
 * shows the gap and a restock fills it again. Everything is a function of
 * `seconds`.
 */

import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  BoxGeometry,
  Color,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type InstancedMesh,
} from 'three';
import { COMMONEST_BUILD, CROWD_MODEL_IDS, type PlaceFlowSpots } from '@roomate/content';
import {
  makeCitizens,
  runShop,
  shopAt,
  type CrowdActivity,
  type CrowdPerson,
  type ShopActivity,
  type ShopRunOptions,
} from '@roomate/sim';
import { Crowd } from '../life/Crowd.tsx';
import { farUrl } from '../life/crowdCasting.ts';
import { ModelBoundary } from '../../scene/ModelBoundary.tsx';
import { usePlayerFirst } from '../../perf/playerFirst.ts';

type Live = { -readonly [K in keyof CrowdPerson]: CrowdPerson[K] };

interface ShopFlowPeopleProps {
  readonly spots: PlaceFlowSpots;
  readonly options: ShopRunOptions;
  /** The place's floor height. */
  readonly floorY: number;
  readonly seconds: () => number;
  readonly viewerRef: {
    readonly current: { readonly x: number; readonly z: number; readonly floorY?: number };
  };
  /** A work colour for the place's staff. */
  readonly staffCoat: string;
}

const ROLE = { shopper: 'mall-shopper', cashier: 'mall-cashier', staff: 'mall-assistant' } as const;
const GROUND = {
  ways: [],
  stations: [{ id: 'home', kind: 'home' as const, x: 0, z: 0, facing: 0, way: 0, at: 0 }],
};
/** A shelf's stock blocks: how far apart along the row, and their size. */
const SHELF = { pitchM: 0.14, size: 0.1 } as const;

/** An item's own packaging colour, from its name: the same on the shelf and in the paw. */
function itemColour(itemId: string, into: Color): Color {
  const hue = [...itemId].reduce((h, c) => h + c.charCodeAt(0), 0) % 360;
  return into.setHSL(hue / 360, 0.45, 0.55);
}

const CROWD_URLS = CROWD_MODEL_IDS.map(farUrl);

/** What they hold, shown once the crowd it is held by has arrived: never an item in mid-air. */
function WithTheCrowd({ children }: { readonly children: ReactNode }): React.JSX.Element | null {
  const go = usePlayerFirst();
  if (!go) return null;
  return (
    <ModelBoundary name="shopflow-held">
      <CrowdLoaded>{children}</CrowdLoaded>
    </ModelBoundary>
  );
}

function CrowdLoaded({ children }: { readonly children: ReactNode }): React.JSX.Element {
  useGLTF(CROWD_URLS);
  return <>{children}</>;
}

function crowdActivity(activity: ShopActivity): CrowdActivity {
  if (activity === 'walk' || activity === 'carry') return 'walking';
  if (activity === 'queue') return 'queuing';
  return 'standing';
}

export function ShopFlowPeople({
  spots,
  options,
  floorY,
  seconds,
  viewerRef,
  staffCoat,
}: ShopFlowPeopleProps): React.JSX.Element {
  const run = useMemo(() => runShop(spots, options), [spots, options]);
  const { people, roles } = useMemo(() => {
    const looks = makeCitizens(`shopflow:${spots.placeId}`, GROUND, run.people.length);
    const roleMap = new Map<string, string>();
    const list: Live[] = run.people.flatMap((p, index) => {
      const base = looks[index]?.look;
      if (base === undefined) return [];
      roleMap.set(p.id, ROLE[p.role]);
      const look = p.role === 'shopper' ? base : { ...base, coat: staffCoat };
      return [
        {
          id: p.id,
          index,
          tier: 'middle' as const,
          x: 0,
          z: 0,
          facing: 0,
          speed: 0,
          activity: 'standing' as const,
          look,
          workwear: null,
          seatY: null,
          reason: null,
          floorY,
        },
      ];
    });
    return { people: list, roles: roleMap };
  }, [run, spots.placeId, staffCoat, floorY]);
  const shown = useRef<readonly CrowdPerson[]>([]);
  const rolesRef = useRef<ReadonlyMap<string, string>>(roles);
  rolesRef.current = roles;

  const rows = useMemo(() => spots.shelves.filter((shelf) => shelf.row !== undefined), [spots]);
  const slots = useMemo(() => rows.reduce((n, shelf) => n + shelf.capacity, 0), [rows]);
  const kit = useMemo(
    () => ({
      block: new BoxGeometry(SHELF.size, SHELF.size * 1.4, SHELF.size),
      carton: new BoxGeometry(0.34, 0.24, 0.26),
      material: new MeshStandardMaterial({ roughness: 0.6 }),
      cardboard: new MeshStandardMaterial({ color: '#b98b55', roughness: 0.9 }),
    }),
    [],
  );
  useEffect(
    () => () => {
      kit.block.dispose();
      kit.carton.dispose();
      kit.material.dispose();
      kit.cardboard.dispose();
    },
    [kit],
  );
  const stockMesh = useRef<InstancedMesh>(null);
  const heldMesh = useRef<InstancedMesh>(null);
  const cartonMesh = useRef<InstancedMesh>(null);
  const s = useMemo(
    () => ({
      m: new Matrix4(),
      p: new Vector3(),
      q: new Quaternion(),
      one: new Vector3(1, 1, 1),
      none: new Vector3(0, 0, 0),
      up: new Vector3(0, 1, 0),
      colour: new Color(),
    }),
    [],
  );

  /* Each shelf's blocks in its own colour, from its item's name: set once. */
  useEffect(() => {
    const mesh = stockMesh.current;
    if (mesh === null) return;
    let i = 0;
    for (const shelf of rows) {
      itemColour(shelf.holds[0] ?? shelf.id, s.colour);
      for (let k = 0; k < shelf.capacity; k += 1) {
        mesh.setColorAt(i, s.colour);
        i += 1;
      }
    }
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }, [rows, s]);

  useFrame(() => {
    const frame = shopAt(run, seconds());
    const here = new Map(frame.people.map((p) => [p.id, p]));
    const live: Live[] = [];
    for (const person of people) {
      const pose = here.get(person.id);
      if (pose === undefined) continue;
      person.x = pose.x;
      person.z = pose.z;
      person.facing = pose.facing;
      person.speed = pose.speed;
      person.activity = crowdActivity(pose.activity);
      live.push(person);
    }
    shown.current = live;

    const stock = stockMesh.current;
    if (stock !== null) {
      let i = 0;
      for (const shelf of rows) {
        const row = shelf.row;
        if (row === undefined) continue;
        const n = frame.stock[shelf.id] ?? 0;
        const ax = Math.sin(shelf.facing);
        const az = Math.cos(shelf.facing);
        for (let k = 0; k < shelf.capacity; k += 1) {
          const along = (k - (shelf.capacity - 1) / 2) * SHELF.pitchM;
          s.p.set(row.x + az * along, floorY + row.y, row.z - ax * along);
          s.q.setFromAxisAngle(s.up, shelf.facing);
          s.m.compose(s.p, s.q, k < n ? s.one : s.none);
          stock.setMatrixAt(i, s.m);
          i += 1;
        }
      }
      stock.instanceMatrix.needsUpdate = true;
    }
    const held = heldMesh.current;
    const cartons = cartonMesh.current;
    let h = 0;
    let c = 0;
    for (const person of live) {
      const pose = here.get(person.id);
      if (pose === undefined || pose.carrying === null) continue;
      const scale = person.look.height / COMMONEST_BUILD;
      const ax = Math.sin(person.facing);
      const az = Math.cos(person.facing);
      const carton = pose.carrying === 'stock';
      /* In front of him at the paws: an item at the chest when he looks at it, a carton lower. */
      const reach = (carton ? 0.26 : 0.22) * scale;
      s.p.set(
        person.x + ax * reach,
        floorY + (carton ? 0.42 : pose.activity === 'hold' ? 0.62 : 0.48) * scale,
        person.z + az * reach,
      );
      s.q.setFromAxisAngle(s.up, person.facing);
      s.m.compose(s.p, s.q, s.one);
      if (carton && cartons !== null) cartons.setMatrixAt(c++, s.m);
      if (!carton && held !== null) {
        held.setColorAt(h, itemColour(pose.carrying, s.colour));
        held.setMatrixAt(h++, s.m);
      }
    }
    if (held !== null) {
      held.count = h;
      held.instanceMatrix.needsUpdate = true;
      if (held.instanceColor !== null) held.instanceColor.needsUpdate = true;
    }
    if (cartons !== null) {
      cartons.count = c;
      cartons.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <Crowd
        peopleRef={shown}
        capacity={run.people.length}
        viewerRef={viewerRef}
        rolesRef={rolesRef}
      />
      <instancedMesh
        ref={stockMesh}
        args={[kit.block, kit.material, Math.max(1, slots)]}
        frustumCulled={false}
        castShadow
      />
      <WithTheCrowd>
        <instancedMesh
          ref={heldMesh}
          args={[kit.block, kit.material, Math.max(1, run.people.length)]}
          frustumCulled={false}
          castShadow
        />
        <instancedMesh
          ref={cartonMesh}
          args={[kit.carton, kit.cardboard, Math.max(1, run.people.length)]}
          frustumCulled={false}
          castShadow
        />
      </WithTheCrowd>
    </group>
  );
}
