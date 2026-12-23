/**
 * Gull Point's harbour and seafront, whole (sea lead, 16 December 2026):
 * the quay, the mole and its lighthouse, the breakwater, the pontoons and
 * the moored boats, the cafes, the pier, the boats under way (ferry,
 * fishing boats, the ship on the horizon), the people about it all, and
 * how it sounds. The water itself is the beach's ocean (`GullBeach`), fed
 * the lamps, the calm basin and the wakes from here (`harbourWater`).
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BOARDING,
  COAST_CROWD_LITE,
  COAST_TOWN_SEA,
  CRUISE_SHIP,
  FERRY,
  HORIZON_SHIP,
  OFFSHORE_FISHING,
  PLEASURE_CRAFT,
  YACHTS,
} from '@roomate/content';
import { YardContext } from '../boats/BoatBody.tsx';
import { makeLettering } from '../boats/boatLettering.ts';
import { BoatYard } from '../boats/boatYard.ts';
import { useReleased } from '../../landscape/useReleased.ts';
import type { CrowdPerson } from '@roomate/sim';
import { Crowd } from '../../life/Crowd.tsx';
import { MergeLocal } from '../../coast/MergeLocal.tsx';
import { Fleet } from '../boats/Fleet.tsx';
import { Marina } from '../boats/Marina.tsx';
import { Yachts } from '../boats/Yachts.tsx';
import { useBoatMaterials } from '../boats/boatMaterials.ts';
import type { Wake } from '../Ocean.tsx';
import { Boarding } from './Boarding.tsx';
import { HarbourSound } from './HarbourSound.tsx';
import { HarbourWorks } from './HarbourWorks.tsx';
import { harbourBerths, harbourLamps } from './harbourLayout.ts';
import { useHarbourMaterials } from './harbourMaterials.ts';
import { harbourPeople } from './harbourPeople.ts';

/** The harbour's fixed parts are batched in strips this long. */
const HARBOUR_STRIP_METRES = 120;

/** Every boat that is not at a berth: the ferry, the two ships, the staged speedboat and the rest. */
const BOATS_AFLOAT = 4 + OFFSHORE_FISHING.length + PLEASURE_CRAFT.length + YACHTS.length;

interface HarbourProps {
  /** 0 by day to 1 at night: the lamps, the lantern and the windows come up. */
  readonly night: number;
  /** 0 dry to 1 in rain. */
  readonly wet: number;
  /** Share of the harbour's people drawn at this tier. */
  readonly peopleShare: number;
  /** The scene's clock, real seconds: the boats under way are placed from it. */
  readonly secondsRef: { readonly current: number };
  readonly wakesRef: { current: Wake[] };
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
  readonly rolesRef: { readonly current: ReadonlyMap<string, string> };
}

export function Harbour({
  night,
  wet,
  peopleShare,
  secondsRef,
  wakesRef,
  viewerRef,
  rolesRef,
}: HarbourProps): React.JSX.Element {
  const level = COAST_TOWN_SEA.level;
  const berths = useMemo(() => harbourBerths(), []);
  const lamps = useMemo(harbourLamps, []);
  const people = useMemo(
    () => harbourPeople(berths, level, peopleShare),
    [berths, level, peopleShare],
  );
  const peopleRef = useRef<readonly CrowdPerson[]>(people);
  peopleRef.current = people;
  const ridersRef = useRef<readonly CrowdPerson[]>([]);
  const ferryRef = useRef({ x: 0, z: 0 });
  const boardingWakeRef = useRef<Wake | null>(null);
  const boatMaterials = useBoatMaterials(night);
  /* Every name in the harbour in one atlas: the moored boats, the boats under way and the ships. */
  const lettering = useMemo(
    () =>
      makeLettering([
        ...berths.map((b) => [b.name, b.registration] as const),
        [FERRY.name, FERRY.registration],
        [HORIZON_SHIP.name, HORIZON_SHIP.registration],
        [CRUISE_SHIP.name, CRUISE_SHIP.registration],
        [BOARDING.name, BOARDING.registration],
        ...OFFSHORE_FISHING.map((b) => [b.name, b.registration] as const),
        ...PLEASURE_CRAFT.map((b) => [b.name, b.registration] as const),
        ...YACHTS.map((b) => [b.name, b.registration] as const),
      ]),
    [berths],
  );
  useEffect(() => () => lettering.texture?.dispose(), [lettering]);
  const yard = useMemo(
    () => new BoatYard(boatMaterials, lettering, berths.length + BOATS_AFLOAT),
    [boatMaterials, lettering, berths],
  );
  useReleased(yard, (gone) => {
    gone.dispose();
  });
  const materials = useHarbourMaterials(night, wet);

  useFrame(() => {
    const ferry = wakesRef.current[0];
    if (ferry === undefined) return;
    ferryRef.current.x = ferry.x;
    ferryRef.current.z = ferry.z;
  });

  return (
    <YardContext.Provider value={yard}>
      <group name="coast-harbour">
        {/* Re-baked when the light or the weather turns, so the batches carry the new glow and sheen. */}
        <MergeLocal
          key={`${String(Math.round(night * 4))}-${String(wet)}`}
          instances
          cell={HARBOUR_STRIP_METRES}
          oneShadow
        >
          <HarbourWorks materials={materials} lamps={lamps} berths={berths} />
        </MergeLocal>
        <primitive object={yard.group} />
        <Marina berths={berths} level={level} />
        <Fleet
          level={level}

          secondsRef={secondsRef}
          wakesRef={wakesRef}
          ridersRef={ridersRef}
          boardingWakeRef={boardingWakeRef}
        />
        <Yachts
          level={level}
          night={night}

          viewerRef={viewerRef}
          rolesRef={rolesRef}
        />
        <Boarding
          secondsRef={secondsRef}
          wakeRef={boardingWakeRef}
          viewerRef={viewerRef}
          rolesRef={rolesRef}
        />
        <Crowd
          peopleRef={peopleRef}
          capacity={people.length}
          viewerRef={viewerRef}
          rolesRef={rolesRef}
          lite={COAST_CROWD_LITE}
        />
        <Crowd
          peopleRef={ridersRef}
          capacity={20}
          viewerRef={viewerRef}
          rolesRef={rolesRef}
          lite={COAST_CROWD_LITE}
        />
        <HarbourSound night={night} wet={wet} ferryRef={ferryRef} />
      </group>
    </YardContext.Provider>
  );
}
