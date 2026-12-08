/**
 * The counters on the pavement, and the keepers behind them.
 *
 * What the art is matching, as CLAUDE.md §5 asks:
 * - **Apartment reference 04** for the material language: flat matte Lambert
 *   colour, chunky low-poly masses, visible slab thickness, no gloss. A
 *   stall built any other way would make the street read as a different game
 *   from the room.
 * - **Global reference 07 for density only**: what it teaches is that a
 *   street comes alive from variety of colour and silhouette along it, so
 *   every counter takes its awning colour from its own shop's facade and no
 *   two read the same from across the road.
 *
 * Five instanced meshes for every counter in the district — the counter, its
 * awning, its signboard, and the keeper's body and head — so adding a venue
 * costs matrix entries rather than draw calls. The keeper is two chunky
 * masses in that keeper's own colours: at this camera distance that is a
 * raccoon behind a counter, and it costs nothing to download.
 */

import { useMemo } from 'react';
import type { DistrictLayout, KitInstance } from '@roomate/world';
import { InstancedKit } from '../InstancedParts.tsx';
import { streetCounters } from './stands.ts';

interface VenueCountersProps {
  readonly layout: DistrictLayout;
}

/**
 * Heights in metres, measured against the raccoon's own 1.1 m.
 *
 * A counter at a raccoon's chest, an awning well clear of its ears, a
 * signboard above that on the shopfront. The first pass had all three a
 * third too big, which made every stall read as a shed and buried the
 * keeper behind its own counter.
 */
const COUNTER_TOP = 0.86;
const AWNING_AT = 2.34;
const SIGN_AT = 2.74;
/*
 * The keeper stands, and stands behind a counter: a body centred at 0.62
 * put his shoulders level with the counter top and the camera's own angle
 * hid the rest, so a shop read as an empty slab with a name on it. He is a
 * head and shoulders clear of it now, which is what you see of anybody
 * serving you.
 */
const BODY_AT = 0.95;
const BODY_HIGH = 1.5;
const HEAD_AT = 1.92;
/** The legs that hold the canopy up, out at the kerb. */
const LEG_HIGH = 2.2;

export function VenueCounters({ layout }: VenueCountersProps): React.JSX.Element | null {
  const parts = useMemo(() => {
    const counters: KitInstance[] = [];
    const awnings: KitInstance[] = [];
    const signs: KitInstance[] = [];
    const bodies: KitInstance[] = [];
    const heads: KitInstance[] = [];

    streetCounters(layout).forEach((counter, index) => {
      const { venue, x, z, facing, entrance, out } = counter;
      const width = venue.kind === 'market' ? 4.4 : 2.8;
      const { fur, outfit, trim } = venue.keeper.look;
      /*
       * The canopy takes the district's own awning palette rather than the
       * keeper's coat: a run of shopfronts has to read from across the road,
       * and painting every canopy in a dark outfit colour sent the whole row
       * to mud. The coat goes on the signboard instead, where it is small
       * and tells two shops apart up close.
       */
      /** Along the shopfront, at right angles to the way out. */
      const tangent = { x: -out.z, z: out.x };
      const canopies = layout.def.palette.awnings;
      const canopy = canopies[index % canopies.length] ?? trim;

      /** A point this far out from the shop door, towards the road. */
      const at = (metres: number): { x: number; z: number } => ({
        x: entrance.x + out.x * metres,
        z: entrance.z + out.z * metres,
      });

      /*
       * The market already has furniture. The market lane draws real stall
       * tables across the front of the hall, and putting a second counter,
       * canopy and board on top of them stacked two shops in one place and
       * buried the keeper behind a tabletop. So at the market only the
       * keeper is added: he stands at his own stall, and the stall is
       * theirs. Everywhere else the shopfront is drawn here.
       */
      const furnished = venue.kind !== 'market';

      if (furnished) {
        counters.push({
          part: 'stall',
          x,
          y: COUNTER_TOP / 2,
          z,
          rotationY: facing,
          tiltX: 0,
          sx: width,
          sy: COUNTER_TOP,
          sz: 0.9,
          colour: trim,
        });

        /*
         * A shallow canopy over the counter, not a roof over the whole stall.
         * The first one reached from the facade out past the counter, and at
         * this camera's angle it simply became a lid: the keeper stood under
         * it and could not be seen at all, which left every shop reading as a
         * painted slab with a name on it. It covers the goods now, and the
         * person serving stands in daylight between it and his own shopfront.
         */
        const canopyAt = at(0.95);
        awnings.push({
          part: 'awning',
          x: canopyAt.x,
          y: AWNING_AT,
          z: canopyAt.z,
          rotationY: facing,
          tiltX: -0.16,
          sx: width + 0.5,
          sy: 0.14,
          sz: 1.1,
          colour: canopy,
        });

        /* The name board, flat on the shopfront above the canopy. */
        const boardAt = at(-1.05);
        signs.push({
          part: 'sign',
          x: boardAt.x,
          y: SIGN_AT,
          z: boardAt.z,
          rotationY: facing,
          tiltX: 0,
          sx: width - 0.2,
          sy: 0.46,
          sz: 0.14,
          colour: outfit,
        });

        /*
         * Two legs at the canopy's front corners. Without them the canopy was
         * a coloured plate hanging in the air over a counter, which is what
         * made the whole row read as slabs rather than as shops.
         */
        const legOut = at(1.42);
        for (const side of [-1, 1]) {
          const half = ((width + 0.5) / 2 - 0.12) * side;
          bodies.push({
            part: 'post',
            x: legOut.x + tangent.x * half,
            y: LEG_HIGH / 2,
            z: legOut.z + tangent.z * half,
            rotationY: facing,
            tiltX: 0,
            sx: 0.12,
            sy: LEG_HIGH,
            sz: 0.12,
            colour: canopy,
          });
        }
      }

      /*
       * The keeper, between the shopfront and the counter, serving out. At
       * the market he steps to the end of his stall instead: the market
       * lane's tabletop is a low canopy, and standing him under it left a
       * torso with no head on it.
       */
      const middle = at(furnished ? 0.2 : 0.5);
      const keeperAt = furnished
        ? middle
        : { x: middle.x + tangent.x * 2.7, z: middle.z + tangent.z * 2.7 };
      bodies.push({
        part: 'post',
        x: keeperAt.x,
        y: BODY_AT,
        z: keeperAt.z,
        rotationY: facing,
        tiltX: 0,
        sx: 0.58,
        sy: BODY_HIGH,
        sz: 0.42,
        colour: outfit,
      });
      heads.push({
        part: 'crown',
        x: keeperAt.x,
        y: HEAD_AT,
        z: keeperAt.z,
        rotationY: facing,
        tiltX: 0,
        sx: 0.56,
        sy: 0.54,
        sz: 0.54,
        colour: fur,
      });
    });

    return { counters, awnings, signs, bodies, heads };
  }, [layout]);

  if (parts.counters.length === 0) return null;

  return (
    <group name="venue-counters">
      <InstancedKit
        instances={[
          ...parts.counters,
          ...parts.awnings,
          ...parts.signs,
          ...parts.bodies,
          ...parts.heads,
        ]}
      />
    </group>
  );
}
