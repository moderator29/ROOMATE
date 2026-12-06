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
import {
  facingRadians,
  type DistrictLayout,
  type KitInstance,
  type MarketDef,
} from '@roomate/world';
import { InstancedParts } from './InstancedParts.tsx';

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
      const x = hall.x + stall.stand.x * cos + stall.stand.z * sin;
      const z = hall.z - stall.stand.x * sin + stall.stand.z * cos;
      const colour = colours[index % colours.length] ?? layout.def.palette.trim;
      stalls.push({
        part: 'stall',
        x,
        y: 0.55,
        z,
        rotationY: angle,
        tiltX: 0,
        sx: 3,
        sy: 1.1,
        sz: 1.5,
        colour: layout.def.palette.trim,
      });
      awnings.push({
        part: 'awning',
        x,
        y: 2.1,
        z,
        rotationY: angle,
        /* Leaning out over the counter, the way a stall's canopy does. */
        tiltX: -0.18,
        sx: 3.4,
        sy: 0.14,
        sz: 2.2,
        colour,
      });
    });

    return { stalls, awnings };
  }, [layout, market]);

  if (instances.stalls.length === 0) return null;

  return (
    <group>
      <InstancedParts part="stall" instances={instances.stalls} />
      <InstancedParts part="awning" instances={instances.awnings} />
    </group>
  );
}
