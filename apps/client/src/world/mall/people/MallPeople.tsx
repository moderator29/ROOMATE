/**
 * The mall's people, drawn by the street's own crowd renderer
 * (`life/Crowd.tsx`): the nearest few as full skinned models, everyone else
 * as the one-draw-call walk flipbook, each with the patch of shade under
 * their feet. The mall adds two instanced meshes of its own: the shopping
 * bags carried by a share of the shoppers, and the cleaners' carts.
 *
 * Who is where is `mallCast.ts`; this only moves the walkers round their
 * loops by the clock and writes the result where the renderer reads it.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Color,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type InstancedMesh,
} from 'three';
import { COMMONEST_BUILD, MALL_CROWD } from '@roomate/content';
import { makeCitizens, type CrowdPerson } from '@roomate/sim';
import { CrowdEar } from '../../../audio/CrowdEar.tsx';
import { Crowd } from '../../life/Crowd.tsx';
import { createArrivalRoom } from '../../life/arrivalRoom.ts';
import { isLeftOut } from '../../life/farCopy.ts';
import { bagGeometry, cartGeometry } from './propGeometry.ts';
import { mallCast, type MovingPerson } from './mallCast.ts';
import { nearestFirst } from './nearestFirst.ts';
import { routePose } from './route.ts';
import { SIDESTEP, sidestep } from './sidestep.ts';

type Live = { -readonly [K in keyof CrowdPerson]: CrowdPerson[K] };

interface MallPeopleProps {
  /** The hour: who is in, and how busy it is. */
  readonly hour: number;
  /** Seconds on the mall's clock: the walkers are a function of it. */
  readonly seconds: () => number;
  /** Where the eye is: the near tier is measured from here. */
  readonly viewerRef: {
    readonly current: { readonly x: number; readonly z: number; readonly floorY?: number };
  };
  /** Shops that run their own flows: their own people are drawn there. */
  readonly ownFlows?: readonly string[];
  /** The most people drawn, nearest the eye first. Left out, the mall's own number. */
  readonly capacity?: number | undefined;
  /** Where the far figures turn into the lightest one (the street's rule, by device tier). */
  readonly lite?: { readonly fromMetres: number; readonly cell: number } | undefined;
}

const GROUND = {
  ways: [],
  stations: [{ id: 'home', kind: 'home' as const, x: 0, z: 0, facing: 0, way: 0, at: 0 }],
};

