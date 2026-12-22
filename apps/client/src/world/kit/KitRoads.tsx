/**
 * A district's roads from its road network, with everything that stands on
 * them: the road kit's carriageways, kerbs, footways, crossings, paint and
 * drains, the furniture on the kerb line, the lamps that light the surface
 * after dark, and the signals. One component, so a new district's streets
 * are a list of nodes and segments and nothing else.
 */

import { useMemo, useRef } from 'react';
import type { RoadNetwork } from '@roomate/content';
import { layoutRoads, type RoadLayout } from '../road/layout.ts';
import { fixtureParts } from '../road/RoadFixtures.tsx';
import { RoadKit, useRoadLights, type RoadLight } from '../road/RoadKit.tsx';
import { signalPoles } from '../road/signalPoles.ts';
import { streetPieces } from '../road/furnish.ts';
import { StreetFurniture } from '../road/StreetFurniture.tsx';
import { roadLightsOf } from '../road/Streetlights.tsx';
import { streetlightSpots } from '../road/streetlights.ts';
import { signalBodyParts, TrafficSignals } from '../road/TrafficSignals.tsx';
import type { P2 } from '../road/geometry2d.ts';

export interface KitRoadsProps {
  readonly network: RoadNetwork;
  /** Doors on the kerb line, kept clear of furniture. */
  readonly doors: readonly P2[];
  /** How far up the night is, 0 to 1. */
  readonly night: number;
  /** Signal seconds now, read each frame. */
  readonly seconds: () => number;
  readonly wetness?: number;
  /** More lights on the road's surface: shopfronts, a plaza's lamps. */
  readonly extraLights?: readonly RoadLight[];
}

/** The laid-out roads of a network, for whoever else needs the kerbs and lanes. */
export function useKitRoadLayout(network: RoadNetwork): RoadLayout {
  return useMemo(() => layoutRoads(network), [network]);
}

export function KitRoads({
  network,
  doors,
  night,
  seconds,
  wetness = 0,
  extraLights,
}: KitRoadsProps): React.JSX.Element {
  const roads = useKitRoadLayout(network);
  const poles = useMemo(() => signalPoles(roads), [roads]);
  const bodies = useMemo(
    () => [...signalBodyParts(poles), ...fixtureParts(roads.fixtures)],
    [poles, roads],
  );
  const lamps = useMemo(() => streetlightSpots(roads, doors), [roads, doors]);
  const pieces = useMemo(() => streetPieces(roads, doors), [roads, doors]);
  const lampLights = useMemo(() => roadLightsOf(lamps), [lamps]);
  const signalLights = useRef<readonly RoadLight[]>([]);
  useRoadLights(() => [
    ...lampLights.map((light) => ({ ...light, intensity: light.intensity * night })),
    ...(extraLights ?? []).map((light) => ({ ...light, intensity: light.intensity * night })),
    ...signalLights.current,
  ]);
  return (
    <group name="kit-roads">
      <RoadKit layout={roads} wetness={wetness} />
      <StreetFurniture pieces={pieces} lamps={lamps} on={night} extra={bodies} />
      <TrafficSignals poles={poles} seconds={seconds} lightsOut={signalLights} />
    </group>
  );
}
