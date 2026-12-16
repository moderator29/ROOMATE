/**
 * The boats that move: the ferry on its loop between the mole and the
 * island with its riders on the open deck, two fishing boats working
 * slow circles offshore, and the container ship crossing the horizon.
 * Each is placed from the scene's own clock (`secondsRef`), so a still at
 * a given minute always shows them in the same place, and each hands the
 * water its wake (`wakesRef`).
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, Color, Vector3, type Group, type InstancedMesh } from 'three';
import {
  BOAT_PAINT,
  BOAT_SPECS,
  CRUISE_SHIP,
  FERRY,
  HORIZON_SHIP,
  OFFSHORE_FISHING,
  PLEASURE_CRAFT,
  SEA_WAKE,
  SHIPPING_LINES,
} from '@roomate/content';
import { makeCitizens, type CrowdPerson } from '@roomate/sim';
import { HELM_SEAT_HEIGHT, buildBoat, fishingBoat, helmSeat } from './boatKit.ts';
import { BoatBody } from './BoatBody.tsx';
import { Livery } from './Livery.tsx';
import { isDark } from '../harbour/harbourLayout.ts';
import type { BoatMaterials } from './boatMaterials.ts';
import {
  CARGO_LIVERY,
  CRUISE_LIVERY,
  CRUISE_SPEC,
  FERRY_LIVERY,
  cruiseParts,
  FERRY_DECKS,
  FERRY_SPEC,
  SHIP_SPEC,
  containerSpots,
  ferryParts,
  shipParts,
} from './shipKit.ts';
import type { Wake } from '../Ocean.tsx';

/** Where the ferry's riders are, on its own deck: benches back to back, and two at the rail. */
function ferrySeats(): { x: number; z: number; facing: number; sitting: boolean }[] {
  const seats: { x: number; z: number; facing: number; sitting: boolean }[] = [];
  const L = FERRY.length;
  for (let x = -L * 0.3, i = 0; x < L * 0.12 && seats.length < FERRY.riders - 2; x += 2.6, i += 1) {
    const side = i % 2 === 0 ? 1 : -1;
    seats.push({ x: x + 0.3, z: side * 1.45, facing: side === 1 ? 0 : Math.PI, sitting: true });
  }
  seats.push({ x: -L * 0.33, z: 2.4, facing: -Math.PI / 2, sitting: false });
  seats.push({ x: -L * 0.33, z: -1.8, facing: -Math.PI / 2, sitting: false });
  return seats;
}

/** The pose of a boat on the ferry's loop at a time. */
function useFerryRoute(): CatmullRomCurve3 {
  return useMemo(
    () =>
      new CatmullRomCurve3(
        FERRY.route.map(([x, z]) => new Vector3(x, 0, z)),
        true,
        'centripetal',
      ),
    [],
  );
}

interface FleetProps {
  readonly level: number;
  readonly materials: BoatMaterials;
  readonly secondsRef: { readonly current: number };
  readonly wakesRef: { current: Wake[] };
  /** The ferry's riders, in world space, for the crowd to draw. */
  readonly ridersRef: { current: readonly CrowdPerson[] };
  /** The staged boarding's speedboat, when it is under way: its wake goes first. */
  readonly boardingWakeRef: { readonly current: Wake | null };
}