export function MallPeople({
  hour,
  seconds,
  viewerRef,
  ownFlows,
  capacity,
  lite,
}: MallPeopleProps): React.JSX.Element {
  const cast = useMemo(() => mallCast(hour, ownFlows), [hour, ownFlows]);
  const { people, roles, movers, standing } = useMemo(() => {
    const total = cast.still.length + cast.moving.length;
    const looks = makeCitizens('glasswharf', GROUND, total);
    const list: Live[] = [];
    const roleMap = new Map<string, string>();
    const pairs: (readonly [MovingPerson, Live])[] = [];
    const everyone = [...cast.moving, ...cast.still];
    everyone.forEach((who, index) => {
      const base = looks[index]?.look;
      if (base === undefined) return;
      const look = who.coat === undefined ? base : { ...base, coat: who.coat };
      const still = 'x' in who ? who : null;
      const person: Live = {
        id: who.id,
        index,
        tier: 'middle',
        x: still?.x ?? 0,
        z: still?.z ?? 0,
        facing: still?.facing ?? 0,
        speed: 0,
        activity: still?.activity ?? 'walking',
        look,
        workwear: null,
        seatY: still?.seatY ?? null,
        reason: null,
        floorY: still?.y ?? 0,
      };
      list.push(person);
      if (!('x' in who)) pairs.push([who, person]);
      roleMap.set(who.id, who.role);
    });
    const moving = new Set(pairs.map(([, person]) => person));
    const rest = list.filter((person) => !moving.has(person));
    return { people: list, roles: roleMap, movers: pairs, standing: rest };
  }, [cast]);
  const peopleRef = useRef<readonly CrowdPerson[]>(people);
  peopleRef.current = people;
  const rolesRef = useRef<ReadonlyMap<string, string>>(roles);
  rolesRef.current = roles;

  const bagged = useMemo(() => cast.moving.filter((who) => who.bag !== null), [cast]);
  const carts = useMemo(() => cast.moving.filter((who) => who.cart), [cast]);
  const bagMesh = useRef<InstancedMesh>(null);
  const cartMesh = useRef<InstancedMesh>(null);
  const props = useMemo(
    () => ({
      bag: bagGeometry(),
      cart: cartGeometry(),
      material: new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
    }),
    [],
  );
  useEffect(
    () => () => {
      props.bag.dispose();
      props.cart.dispose();
      props.material.dispose();
    },
    [props],
  );
  const scratch = useMemo(
    () => ({
      pose: { x: 0, y: 0, z: 0, facing: 0, speed: 0, riding: false },
      matrix: new Matrix4(),
      position: new Vector3(),
      rotation: new Quaternion(),
      scale: new Vector3(1, 1, 1),
      up: new Vector3(0, 1, 0),
      colour: new Color(),
    }),
    [],
  );

  /* Bag colours never change: written once per cast. */
  useEffect(() => {
    const mesh = bagMesh.current;
    if (mesh === null) return;
    bagged.forEach((who, i) => mesh.setColorAt(i, scratch.colour.set(who.bag ?? '#ffffff')));
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }, [bagged, scratch]);

  /* The renderer draws only the first `capacity`: keep that list nearest-first round the eye. */
  const lastSort = useRef(-1);
  const sorted = useRef<readonly Live[]>(people);
  /* Another hour is another cast: ranked on its first frame. */
  useEffect(() => {
    lastSort.current = -1;
    sorted.current = people;
  }, [people]);
  /* Nobody walks up through the lens as the player arrives; whoever stands somewhere on purpose stays. */
  const room = useMemo(() => createArrivalRoom(), []);
  useFrame((state) => {
    const t = seconds();
    const s = scratch;
    if (state.clock.elapsedTime - lastSort.current > 0.5) {
      lastSort.current = state.clock.elapsedTime;
      sorted.current = nearestFirst(people, viewerRef.current);
    }
    const byId = new Map<string, Live>();
    const eye = viewerRef.current;
    const inSight = (person: Live): boolean =>
      Math.abs(person.x - eye.x) < SIDESTEP.seenM && Math.abs(person.z - eye.z) < SIDESTEP.seenM;
    const walkers: Live[] = [];
    for (const [who, person] of movers) {
      routePose(who.plan, t + who.offset, s.pose);
      person.x = s.pose.x;
      person.z = s.pose.z;
      person.floorY = s.pose.y;
      person.facing = s.pose.facing;
      person.speed = s.pose.speed;
      person.activity = s.pose.speed > 0 ? 'walking' : 'standing';
      byId.set(who.id, person);
      if (!s.pose.riding && inSight(person)) walkers.push(person);
    }
    sidestep(walkers, standing.filter(inSight));
    const about = [...byId.values()];
    room.step(about, viewerRef.current);
    const gone = new Set(byId.keys());
    for (const person of about) gone.delete(person.id);
    peopleRef.current =
      gone.size === 0 ? sorted.current : sorted.current.filter((person) => !gone.has(person.id));
    const bagMeshNow = bagMesh.current;
    if (bagMeshNow !== null) {
      bagged.forEach((who, i) => {
        const p = byId.get(who.id);
        if (p === undefined) return;
        const h = p.look.height / COMMONEST_BUILD;
        /* At the side, at the hand, swinging a little with the stride. */
        const side = 0.2 * h;
        const swing = p.speed > 0 ? Math.sin(state.clock.elapsedTime * 6 + i) * 0.12 : 0;
        s.position.set(
          p.x + Math.cos(p.facing) * side,
          (p.floorY ?? 0) + 0.3 * h,
          p.z - Math.sin(p.facing) * side,
        );
        s.rotation.setFromAxisAngle(s.up, p.facing + swing);
        /* No bag without its shopper (`life/farCopy.ts`). */
        s.scale.setScalar(isLeftOut(who.id) || gone.has(who.id) ? 0 : h);
        s.matrix.compose(s.position, s.rotation, s.scale);
        bagMeshNow.setMatrixAt(i, s.matrix);
      });
      bagMeshNow.instanceMatrix.needsUpdate = true;
    }
    const cartMeshNow = cartMesh.current;
    if (cartMeshNow !== null) {
      carts.forEach((who, i) => {
        const p = byId.get(who.id);
        if (p === undefined) return;
        s.position.set(
          p.x + Math.sin(p.facing) * 0.7,
          p.floorY ?? 0,
          p.z + Math.cos(p.facing) * 0.7,
        );
        s.rotation.setFromAxisAngle(s.up, p.facing);
        s.scale.setScalar(isLeftOut(who.id) || gone.has(who.id) ? 0 : 1);
        s.matrix.compose(s.position, s.rotation, s.scale);
        cartMeshNow.setMatrixAt(i, s.matrix);
      });
      cartMeshNow.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* The atrium's walla follows the people actually within earshot. */}
      <CrowdEar peopleRef={peopleRef} viewerRef={viewerRef} />
      <Crowd
        peopleRef={peopleRef}
        capacity={capacity ?? MALL_CROWD.capacity}
        viewerRef={viewerRef}
        rolesRef={rolesRef}
        lite={lite}
        shadeMetres={0.012}
      />
      {bagged.length === 0 ? null : (
        <instancedMesh
          key={`bags-${bagged.length}`}
          ref={bagMesh}
          args={[props.bag, props.material, bagged.length]}
          frustumCulled={false}
        />
      )}
      {carts.length === 0 ? null : (
        <instancedMesh
          key={`carts-${carts.length}`}
          ref={cartMesh}
          args={[props.cart, props.material, carts.length]}
          frustumCulled={false}
        />
      )}
    </group>
  );
}
