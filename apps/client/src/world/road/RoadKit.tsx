/**
 * A road network, drawn: the road kit's one entry point for a scene.
 *
 * Give it a `RoadNetwork` (content data) and it lays out, builds and draws
 * the whole thing in seven meshes, one per material. Lights on the road
 * (streetlamps, signal heads, shop fronts) are handed in as plain points
 * and reach the road's materials through `useRoadLights`, not as scene
 * lights, so a street of thirty lamps costs no more draw calls than a street
 * of none.
 */

import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, Vector3 } from 'three';
import { ROAD_LIGHTS, type RoadNetwork } from '@roomate/content';
import { buildRoadGeometry, type RoadPart } from './buildRoad.ts';
import { layoutRoads, type RoadLayout } from './layout.ts';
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
      for (const g of Object.values(geometries)) g.dispose();
    },
    [geometries],
  );
  return (
    <group>
      {ORDER.map((part) => {
        const geometry = geometries[part];
        if (!geometry) return null;
        return (
          <mesh
            key={part}
            geometry={geometry}
            material={materials[part]}
            receiveShadow
            castShadow={CASTS.has(part)}
          />
        );
      })}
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
  const scratch = useMemo(() => new Vector3(), []);
  useFrame(({ camera }) => {
    const u = roadUniforms;
    const all =
      typeof source === 'function'
        ? source()
        : source.map((l) => ({ ...l, intensity: l.intensity * on }));
    const lights = all.filter((l) => l.intensity > 0.001);
    camera.updateMatrixWorld();
    const cam = camera.position;
    const order = lights
      .map((l, i) => ({ i, d: (l.x - cam.x) ** 2 + (l.z - cam.z) ** 2 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, ROAD_LIGHTS.maxLights);
    order.forEach(({ i }, slot) => {
      const l = lights[i];
      const pos = u.uRoadLightPos.value[slot];
      const col = u.uRoadLightColor.value[slot];
      if (!l || !pos || !col) return;
      let c = colours.get(l.colour);
      if (!c) {
        c = new Color(l.colour);
        colours.set(l.colour, c);
      }
      scratch.set(l.x, l.y, l.z).applyMatrix4(camera.matrixWorldInverse);
      pos.copy(scratch);
      col.set(c.r * l.intensity, c.g * l.intensity, c.b * l.intensity, l.coneCos ?? -2);
      u.uRoadLightRange.value[slot] = l.range;
    });
    u.uRoadLightCount.value = order.length;
  });
}
