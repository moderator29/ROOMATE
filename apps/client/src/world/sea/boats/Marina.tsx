/**
 * The moored boats: every berth from `harbourBerths`, each bobbing, rolling
 * and pitching on its own phase, gently, the way a boat on a calm berth
 * does. Their bodies are drawn in the harbour's yard (`boatYard.ts`).
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { BOAT_PAINT, BOAT_SPECS, type BoatKind } from '@roomate/content';
import { BoatBody } from './BoatBody.tsx';
import { buildBoat, type BoatParts } from './boatKit.ts';
import type { Berth } from '../harbour/harbourLayout.ts';

const KINDS: readonly BoatKind[] = ['sail', 'motor', 'fishing', 'yacht', 'speed'];

/** How a moored boat moves: metres and radians, and the cycle in seconds. */
const BOB = { heave: 0.06, roll: 0.035, pitch: 0.012, period: 4.2 } as const;

/** A moored boat's name is a little larger than its hull would give it: it is read from the quay. */
const PLATE_SIZE = 1.063;

export function Marina({
  berths,
  level,
}: {
  readonly berths: readonly Berth[];
  readonly level: number;
}): React.JSX.Element {
  const parts = useMemo(
    () =>
      Object.fromEntries(KINDS.map((kind) => [kind, buildBoat(BOAT_SPECS[kind])])) as Record<
        BoatKind,
        BoatParts
      >,
    [],
  );
  const boats = useMemo(
    () =>
      berths.map((berth) => ({
        berth,
        paint: {
          hull: berth.topsides,
          canvas: berth.kind === 'fishing' ? BOAT_PAINT.net : BOAT_PAINT.sailCover,
          accent: berth.kind === 'fishing' ? BOAT_PAINT.buoy : BOAT_PAINT.fender,
        },
        plate: {
          name: berth.name,
          registration: berth.registration,
          dark: berth.darkHull,
          size: PLATE_SIZE,
        },
      })),
    [berths],
  );
  const places = useRef<(Group | null)[]>([]);
  useFrame(({ clock }) => {
    const w = (Math.PI * 2) / BOB.period;
    const t = clock.elapsedTime * w;
    boats.forEach(({ berth }, i) => {
      const place = places.current[i];
      if (!place) return;
      place.position.set(berth.x, level + Math.sin(t + berth.phase) * BOB.heave, berth.z);
      place.rotation.set(
        Math.sin(t * 0.83 + berth.phase * 1.7) * BOB.roll,
        berth.heading,
        Math.sin(t * 1.21 + berth.phase * 0.6) * BOB.pitch,
        'YXZ',
      );
    });
  });
  return (
    <group name="harbour-marina">
      {boats.map(({ berth, paint, plate }, i) => (
        <group
          key={`${berth.name}|${berth.registration}`}
          ref={(place) => {
            places.current[i] = place;
          }}
        >
          <BoatBody
            parts={parts[berth.kind]}
            paint={paint}
            spec={BOAT_SPECS[berth.kind]}
            plate={plate}
          />
        </group>
      ))}
    </group>
  );
}
