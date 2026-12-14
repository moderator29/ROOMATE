/**
 * The people at the Lantern: the staff at their posts, and the guests the
 * hour puts on its seats, loungers, steps and in the pool.
 *
 * Who is here is decided by `fillPlace` in `packages/sim/src/stay`: staff
 * lead, seats first, never past an area's cap. This only draws them, on the
 * cast's own models and clips, through the same rest anchors a player
 * settles onto. A swimmer is a raccoon at rest with the pool's water over
 * the lower half of him: the rig is lowered into the water and the water's
 * opaque body hides the rest.
 */

import { useMemo, useRef } from 'react';
import {
  INTERIORS,
  LANTERN_AREAS,
  LANTERN_GUESTS,
  LANTERN_PRIVATE_PLACES,
  LANTERN_STAFF,
  type GuestSlotDef,
  type InteriorObjectDef,
  type StaffDef,
} from '@roomate/content';
import { fillPlace, restFrame } from '@roomate/sim';
import { CharacterRig, type Motion, type MotionRef } from '../../scene/CharacterRig.tsx';
import { useGameStore } from '../../game/store.ts';

const DEG = Math.PI / 180;
/** How far a swimmer stands below the deck: shoulders at the water line. */
const SWIM_SINK = -0.48;

/** Every object in every interior, by id, for the seats guests settle on. */
const OBJECTS: ReadonlyMap<string, InteriorObjectDef> = new Map(
  Object.values(INTERIORS).flatMap((interior) =>
    interior.objects.map((object) => [object.id, object] as const),
  ),
);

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

function Staff({ member }: { readonly member: StaffDef }): React.JSX.Element {
  const motion = useRef<Motion>({
    x: member.x,
    z: member.z,
    facing: member.facing * DEG,
    speed: 0,
    action: member.busy ? 'stand-use' : null,
  });
  return <CharacterRig characterId={member.model} motion={motion} build={member.build} />;
}

function Guest({ slot }: { readonly slot: GuestSlotDef }): React.JSX.Element | null {
  const motion = useMemo<MotionRef | null>(() => {
    const spot = slot.spot;
    if (spot.kind === 'seat') {
      const anchor = OBJECTS.get(spot.objectId)?.restAt?.[spot.seat];
      if (anchor === undefined) return null;
      const frame = restFrame(anchor);
      return {
        current: {
          x: anchor.x,
          z: anchor.z,
          facing: frame.facing,
          speed: 0,
          action: anchor.pose,
          rest: frame,
        },
      };
    }
    return {
      current: { x: spot.x, z: spot.z, facing: spot.facing * DEG, speed: 0, action: null },
    };
  }, [slot]);
  if (motion === null) return null;
  const rig = <CharacterRig characterId={slot.model} motion={motion} build={slot.build} />;
  if (slot.spot.kind !== 'swim') return rig;
  /* In the water: lowered so the pool's surface is at his shoulders. */
  return <group position={[0, SWIM_SINK, 0]}>{rig}</group>;
}

/** Everyone at the Lantern who belongs in this place at this hour. */
export function LanternPeople({ place }: { readonly place: string }): React.JSX.Element {
  const clockHour = useGameStore((s) => Math.floor(s.clock.minuteOfDay / 60));
  const hour = DEV_HOUR ?? clockHour;
  const crowd = useMemo(
    () =>
      fillPlace({
        place,
        hour,
        areas: LANTERN_AREAS,
        staff: LANTERN_STAFF,
        slots: LANTERN_GUESTS,
        privatePlaces: LANTERN_PRIVATE_PLACES,
      }),
    [place, hour],
  );
  return (
    <>
      {crowd.staff.map((member) => (
        <Staff key={member.id} member={member} />
      ))}
      {crowd.guests.map((slot) => (
        <Guest key={slot.id} slot={slot} />
      ))}
    </>
  );
}
