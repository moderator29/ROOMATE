/**
 * The people at the Overnight, through the one people-in-a-place system.
 *
 * Who belongs here at this hour is the sim's call (`fillPlace` in
 * `packages/sim/src/stay`: staff lead, seats first, an area's cap by the
 * hour). The result is handed to `PlacePeople` as an ordinary
 * `PlaceCrowdDef` — staff posted, guests as visitors who take a seat before
 * they stand, the porter and a guest in a towel as walkers — so the hotel
 * is drawn exactly as the Mend and the airport are.
 *
 * The one thing `PlacePeople` has no shape for is somebody in the water. A
 * swimmer is a raccoon at rest lowered into the pool, so the opaque water
 * hides him below the shoulders; that is drawn here, beside it.
 */

import { useMemo } from 'react';
import {
  OVERNIGHT_AREAS,
  OVERNIGHT_GUESTS,
  OVERNIGHT_PRIVATE_PLACES,
  OVERNIGHT_STAFF,
  OVERNIGHT_WALKERS,
  interiorAt,
  type GuestSlotDef,
  type PlaceCrowdDef,
  type VisitorDef,
} from '@roomate/content';
import { fillPlace, withinHours } from '@roomate/sim';
import { CharacterRig, type MotionRef } from '../../scene/CharacterRig.tsx';
import { PlacePeople } from '../people/PlacePeople.tsx';
import { useGameStore } from '../../game/store.ts';

const DEG = Math.PI / 180;
/** How far a swimmer stands below the deck: shoulders at the water line. */
const SWIM_SINK = -0.48;

/**
 * The hour the people follow. A screenshot run fixes the light with
 * `?hours=`; the people follow the same number so a night frame has the
 * night crowd. Otherwise it is the game's own clock.
 */
function devHour(): number | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('hours');
  const value = raw === null ? Number.NaN : Number(raw);
  return Number.isFinite(value) ? value : null;
}

const DEV_HOUR = devHour();

/** A guest slot as the shared system's visitor. */
function visitorOf(slot: GuestSlotDef): VisitorDef | null {
  const spot = slot.spot;
  const build = slot.build === undefined ? {} : { build: slot.build };
  if (spot.kind === 'seat')
    return { id: slot.id, model: slot.model, seats: [spot.objectId], ...build };
  if (spot.kind === 'stand') {
    return {
      id: slot.id,
      model: slot.model,
      seats: [],
      stand: { x: spot.x, z: spot.z, facing: spot.facing },
      busy: true,
      ...build,
    };
  }
  return null;
}

function Swimmer({ slot }: { readonly slot: GuestSlotDef }): React.JSX.Element | null {
  const motion = useMemo<MotionRef | null>(() => {
    if (slot.spot.kind !== 'swim') return null;
    return {
      current: {
        x: slot.spot.x,
        z: slot.spot.z,
        facing: slot.spot.facing * DEG,
        speed: 0,
        action: null,
      },
    };
  }, [slot]);
  if (motion === null) return null;
  return (
    <group position={[0, SWIM_SINK, 0]}>
      <CharacterRig characterId={slot.model} motion={motion} build={slot.build} />
    </group>
  );
}

/** Everyone at the Overnight who belongs in this place at this hour. */
export function OvernightPeople({ place }: { readonly place: string }): React.JSX.Element | null {
  const clockHour = useGameStore((s) => Math.floor(s.clock.minuteOfDay / 60));
  const hour = DEV_HOUR ?? clockHour;
  const plan = useMemo(() => {
    const interior = interiorAt(place);
    if (interior === null) return null;
    const crowd = fillPlace({
      place,
      hour,
      areas: OVERNIGHT_AREAS,
      staff: OVERNIGHT_STAFF,
      slots: OVERNIGHT_GUESTS,
      privatePlaces: OVERNIGHT_PRIVATE_PLACES,
    });
    const def: PlaceCrowdDef = {
      interior,
      posted: crowd.staff,
      visitors: crowd.guests.flatMap((slot) => {
        const visitor = visitorOf(slot);
        return visitor === null ? [] : [visitor];
      }),
      /* Staff lead here too: nobody walks a place that has no one on duty. */
      walkers:
        crowd.staff.length === 0
          ? []
          : OVERNIGHT_WALKERS.filter(
              (walker) => walker.place === place && withinHours(hour, walker.from, walker.to),
            ).map((walker) => walker.def),
    };
    return { def, swimmers: crowd.guests.filter((slot) => slot.spot.kind === 'swim') };
  }, [place, hour]);
  if (plan === null) return null;
  return (
    <>
      <PlacePeople crowd={plan.def} />
      {plan.swimmers.map((slot) => (
        <Swimmer key={slot.id} slot={slot} />
      ))}
    </>
  );
}
