/**
 * Downtown's towers and the skyline past it, drawn.
 *
 * One mesh per facade family, one for the metal and one for the lights:
 * six draw calls for every tower in the district and the ring of
 * skyscrapers beyond, whatever their number. The facades are painted in
 * code (`facadeMaps.ts`) — colour, roughness and metalness so curtain glass
 * mirrors the sky, a relief normal so frames and fins catch the sun, and
 * the rooms that light up when the lamps come on.
 */

import { useEffect, useMemo } from 'react';
import {
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  Vector2,
  type ColorSpace,
} from 'three';
import {
  DOWNTOWN_TOWERS,
  STREET_WALL,
  TOWER_FACADES,
  TOWER_NIGHT,
  type TowerFacade,
} from '@roomate/content';
import type { TowerBox } from '@roomate/world';
import { paintFacade } from './facadeMaps.ts';
import { towerGeometries } from './towerGeometry.ts';

function texture(data: Uint8Array, size: number, space: ColorSpace): DataTexture {
  const made = new DataTexture(data, size, size, RGBAFormat);
  made.colorSpace = space;
  made.wrapS = RepeatWrapping;
  made.wrapT = RepeatWrapping;
  made.magFilter = LinearFilter;
  made.minFilter = LinearMipmapLinearFilter;
  made.generateMipmaps = true;
  made.anisotropy = 8;
  made.needsUpdate = true;
  return made;
}

/** Painted once per tab: the city's facades do not change. */
const painted = new Map<TowerFacade, MeshStandardMaterial>();

/** The storey the families are painted at: the shops' own podium storey for the shopfront. */
function paintedStorey(facade: TowerFacade): number {
  return facade === 'shopfront' ? STREET_WALL.podium : DOWNTOWN_TOWERS.storey;
}

function facadeMaterial(facade: TowerFacade): MeshStandardMaterial {
  const held = painted.get(facade);
  if (held !== undefined) return held;
  const maps = paintFacade(TOWER_FACADES[facade], paintedStorey(facade));
  const surface = texture(maps.surface, maps.size, NoColorSpace);
  const made = new MeshStandardMaterial({
    map: texture(maps.colour, maps.size, SRGBColorSpace),
    roughnessMap: surface,
    metalnessMap: surface,
    aoMap: surface,
    normalMap: texture(maps.normal, maps.size, NoColorSpace),
    normalScale: new Vector2(1, 1),
    emissiveMap: texture(maps.glow, maps.size, SRGBColorSpace),
    emissive: new Color('#ffffff'),
    emissiveIntensity: 0,
    roughness: 1,
    metalness: 1,
    vertexColors: true,
  });
  painted.set(facade, made);
  return made;
}

interface CityTowersProps {
  /** Towers, skyline and street wall, as `towerBoxes` and `streetWall` give them. */
  readonly boxes: readonly TowerBox[];
  /** 0 by day, 1 at night: the rooms and crowns come up with the lamps. */
  readonly night: number;
  /** Whether the district's towers throw shadows on the street. */
  readonly shadows: boolean;
}

export function CityTowers({ boxes, night, shadows }: CityTowersProps): React.JSX.Element {
  const geometries = useMemo(() => towerGeometries(boxes), [boxes]);
  const metal = useMemo(
    () =>
      new MeshStandardMaterial({
        color: new Color('#ffffff'),
        roughness: 0.45,
        metalness: 0.55,
        vertexColors: true,
      }),
    [],
  );
  const glow = useMemo(
    () => new MeshBasicMaterial({ color: new Color('#ffffff'), vertexColors: true }),
    [],
  );
  const lit = Math.min(1, Math.max(0, night));
  for (const facade of geometries.facades.keys()) {
    const shop = TOWER_FACADES[facade].interior;
    facadeMaterial(facade).emissiveIntensity = shop
      ? TOWER_NIGHT.shopsByDay + (TOWER_NIGHT.shops - TOWER_NIGHT.shopsByDay) * lit
      : TOWER_NIGHT.roomsByDay + (TOWER_NIGHT.rooms - TOWER_NIGHT.roomsByDay) * lit;
  }
  /* A crown band by day is a pale strip; by night it is a light. */
  glow.color.setScalar(0.35 + (TOWER_NIGHT.crown - 0.35) * lit);

  useEffect(
    () => () => {
      for (const geometry of geometries.facades.values()) geometry.dispose();
      geometries.metal.dispose();
      geometries.glow.dispose();
    },
    [geometries],
  );

  return (
    <group>
      {[...geometries.facades.entries()].map(([facade, geometry]) => (
        <mesh
          key={facade}
          geometry={geometry}
          material={facadeMaterial(facade)}
          castShadow={shadows}
          receiveShadow={shadows}
        />
      ))}
      <mesh
        geometry={geometries.metal}
        material={metal}
        castShadow={shadows}
        receiveShadow={shadows}
      />
      <mesh geometry={geometries.glow} material={glow} />
    </group>
  );
}
