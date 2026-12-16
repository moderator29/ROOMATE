/**
 * The staged boarding, drawn (`boarding.ts`): the speedboat at its berth by
 * the gangway with its open cockpit, wheel and seats, and the couple who
 * walk down to it, take the wheel and drive it out of the harbour. The
 * boat hands the water its wake while it runs.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BOARDING,
  BOAT_PAINT,
  BOAT_SPECS,
  COAST_CROWD_LITE,
  COAST_TOWN_SEA,
} from '@roomate/content';
import { makeCitizens, type CrowdPerson } from '@roomate/sim';
import type { Group } from 'three';
import { Crowd } from '../../life/Crowd.tsx';
import { BoatBody } from '../boats/BoatBody.tsx';
import { HELM_SEAT_HEIGHT, buildBoat } from '../boats/boatKit.ts';
import type { BoatMaterials } from '../boats/boatMaterials.ts';
import { isDark } from './harbourLayout.ts';
import type { Wake } from '../Ocean.tsx';
import { boardingPose } from './boarding.ts';

const SPEC = BOAT_SPECS.speed;

export function Boarding({
  materials,
  secondsRef,
  wakeRef,
  viewerRef,
  rolesRef,
}: {
  readonly materials: BoatMaterials;
  readonly secondsRef: { readonly current: number };
  readonly wakeRef: { current: Wake | null };
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
  readonly rolesRef: { readonly current: ReadonlyMap<string, string> };
}): React.JSX.Element {
  const parts = useMemo(() => buildBoat(SPEC), []);
  const boat = useRef<Group>(null);
  const looks = useMemo(
    () =>
      makeCitizens(
        'gull-point-boarding',
        {
          ways: [],
          stations: [{ id: 'home', kind: 'home', x: 0, z: 0, facing: 0, way: 0, at: 0 }],
        },
        2,
      ),
    [],
  );
  const peopleRef = useRef<readonly CrowdPerson[]>([]);
  const paint = useMemo(
    () => ({ hull: BOARDING.paint, canvas: BOAT_PAINT.seat, accent: BOAT_PAINT.fender }),
    [],
  );
  const plate = useMemo(
    () => ({
      name: BOARDING.name,
      registration: BOARDING.registration,
      dark: isDark(BOARDING.paint),
      size: 0.85,
    }),
    [],
  );

  useFrame(({ clock }) => {
    const pose = boardingPose(secondsRef.current);
    const level = COAST_TOWN_SEA.level;
    const b = boat.current;
    if (b !== null) {
      const run = pose.boat.under;
      b.position.set(
        pose.boat.x,
        level + 0.03 + Math.sin(clock.elapsedTime * 1.4) * 0.04,
        pose.boat.z,
      );
      b.rotation.set(Math.sin(clock.elapsedTime * 1.1) * 0.02, pose.boat.yaw, -0.12 * run, 'YXZ');
    }
    wakeRef.current =
      pose.boat.under > 0
        ? {
            x: pose.boat.x,
            z: pose.boat.z,
            heading: pose.boat.yaw + Math.PI / 2,
            length: SPEC.length,
            beam: SPEC.beam,
            strength: pose.boat.under,
          }
        : null;
    peopleRef.current = pose.people.flatMap((p, i) => {
      const look = looks[i]?.look;
      if (look === undefined) return [];
      return [
        {
          id: `gull-boarding-${String(i)}`,
          index: 300 + i,
          tier: 'near' as const,
          x: p.x,
          z: p.z,
          facing: p.facing,
          speed: p.walking ? BOARDING.walkSpeed : 0,
          activity: p.sitting
            ? ('sitting' as const)
            : p.walking
              ? ('walking' as const)
              : ('standing' as const),
          look,
          workwear: null,
          seatY: p.sitting ? HELM_SEAT_HEIGHT : null,
          reason: null,
          floorY: p.y,
        },
      ];
    });
  });

  return (
    <group name="harbour-boarding">
      <group ref={boat}>
        <BoatBody parts={parts} materials={materials} paint={paint} spec={SPEC} plate={plate} />
      </group>
      <Crowd
        peopleRef={peopleRef}
        capacity={2}
        viewerRef={viewerRef}
        rolesRef={rolesRef}
        lite={COAST_CROWD_LITE}
      />
    </group>
  );
}
