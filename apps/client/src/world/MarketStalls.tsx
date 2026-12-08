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
import { MARKET_STALL } from '@roomate/content';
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

export function MarketStalls({ layout, market }: MarketStallsProps): React.JSX.Element | null {
  const instances = useMemo<{ stalls: KitInstance[]; awnings: KitInstance[] }>(() => {
    const hall = layout.buildings.find((building) => building.venue?.ref === market.id);
    const stalls: KitInstance[] = [];
    const awnings: KitInstance[] = [];
    if (hall === undefined) return { stalls, awnings };

    const angle = facingRadians(hall.facing);
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const colours = layout.def.palette.awnings;

    market.stalls.forEach((stall, index) => {
      /*
       * The counter stands behind the serving spot, not on it: `stand` is
       * where a purchase happens and a raccoon written onto it is inside
       * the stall to the waist. Half the counter's depth and a little
       * more, measured back along the way the customer faces.
       */
      const back = MARKET_STALL.depth / 2 + MARKET_STALL.setbackM;
      const localX = stall.stand.x - Math.sin(stall.stand.facing) * back;
      const localZ = stall.stand.z - Math.cos(stall.stand.facing) * back;
      const x = hall.x + localX * cos + localZ * sin;
      const z = hall.z - localX * sin + localZ * cos;
      const colour = colours[index % colours.length] ?? layout.def.palette.trim;
      stalls.push({
        part: 'stall',
        x,
        y: MARKET_STALL.height / 2,
        z,
        rotationY: angle,
        tiltX: 0,
        sx: MARKET_STALL.width,
        sy: MARKET_STALL.height,
        sz: MARKET_STALL.depth,
        colour: layout.def.palette.trim,
      });
      awnings.push({
        part: 'awning',
        x,
        y: MARKET_STALL.awningHeight,
        z,
        rotationY: angle,
        /* Leaning out over the counter, the way a stall's canopy does. */
        tiltX: MARKET_STALL.awningTilt,
        sx: MARKET_STALL.awningWidth,
        sy: 0.14,
        sz: MARKET_STALL.awningDepth,
        colour,
      });
    });

    return { stalls, awnings };
  }, [layout, market]);

  if (instances.stalls.length === 0) return null;

  return (
    <group>
      <InstancedKit instances={[...instances.stalls, ...instances.awnings]} />
    </group>
  );
}
