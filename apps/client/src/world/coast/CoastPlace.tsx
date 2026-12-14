/**
 * Gull Point, the whole place: the track, the roads and the seawall, the
 * level crossing, the overhead line, the halt and the tram, and the houses
 * inland. Mounted by the review page; Lane 2 mounts the same component where
 * the shore sits in the city (`docs/design/coast/STATION.md` §7).
 */

import type { CrossingState } from '@roomate/sim';
import { Backdrop } from './Backdrop.tsx';
import { Crossing } from './Crossing.tsx';
import { Overhead } from './Overhead.tsx';
import { Roads } from './Roads.tsx';
import { Track } from './Track.tsx';
import { useCoastMaterials } from './coastMaterials.ts';

interface CoastPlaceProps {
  readonly night: boolean;
  readonly minuteRef: { readonly current: number };
  readonly crossingRef: { readonly current: CrossingState };
}

export function CoastPlace({ night, crossingRef }: CoastPlaceProps): React.JSX.Element {
  const m = useCoastMaterials(night);
  return (
    <group>
      <Track materials={m} />
      <Roads materials={m} crossingRef={crossingRef} />
      <Crossing materials={m} crossingRef={crossingRef} night={night} />
      <Overhead materials={m} />
      <Backdrop materials={m} />
    </group>
  );
}