export function Fleet({
  level,
  materials,
  secondsRef,
  wakesRef,
  ridersRef,
  boardingWakeRef,
}: FleetProps): React.JSX.Element {
  const route = useFerryRoute();
  const routeLength = useMemo(() => route.getLength(), [route]);
  const ferry = useMemo(ferryParts, []);
  const ship = useMemo(shipParts, []);
  const fishing = useMemo(() => OFFSHORE_FISHING.map(() => fishingBoat(BOAT_SPECS.fishing)), []);
  const ferryRef = useRef<Group>(null);
  const shipRef = useRef<Group>(null);
  const cruise = useMemo(cruiseParts, []);
  const cruiseRef = useRef<Group>(null);
  const craft = useMemo(() => PLEASURE_CRAFT.map((c) => buildBoat(BOAT_SPECS[c.kind])), []);
  const craftRefs = useRef<(Group | null)[]>([]);
  /* A couple aboard each: the driver and the one beside (or behind) them. */
  const couples = useMemo(() => {
    const looks = makeCitizens(
      'gull-point-couples',
      { ways: [], stations: [{ id: 'home', kind: 'home', x: 0, z: 0, facing: 0, way: 0, at: 0 }] },
      PLEASURE_CRAFT.length * 2,
    );
    return PLEASURE_CRAFT.map((c, i) => {
      const spec = BOAT_SPECS[c.kind];
      const seats =
        c.kind === 'speed'
          ? (() => {
              const h = helmSeat(spec);
              return [
                { x: h.x, z: h.z, y: h.y },
                { x: h.x, z: -h.z, y: h.y },
              ];
            })()
          : [
              { x: -0.05, z: 0, y: 0.32 },
              { x: -0.75, z: 0, y: 0.32 },
            ];
      /* On a speedboat they sit in the bucket seats; on a jet ski, astride its saddle. */
      const seatY = c.kind === 'speed' ? HELM_SEAT_HEIGHT : 0.4;
      return seats.map((seat, k) => ({ seat, seatY, look: looks[i * 2 + k]?.look }));
    });
  }, []);
  const fishingRefs = useRef<(Group | null)[]>([]);
  const containers = useMemo(containerSpots, []);
  const boxes = useRef<InstancedMesh>(null);

  const seats = useMemo(ferrySeats, []);
  const riders = useMemo(() => {
    const looks = makeCitizens(
      'gull-point-ferry',
      { ways: [], stations: [{ id: 'home', kind: 'home', x: 0, z: 0, facing: 0, way: 0, at: 0 }] },
      seats.length,
    );
    return seats.map((seat, index) => ({ seat, look: looks[index]?.look }));
  }, [seats]);

  useLayoutEffect(() => {
    const mesh = boxes.current;
    if (mesh === null) return;
    const colour = new Color();
    containers.forEach((c, i) => {
      mesh.setMatrixAt(i, c.matrix);
      mesh.setColorAt(i, colour.set(HORIZON_SHIP.containers[c.colour] ?? BOAT_PAINT.cabin));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [containers]);

  const point = useMemo(() => new Vector3(), []);
  const tangent = useMemo(() => new Vector3(), []);
  useFrame(({ clock }) => {
    const t = secondsRef.current;
    const bob = clock.elapsedTime;
    const wakes: Wake[] = [];

    /* The ferry. */
    const u = ((((t * FERRY.speed) / routeLength) % 1) + 1) % 1;
    route.getPointAt(u, point);
    route.getTangentAt(u, tangent);
    const turn = Math.atan2(-tangent.z, tangent.x);
    const f = ferryRef.current;
    if (f !== null) {
      f.position.set(point.x, level + Math.sin(bob * 0.9) * 0.08, point.z);
      f.rotation.set(Math.sin(bob * 0.7) * 0.012, turn, 0, 'YXZ');
    }
    wakes.push({
      x: point.x,
      z: point.z,
      heading: Math.atan2(tangent.x, tangent.z),
      length: FERRY.length,
      beam: FERRY.beam,
      strength: 1,
    });
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const aboard: CrowdPerson[] = riders.flatMap(({ seat, look }, index) => {
      if (look === undefined) return [];
      return [
        {
          id: `gull-ferry-${String(index)}`,
          index,
          tier: 'middle' as const,
          x: point.x + seat.x * cos + seat.z * sin,
          z: point.z - seat.x * sin + seat.z * cos,
          facing: seat.facing + turn,
          speed: 0,
          activity: seat.sitting ? ('sitting' as const) : ('standing' as const),
          look,
          workwear: null,
          seatY: seat.sitting ? 0.45 : null,
          reason: null,
          floorY: level + FERRY_DECKS.upper,
        },
      ];
    });

    /* The speedboats and jet skis, fast, banking into their turns, a couple aboard each. */
    PLEASURE_CRAFT.forEach((c, i) => {
      const a = (t / c.period) * Math.PI * 2 + i * 1.7;
      const x = c.centre[0] + Math.cos(a) * c.radius[0];
      const z = c.centre[1] + Math.sin(a) * c.radius[1];
      const tx = -Math.sin(a) * c.radius[0];
      const tz = Math.cos(a) * c.radius[1];
      const yaw = Math.atan2(-tz, tx);
      const g = craftRefs.current[i];
      if (g) {
        g.position.set(x, level + 0.05 + Math.abs(Math.sin(bob * 3.1 + i)) * 0.08, z);
        g.rotation.set(-0.16, yaw, 0.07, 'YXZ');
      }
      const spec = BOAT_SPECS[c.kind];
      wakes.push({
        x,
        z,
        heading: Math.atan2(tx, tz),
        length: spec.length,
        beam: spec.beam,
        strength: 0.9,
      });
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      couples[i]?.forEach(({ seat, seatY, look }, k) => {
        if (look === undefined) return;
        aboard.push({
          id: `gull-couple-${String(i)}-${String(k)}`,
          index: 100 + i * 2 + k,
          tier: 'middle',
          x: x + seat.x * cy + seat.z * sy,
          z: z - seat.x * sy + seat.z * cy,
          facing: yaw + Math.PI / 2,
          speed: 0,
          activity: 'sitting',
          look,
          workwear: null,
          seatY,
          reason: null,
          floorY: level + seat.y,
        });
      });
    });
    ridersRef.current = aboard;

    /* The fishing boats on their circles. */
    OFFSHORE_FISHING.forEach((boat, i) => {
      const a = (t / boat.period) * Math.PI * 2 + i * 2.1;
      const x = boat.centre[0] + Math.cos(a) * boat.radius;
      const z = boat.centre[1] + Math.sin(a) * boat.radius;
      const tx = -Math.sin(a);
      const tz = Math.cos(a);
      const g = fishingRefs.current[i];
      if (g) {
        g.position.set(x, level + Math.sin(bob * 1.1 + i) * 0.14, z);
        g.rotation.set(Math.sin(bob * 0.9 + i) * 0.04, Math.atan2(-tz, tx), 0, 'YXZ');
      }
      wakes.push({
        x,
        z,
        heading: Math.atan2(tx, tz),
        length: BOAT_SPECS.fishing.length,
        beam: BOAT_SPECS.fishing.beam,
        strength: 0.7,
      });
    });

    /* The ship, across the horizon and round again. */
    const span = HORIZON_SHIP.toX - HORIZON_SHIP.fromX;
    const sx =
      HORIZON_SHIP.fromX + ((((t * HORIZON_SHIP.speed + HORIZON_SHIP.phase) % span) + span) % span);
    shipRef.current?.position.set(sx, level, HORIZON_SHIP.z);
    const cspan = CRUISE_SHIP.fromX - CRUISE_SHIP.toX;
    const cx =
      CRUISE_SHIP.fromX - ((((t * CRUISE_SHIP.speed + CRUISE_SHIP.phase) % cspan) + cspan) % cspan);
    if (cruiseRef.current) {
      cruiseRef.current.position.set(cx, level, CRUISE_SHIP.z);
      cruiseRef.current.rotation.y = Math.PI;
    }
    wakes.push({
      x: sx,
      z: HORIZON_SHIP.z,
      heading: Math.PI / 2,
      length: HORIZON_SHIP.length,
      beam: HORIZON_SHIP.beam,
      strength: 0.5,
    });
    const staged = boardingWakeRef.current;
    /* The ferry first, then the staged boat, then the rest, as many as the water reads. */
    const first = wakes[0];
    const ordered =
      staged === null || first === undefined ? wakes : [first, staged, ...wakes.slice(1)];
    wakesRef.current = ordered.slice(0, SEA_WAKE.max);
  });

  const ferryPaint = useMemo(
    () => ({ hull: FERRY.hull, canvas: SHIPPING_LINES.ferry.colour, accent: BOAT_PAINT.fender }),
    [],
  );
  const shipPaint = useMemo(
    () => ({
      hull: HORIZON_SHIP.hull,
      canvas: SHIPPING_LINES.cargo.colour,
      accent: BOAT_PAINT.fender,
    }),
    [],
  );
  const ferryPlate = useMemo(
    () => ({ name: FERRY.name, registration: FERRY.registration, dark: false, size: 2.2 }),
    [],
  );
  const shipPlate = useMemo(
    () => ({
      name: HORIZON_SHIP.name,
      registration: HORIZON_SHIP.registration,
      dark: true,
      size: 9,
    }),
    [],
  );
  const fishingPlates = useMemo(
    () =>
      OFFSHORE_FISHING.map((b) => ({
        name: b.name,
        registration: b.registration,
        dark: true,
        size: 1,
      })),
    [],
  );
  const fishingPaints = useMemo(
    () =>
      OFFSHORE_FISHING.map((_, i) => ({
        hull: BOAT_PAINT.fishingTopsides[i % BOAT_PAINT.fishingTopsides.length] ?? FERRY.band,
        canvas: BOAT_PAINT.net,
        accent: BOAT_PAINT.buoy,
      })),
    [],
  );

  const craftPaints = useMemo(
    () =>
      PLEASURE_CRAFT.map((c) => ({
        hull: c.paint,
        canvas: BOAT_PAINT.seat,
        accent: BOAT_PAINT.fender,
      })),
    [],
  );
  const craftPlates = useMemo(
    () =>
      PLEASURE_CRAFT.map((c) => ({
        name: c.name,
        registration: c.registration,
        dark: isDark(c.paint),
        size: c.kind === 'jetski' ? 0.45 : 0.8,
      })),
    [],
  );
  const cruisePaint = useMemo(
    () => ({
      hull: CRUISE_SHIP.hull,
      canvas: SHIPPING_LINES.cruise.colour,
      accent: BOAT_PAINT.buoy,
    }),
    [],
  );
  const cruisePlate = useMemo(
    () => ({
      name: CRUISE_SHIP.name,
      registration: CRUISE_SHIP.registration,
      dark: false,
      size: 7,
    }),
    [],
  );

  return (
    <group name="harbour-fleet">
      <group ref={ferryRef}>
        <BoatBody
          parts={ferry}
          materials={materials}
          paint={ferryPaint}
          spec={FERRY_SPEC}
          plate={ferryPlate}
        />
        <Livery
          line={SHIPPING_LINES.ferry}
          place={FERRY_LIVERY}
          hullInk={SHIPPING_LINES.ferry.colour}
        />
      </group>
      {fishing.map((parts, i) => (
        <group
          key={OFFSHORE_FISHING[i]?.name ?? i}
          ref={(g) => {
            fishingRefs.current[i] = g;
          }}
        >
          <BoatBody
            parts={parts}
            materials={materials}
            paint={fishingPaints[i] ?? ferryPaint}
            spec={BOAT_SPECS.fishing}
            plate={fishingPlates[i] ?? ferryPlate}
          />
        </group>
      ))}
      {craft.map((parts, i) => {
        const c = PLEASURE_CRAFT[i];
        if (c === undefined) return null;
        return (
          <group
            key={c.name}
            ref={(g) => {
              craftRefs.current[i] = g;
            }}
          >
            <BoatBody
              parts={parts}
              materials={materials}
              paint={craftPaints[i] ?? ferryPaint}
              spec={BOAT_SPECS[c.kind]}
              plate={craftPlates[i] ?? ferryPlate}
            />
          </group>
        );
      })}
      <group ref={cruiseRef}>
        <BoatBody
          parts={cruise}
          materials={materials}
          paint={cruisePaint}
          spec={CRUISE_SPEC}
          plate={cruisePlate}
        />
        <Livery
          line={SHIPPING_LINES.cruise}
          place={CRUISE_LIVERY}
          hullInk={SHIPPING_LINES.cruise.colour}
        />
      </group>
      <group ref={shipRef}>
        <Livery line={SHIPPING_LINES.cargo} place={CARGO_LIVERY} />
        <BoatBody
          parts={ship}
          materials={materials}
          paint={shipPaint}
          spec={SHIP_SPEC}
          plate={shipPlate}
        />
        <instancedMesh
          ref={boxes}
          args={[undefined, undefined, containers.length]}
          frustumCulled={false}
        >
          <boxGeometry args={[12.2, 2.55, 2.44]} />
          <meshStandardMaterial roughness={0.7} />
        </instancedMesh>
      </group>
    </group>
  );
}
