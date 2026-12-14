/**
 * The market's stalls, standing where the market data says they stand.
 *
 * The market is a place and its stalls are the thing a raccoon walks up to,
 * so they are drawn from the same `MarketDef` the purchase rules read. One
 * record, one price, one counter: the stall you stand at is the stall you
 * buy from, and neither can drift from the other.
 *
 * Stall positions are given in the market building's own local metres, which
 * is the same convention `PlaceNode.arrival` uses, so they move with the
 * building the generator put them in.
 */

import { useMemo } from 'react';
import { BUILD_SCALE, MARKET_STALL_BUILT } from '@roomate/content';
import {
  facingRadians,
  type DistrictLayout,
  type KitInstance,
  type MarketDef,
} from '@roomate/world';
import { InstancedKit } from './InstancedParts.tsx';

interface MarketStallsProps {
  readonly layout: DistrictLayout;
  readonly market: MarketDef;
}

/**
 * Every stall on the market's frontage, as kit instances.
 *
 * A pure function of the layout and the market, so the street can fold them
 * into the district's own batches: a stall's counter is a `stall` part and
 * its legs are `post`s, and drawn in the same instanced mesh as the
 * district's they cost matrices and not one draw call.
 */
export function marketStallInstances(
  layout: DistrictLayout,
  market: MarketDef,
): readonly KitInstance[] {
  const hall = layout.buildings.find((building) => building.venue?.ref === market.id);
  const stalls: KitInstance[] = [];
  const awnings: KitInstance[] = [];
  const legs: KitInstance[] = [];
  if (hall === undefined) return [];

  const angle = facingRadians(hall.facing);
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const colours = layout.def.palette.awnings;

  market.stalls.forEach((stall, index) => {
    /*
     * The counter stands behind the serving spot, not on it: `stand` is
     * where a purchase happens and a raccoon written onto it is inside
     * the stall to the waist. Half the counter's depth and a little
     * more, measured **along the way the customer faces** — which is
     * towards the hall, because they are facing the person serving them.
     *
     * The sign was the other way round until 9 December, which put the
     * counter on the street side of the spot: the keeper then stood
     * inside the hall and the crowd queued in the gutter, with the
     * counter drawn through them. That is the frame at
     * `docs/screens/street/day-market-stalls-844x390.jpg`.
     */
    const back = MARKET_STALL_BUILT.depth / 2 + MARKET_STALL_BUILT.setbackM;
    const localX = stall.stand.x + Math.sin(stall.stand.facing) * back;
    const localZ = stall.stand.z + Math.cos(stall.stand.facing) * back;
    const x = hall.x + localX * cos + localZ * sin;
    const z = hall.z - localX * sin + localZ * cos;
    const colour = colours[index % colours.length] ?? layout.def.palette.trim;
    stalls.push({
      part: 'stall',
      x,
      y: MARKET_STALL_BUILT.height / 2,
      z,
      rotationY: angle,
      tiltX: 0,
      sx: MARKET_STALL_BUILT.width,
      sy: MARKET_STALL_BUILT.height,
      sz: MARKET_STALL_BUILT.depth,
      colour: layout.def.palette.trim,
    });
    awnings.push({
      part: 'awning',
      x,
      y: MARKET_STALL_BUILT.awningHeight,
      z,
      rotationY: angle,
      /* Leaning out over the counter, the way a stall's canopy does. */
      tiltX: MARKET_STALL_BUILT.awningTilt,
      sx: MARKET_STALL_BUILT.awningWidth,
      sy: 0.14 * BUILD_SCALE,
      sz: MARKET_STALL_BUILT.awningDepth,
      colour,
    });
    /*
     * The cloth across the front of the counter, in the canopy's own
     * colour, so a stall is one object rather than a white slab with a
     * coloured shelf floating over it.
     */
    /* Out of the stall's front, towards the street: the same convention
         the kit uses, where `v` is positive out of a building's face. */
    const front = MARKET_STALL_BUILT.depth / 2 + MARKET_STALL_BUILT.valanceProud;
    stalls.push({
      part: 'stall',
      x: x + Math.sin(angle) * front,
      y: MARKET_STALL_BUILT.valanceDrop / 2,
      z: z + Math.cos(angle) * front,
      rotationY: angle,
      tiltX: 0,
      sx: MARKET_STALL_BUILT.width - 0.1 * BUILD_SCALE,
      sy: MARKET_STALL_BUILT.valanceDrop,
      sz: 0.06 * BUILD_SCALE,
      colour,
    });
    /*
     * And the two legs that hold the canopy up, at the counter's front
     * corners. A canopy on nothing is the loudest unfinished thing on
     * the frontage, and a leg is a `post`, which the district already
     * batches: two more matrices a stall and no draw call.
     */
    for (const side of [-1, 1] as const) {
      const alongU = side * (MARKET_STALL_BUILT.width / 2 - MARKET_STALL_BUILT.legThick);
      const outV = MARKET_STALL_BUILT.depth / 2;
      legs.push({
        part: 'post',
        x: x + alongU * cos + Math.sin(angle) * outV,
        y: MARKET_STALL_BUILT.awningHeight / 2,
        z: z - alongU * sin + Math.cos(angle) * outV,
        rotationY: angle,
        tiltX: 0,
        sx: MARKET_STALL_BUILT.legThick,
        sy: MARKET_STALL_BUILT.awningHeight,
        sz: MARKET_STALL_BUILT.legThick,
        colour: layout.def.palette.trim,
      });
    }
  });

  return [...stalls, ...awnings, ...legs];
}

export function MarketStalls({ layout, market }: MarketStallsProps): React.JSX.Element | null {
  const instances = useMemo(() => marketStallInstances(layout, market), [layout, market]);
  if (instances.length === 0) return null;
  return <InstancedKit instances={instances} />;
}
