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
import { InstancedParts } from '../InstancedParts.tsx';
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
const AWNING_AT = 2.2;
const SIGN_AT = 2.74;
const BODY_AT = 0.62;
const HEAD_AT = 1.3;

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
      const canopies = layout.def.palette.awnings;
      const canopy = canopies[index % canopies.length] ?? trim;

      /** A point this far out from the shop door, towards the road. */
      const at = (metres: number): { x: number; z: number } => ({
        x: entrance.x + out.x * metres,
        z: entrance.z + out.z * metres,
      });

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
       * The canopy starts at the facade and reaches out past the counter,
       * which is what makes the three parts read as one shopfront rather
       * than as slabs floating on a pavement. Its depth is measured, not
       * guessed: the wall is about a metre behind the door point and the
       * counter's far edge about one and a half in front of it.
       */
      const canopyAt = at(-0.1);
      awnings.push({
        part: 'awning',
        x: canopyAt.x,
        y: AWNING_AT,
        z: canopyAt.z,
        rotationY: facing,
        tiltX: -0.16,
        sx: width + 0.5,
        sy: 0.14,
        sz: 2.4,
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

      /* The keeper, between the shopfront and the counter, serving out. */
      const keeperAt = at(0.15);
      bodies.push({
        part: 'post',
        x: keeperAt.x,
        y: BODY_AT,
        z: keeperAt.z,
        rotationY: facing,
        tiltX: 0,
        sx: 0.58,
        sy: 1.3,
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
      <InstancedParts part="stall" instances={parts.counters} />
      <InstancedParts part="awning" instances={parts.awnings} />
      <InstancedParts part="sign" instances={parts.signs} />
      <InstancedParts part="post" instances={parts.bodies} />
      <InstancedParts part="crown" instances={parts.heads} />
    </group>
  );
}
