/**
 * A road network, drawn: the road kit's one entry point for a scene.
 *
 * Give it a `RoadNetwork` (content data) and it lays out, builds and draws
 * the whole thing, a few tiles for each of its seven materials. Lights on the road
 * (streetlamps, signal heads, shop fronts) are handed in as plain points
 * and reach the road's materials through `useRoadLights`, not as scene
 * lights, so a street of thirty lamps costs no more draw calls than a street
 * of none.
 */

import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color } from 'three';
import { ROAD_LIGHTS, type RoadNetwork } from '@roomate/content';
import { stillCaster } from '../../render/stillCasters.ts';
import { buildRoadGeometry, type RoadPart } from './buildRoad.ts';
import { layoutRoads, type RoadLayout } from './layout.ts';
import { nearestLights } from './nearestLights.ts';
import { streamRoadAssets } from './roadAssets.ts';
import { roadMaterials, roadUniforms, setRoadWetness } from './roadMaterials.ts';

const CASTS: ReadonlySet<RoadPart> = new Set(['kerb']);
const ORDER: readonly RoadPart[] = [
  'asphalt',
  'gutter',
  'paint',
  'kerb',
  'verge',
  'paving',
  'tactile',
];

/** The layout for a network, memoised on the network object. */
export function useRoadLayout(network: RoadNetwork): RoadLayout {
  return useMemo(() => layoutRoads(network), [network]);
}

export function RoadKit({
  layout,
  wetness = 0,
}: {
  readonly layout: RoadLayout;
  readonly wetness?: number;
}): React.JSX.Element {
  const geometries = useMemo(() => buildRoadGeometry(layout), [layout]);
  const materials = roadMaterials();
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    void streamRoadAssets(gl);
  }, [gl]);
  useEffect(() => setRoadWetness(wetness), [wetness]);
  useEffect(
    () => () => {
      for (const tiles of Object.values(geometries)) for (const tile of tiles) tile.dispose();
    },
    [geometries],
  );
  return (
    <group>
      {ORDER.flatMap((part) =>
        (geometries[part] ?? []).map((tile) => (
          <mesh
            key={tile.id}
            ref={stillCaster}
            geometry={tile}
            material={materials[part]}
            receiveShadow
            castShadow={CASTS.has(part)}
          />
        )),
      )}
    </group>
  );
}

/** A light that falls on the road. */
export interface RoadLight {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly colour: string;
  readonly intensity: number;
  readonly range: number;
  /** Cosine of the cone about straight down, or `null` for all round. */
  readonly coneCos: number | null;
}

/**
 * Feed the nearest lights to the road's shared uniforms, every frame, in
 * view space (where three lights a surface). The nearest to the camera win.
 * A function `source` is read each frame, so lights that change (a signal
 * going red, lamps coming up at dusk) need no re-render, and its intensities
 * are final; a fixed list is scaled by `on`.
 */
export function useRoadLights(
  source: readonly RoadLight[] | (() => readonly RoadLight[]),
  /** For a fixed list: how far up the lights are, 0 to 1. */
  on = 1,
): void {
  const colours = useMemo(() => new Map<string, Color>(), []);
  const nearest = useMemo<number[]>(() => [], []);
  useFrame(({ camera }) => {
    const u = roadUniforms;
    const fixed = typeof source !== 'function';
    const lights = fixed ? source : source();
    const scale = fixed ? on : 1;
    camera.updateMatrixWorld();
    const { x, z } = camera.position;
    const count = scale > 0 ? nearestLights(lights, x, z, ROAD_LIGHTS.maxLights, nearest) : 0;
    for (let slot = 0; slot < count; slot += 1) {
      const l = lights[nearest[slot] ?? -1];
      const pos = u.uRoadLightPos.value[slot];
      const col = u.uRoadLightColor.value[slot];
      if (!l || !pos || !col) continue;
      let c = colours.get(l.colour);
      if (!c) {
        c = new Color(l.colour);
        colours.set(l.colour, c);
      }
      pos.set(l.x, l.y, l.z).applyMatrix4(camera.matrixWorldInverse);
      const strength = l.intensity * scale;
      col.set(c.r * strength, c.g * strength, c.b * strength, l.coneCos ?? -2);
      u.uRoadLightRange.value[slot] = l.range;
    }
    u.uRoadLightCount.value = count;
  });
}
