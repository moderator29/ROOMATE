/**
 * The passing crowd in a place (`placeBustle.ts`), drawn by the street's
 * crowd renderer: instanced, a far figure past the tier's `crowdLiteM`,
 * the things in their hands one draw call a kind. `PlacePeople` mounts it
 * for any place whose crowd declares a `bustle`, so a new place gets its
 * passers-by from its data alone.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { PlaceCrowdDef } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { Crowd } from '../life/Crowd.tsx';
import { spotsOfKind, type CharacterSpot } from '../presence/characterSpots.ts';
import { createPlaceBustle, type PlaceBustle as Bustle } from './placeBustle.ts';
import { regularsOf, type Regulars } from './regulars.ts';
import { useProfile } from '../../state/profile.ts';
import { useCrowdLite } from '../life/useCrowdLite.ts';

const NO_ROLES: ReadonlyMap<string, string> = new Map();
const NOBODY: Regulars = { people: [], models: new Map() };

function Drawn({
  bustle,
  regulars,
}: {
  readonly bustle: Bustle;
  readonly regulars: Regulars;
}): React.JSX.Element {
  const minuteOfDay = useGameStore((state) => state.clock.minuteOfDay);
  const hour = useRef(minuteOfDay / 60);
  hour.current = minuteOfDay / 60;
  const seconds = useRef(0);
  const peopleRef = useRef<readonly CrowdPerson[]>(regulars.people);
  const castRef = useRef(regulars.models);
  castRef.current = regulars.models;
  const all = useRef<CrowdPerson[]>([]);
  const rolesRef = useRef(NO_ROLES);
  const lite = useCrowdLite();
  const viewerRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const players = useRef<CharacterSpot[]>([]);

  useFrame((_, delta) => {
    seconds.current += Math.min(delta, 0.1);
    bustle.step(seconds.current, hour.current);
    all.current.length = 0;
    all.current.push(...regulars.people, ...bustle.people);
    peopleRef.current = all.current;
    const player = spotsOfKind('player', players.current)[0];
    if (player !== undefined) {
      viewerRef.current.x = player.x;
      viewerRef.current.z = player.z;
    }
  });

  return (
    <Crowd
      peopleRef={peopleRef}
      capacity={bustle.capacity + regulars.people.length}
      viewerRef={viewerRef}
      rolesRef={rolesRef}
      castRef={castRef}
      lite={lite}
    />
  );
}

export function PlaceBustle({
  crowd,
}: {
  readonly crowd: PlaceCrowdDef;
}): React.JSX.Element | null {
  const bustle = useMemo(() => createPlaceBustle(crowd), [crowd]);
  const player = useProfile((state) => state.characterId);
  const regulars = useMemo(
    () => (crowd.together === true ? regularsOf(crowd, player) : NOBODY),
    [crowd, player],
  );
  return bustle === null ? null : <Drawn bustle={bustle} regulars={regulars} />;
}
