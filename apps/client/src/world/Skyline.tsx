/**
 * The city past the district's edge: one instanced mesh of towers in haze.
 *
 * One draw call. Each tower is a box with a generated window grid on its
 * sides — floors and bays at the scale of the district's own buildings — so
 * at the end of a street it reads as a city block rather than as a slab.
 * By night the same grid is the emissive map, and the panes come up with
 * the lamps.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  Color,
  DataTexture,
  type InstancedMesh,
  LinearMipmapLinearFilter,
  Matrix4,
  MeshStandardMaterial,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
} from 'three';
import { CITY_SKYLINE } from '@roomate/content';
import { detailShaderPatch } from './detailMap.ts';
import { skylineTowers, type Bounds } from './skyline.ts';

/** Pixels in one tile of the window grid: one floor, one bay. */
const CELL = 16;
/** Bays and floors in the generated tile, so the grid does not repeat by eye. */
const BAYS = 8;
/** One bay is three metres wide and one floor three and a bit tall. */
const TILES_PER_METRE = 1 / (3.1 * BAYS);

/**
 * A facade of windows: light frames, dark panes, a few panes lit. Values
 * are a hash of the cell, never `Math.random`, so it is the same everywhere.
 */
function windowGrid(): { colour: DataTexture; glow: DataTexture } {
  const size = CELL * BAYS;
  const colour = new Uint8Array(size * size * 4);
  const glow = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const cx = Math.floor(x / CELL);
      const cy = Math.floor(y / CELL);
      const ix = x % CELL;
      const iy = y % CELL;
      const pane = ix >= 3 && ix <= 12 && iy >= 4 && iy <= 13;
      const hash = Math.imul((cx * 73_856_093) ^ (cy * 19_349_663), 83_492_791) >>> 0;
      const lit = pane && hash % 5 === 0;
      const at = (y * size + x) * 4;
      const value = pane ? 92 + (hash % 24) : 236;
      colour[at] = value;
      colour[at + 1] = value;
      colour[at + 2] = pane ? value + 14 : value;
      colour[at + 3] = 255;
      glow[at] = lit ? 255 : 0;
      glow[at + 1] = lit ? 214 : 0;
      glow[at + 2] = lit ? 150 : 0;
      glow[at + 3] = 255;
    }
  }
  const make = (data: Uint8Array): DataTexture => {
    const texture = new DataTexture(data, size, size, RGBAFormat);
    texture.colorSpace = SRGBColorSpace;
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  };
  return { colour: make(colour), glow: make(glow) };
}

const UNIT = new BoxGeometry(1, 1, 1);

interface SkylineProps {
  readonly bounds: Bounds;
  /** The district's haze, which the far towers lean towards. */
  readonly haze: Color;
  /** 0 by day, 1 at night: how far up the lit panes are. */
  readonly night: number;
}

export function Skyline({ bounds, haze, night }: SkylineProps): React.JSX.Element {
  const ref = useRef<InstancedMesh>(null);
  const towers = useMemo(() => skylineTowers(bounds), [bounds]);
  const material = useMemo(() => {
    const grid = windowGrid();
    const made = new MeshStandardMaterial({
      map: grid.colour,
      emissiveMap: grid.glow,
      emissive: new Color(0xffffff),
      emissiveIntensity: 0,
      roughness: 0.6,
      metalness: 0.1,
    });
    made.onBeforeCompile = (shader) => {
      detailShaderPatch(shader, { value: TILES_PER_METRE });
    };
    return made;
  }, []);
  material.emissiveIntensity = Math.min(1, Math.max(0, night)) * CITY_SKYLINE.nightGlow;

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    const matrix = new Matrix4();
    const tint = new Color();
    const base = CITY_SKYLINE.tints.map((hex) => new Color(hex));
    towers.forEach((tower, index) => {
      matrix.makeScale(tower.width, tower.height, tower.depth);
      matrix.setPosition(tower.x, tower.height / 2, tower.z);
      mesh.setMatrixAt(index, matrix);
      const pick = base[Math.floor(tower.shade * base.length) % base.length] ?? base[0];
      if (pick !== undefined) tint.copy(pick).lerp(haze, CITY_SKYLINE.haze);
      mesh.setColorAt(index, tint);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [towers, haze]);

  return (
    <instancedMesh
      ref={ref}
      key={towers.length}
      args={[UNIT, material, towers.length]}
      castShadow={false}
      receiveShadow={false}
    />
  );
}
