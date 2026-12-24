/**
 * Gull Point's yachts: four moored alongside Yacht Row and three at anchor
 * in the bay, each its own design, paint, name and owner, with raccoons
 * aboard (sunbathing on the bow, drinks round the aft table, a couple at
 * the rail), and the hero's saloon open and lit (`YachtSaloon`).
 */

import { useMemo, useRef } from 'react';
import {
  COAST_CROWD_LITE,
  REST,
  YACHTS,
  YACHT_SALOON,
  YACHT_DESIGNS,
  type YachtDesign,
} from '@roomate/content';
import { makeCitizens, type CrowdPerson } from '@roomate/sim';
import { Crowd } from '../../life/Crowd.tsx';
import { isDark } from '../harbour/harbourLayout.ts';
import { BoatBody } from './BoatBody.tsx';
import { YachtSaloon } from './YachtSaloon.tsx';
import { yachtLayout, yachtParts, yachtSpec, type YachtLayout } from './yachtKit.ts';

const CUSHION = '#ece6d8';

/** Where someone is aboard, in the yacht's frame: x, deck y, z, which way they face, and a seat. */
interface Aboard {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Radians from the bow, anticlockwise seen from above (pi/2 faces -z, to port). */
  readonly look: number;
  readonly seat: number | null;
  /** On the sunpad, with their legs up on it. */
  readonly along?: true;
}

function crewFor(design: YachtDesign, layout: YachtLayout, hero: boolean): Aboard[] {
  const L = design.length;
  const deck = design.freeboard;
  const aft = -0.47 * L + 0.6;
  const seat = REST.seat.cut.cushionM;
  const crew: Aboard[] = [
    /* Drinks on the aft sofa, up at its front edge so their shins come down before it. */
    { x: aft - 0.02, y: deck, z: 0.75, look: 0, seat },
    { x: aft - 0.02, y: deck, z: -0.75, look: 0, seat },
    /* Sunbathing on the bow pad. */
    { x: layout.sunpad.x, y: deck, z: 0.6, look: Math.PI, seat: 0.45, along: true },
  ];
  if (hero) {
    const s = layout.saloon;
    const floorY = s.floorY + YACHT_SALOON.floorM;
    const mid = (s.fromX + s.toX) / 2;
    const len = s.toX - s.fromX;
    crew.push(
      /* A couple on the saloon sofa, and one at the galley. */
      { x: mid - len * 0.2, y: floorY, z: s.halfWidth - 0.57, look: Math.PI / 2, seat },
      { x: mid - len * 0.04, y: floorY, z: s.halfWidth - 0.57, look: Math.PI / 2, seat },
      { x: mid + len * 0.18, y: floorY, z: -s.halfWidth + 1.05, look: Math.PI / 2, seat: null },
    );
  } else {
    /* A couple at the rail of the side deck, looking out. */
    crew.push(
      { x: 0.12 * L, y: deck, z: design.beam * 0.4, look: -Math.PI / 2, seat: null },
      { x: 0.12 * L + 0.7, y: deck, z: design.beam * 0.4, look: -Math.PI / 2, seat: null },
    );
  }
  return crew;
}

export function Yachts({
  level,
  night,
  viewerRef,
  rolesRef,
}: {
  readonly level: number;
  readonly night: number;
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
  readonly rolesRef: { readonly current: ReadonlyMap<string, string> };
}): React.JSX.Element {
  const built = useMemo(
    () =>
      YACHTS.flatMap((y) => {
        const design = YACHT_DESIGNS[y.design];
        if (design === undefined) return [];
        return [
          { berth: y, design, parts: yachtParts(design, y.hero), layout: yachtLayout(design) },
        ];
      }),
    [],
  );
  const people = useMemo(() => {
    const plans = built.map((b) => crewFor(b.design, b.layout, b.berth.hero));
    const looks = makeCitizens(
      'gull-point-yachts',
      { ways: [], stations: [{ id: 'home', kind: 'home', x: 0, z: 0, facing: 0, way: 0, at: 0 }] },
      plans.reduce((n, p) => n + p.length, 0),
    );
    let k = 0;
    const out: CrowdPerson[] = [];
    built.forEach(({ berth }, i) => {
      const c = Math.cos(berth.yaw);
      const s = Math.sin(berth.yaw);
      for (const a of plans[i] ?? []) {
        const look = looks[k]?.look;
        k += 1;
        if (look === undefined) continue;
        /* Bow-relative look to the crowd's facing (+z at 0): the bow is +x turned by the yaw. */
        const dx = Math.cos(a.look);
        const dz = -Math.sin(a.look);
        out.push({
          id: `gull-yacht-${String(i)}-${String(k)}`,
          index: 300 + k,
          tier: 'middle',
          x: berth.x + a.x * c + a.z * s,
          z: berth.z - a.x * s + a.z * c,
          facing: Math.atan2(dx * c + dz * s, -dx * s + dz * c),
          speed: 0,
          activity: a.seat === null ? 'standing' : 'sitting',
          look,
          workwear: null,
          seatY: a.seat,
          ...(a.along === true ? { legsAlong: true as const } : {}),
          reason: null,
          floorY: level + a.y,
        });
      }
    });
    return out;
  }, [built, level]);
  const peopleRef = useRef<readonly CrowdPerson[]>(people);
  peopleRef.current = people;

  return (
    <group name="yachts">
      {built.map(({ berth, design, parts, layout }) => {
        const dark = isDark(design.hull);
        return (
          <group key={berth.name} position={[berth.x, level, berth.z]} rotation-y={berth.yaw}>
            <BoatBody
              parts={parts}
              paint={{ hull: design.hull, canvas: CUSHION, accent: dark ? '#c9a45c' : '#2a5a8a' }}
              spec={yachtSpec(design)}
              plate={{
                name: berth.name,
                registration: berth.registration,
                dark,
                size: Math.max(1.2, design.length / 15),
              }}
            />
            {berth.hero ? <YachtSaloon saloon={layout.saloon} night={night} /> : null}
          </group>
        );
      })}
      <Crowd
        peopleRef={peopleRef}
        capacity={people.length}
        viewerRef={viewerRef}
        rolesRef={rolesRef}
        lite={COAST_CROWD_LITE}
      />
    </group>
  );
}
