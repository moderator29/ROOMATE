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
  type BufferGeometry,
  Color,
  type Material,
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
  type Texture,
} from 'three';
import {
  DOWNTOWN_TOWERS,
  STREET_WALL,
  TOWER_FACADES,
  CITY_SKY,
  TOWER_NIGHT,
  TOWER_ROOMS,
  PBR_SETS,
  type TowerFacade,
} from '@roomate/content';
import { stillCaster } from '../../render/stillCasters.ts';
import type { TowerBox } from '@roomate/world';
import { paintFacade } from './facadeMaps.ts';
import { towerGeometries } from './towerGeometry.ts';
import { skyFor, useSkyTexture } from './skyTexture.ts';
import { useCityReflection } from './cityReflection.ts';
import { worldTiled } from './worldTiled.ts';
import { roomUniforms, withRooms, type RoomUniforms } from './roomGlass.ts';
import { useAnisotropy, usePbrSet } from '../../render/foundation/hooks.ts';

/*
 * Aerial perspective, shared by every tower material: one set of uniforms,
 * set once a render. Past `near` metres a facade leans toward the sky's
 * horizon haze, so far towers step back in paler layers with their windows
 * still showing, where the fog alone left them flat slabs.
 */
const HAZE = {
  uHaze: { value: new Color() },
  uHazeAmount: { value: 0 },
  uHazeNear: { value: CITY_SKY.haze.near },
  uHazeFar: { value: CITY_SKY.haze.far },
};

function withHaze<M extends Material>(material: M): M {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, HAZE);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        'uniform vec3 uHaze;\nuniform float uHazeAmount;\nuniform float uHazeNear;\nuniform float uHazeFar;\nvoid main() {',
      )
      .replace(
        '#include <fog_fragment>',
        'gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, uHazeAmount * smoothstep(uHazeNear, uHazeFar, length(vViewPosition)));\n#include <fog_fragment>',
      );
  };
  return material;
}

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
/** Each family's rooms behind the glass. */
const rooms = new Map<TowerFacade, RoomUniforms>();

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
  withHaze(made);
  const behind = roomUniforms(TOWER_FACADES[facade], paintedStorey(facade));
  withRooms(made, behind, facade);
  rooms.set(facade, behind);
  painted.set(facade, made);
  return made;
}

/** One material's tiles, each culled on its own. */
function Tiles({
  tiles,
  material,
  shadows,
}: {
  readonly tiles: readonly BufferGeometry[];
  readonly material: Material;
  readonly shadows: boolean;
}): React.JSX.Element {
  return (
    <>
      {tiles.map((tile) => (
        <mesh
          key={tile.id}
          ref={stillCaster}
          geometry={tile}
          material={material}
          castShadow={shadows}
          receiveShadow={shadows}
        />
      ))}
    </>
  );
}

interface CityTowersProps {
  /** Towers, skyline and street wall, as `towerBoxes` and `streetWall` give them. */
  readonly boxes: readonly TowerBox[];
  /** 0 by day, 1 at night: the rooms and crowns come up with the lamps. */
  readonly night: number;
  /** Whether the district's towers throw shadows on the street. */
  readonly shadows: boolean;
  /** The street's hour: which sky the glass mirrors and the haze is coloured by. */
  readonly hour: number;
}

export function CityTowers({ boxes, night, shadows, hour }: CityTowersProps): React.JSX.Element {
  const geometries = useMemo(() => towerGeometries(boxes), [boxes]);
  const metal = useMemo(
    () =>
      withHaze(
        new MeshStandardMaterial({
          color: new Color('#ffffff'),
          roughness: 0.45,
          metalness: 0.55,
          vertexColors: true,
        }),
      ),
    [],
  );
  const name = skyFor(hour);
  const sky = useSkyTexture(name);
  const city = useCityReflection(sky, night > 0.5);
  const mirror = city ?? sky;
  const glow = useMemo(
    () => new MeshBasicMaterial({ color: new Color('#ffffff'), vertexColors: true }),
    [],
  );
  const matte = useMemo(
    () =>
      withHaze(
        new MeshStandardMaterial({
          color: new Color('#ffffff'),
          roughness: 0.92,
          vertexColors: true,
        }),
      ),
    [],
  );
  /*
   * The proud stone wears baked Travertine009 (CC0) once it has arrived,
   * tiled in metres; the wall colour rides on it, so towers of one family
   * still differ by tint.
   */
  const stone = useMemo(
    () =>
      withHaze(
        new MeshStandardMaterial({
          color: new Color('#ffffff'),
          roughness: 1,
          vertexColors: true,
        }),
      ),
    [],
  );
  const travertine = usePbrSet('travertine');
  const anisotropy = useAnisotropy();
  useEffect(() => {
    if (travertine === null) return undefined;
    const tiled = (from: Texture): Texture => {
      const copy = from.clone();
      copy.wrapS = RepeatWrapping;
      copy.wrapT = RepeatWrapping;
      copy.anisotropy = anisotropy;
      copy.needsUpdate = true;
      return copy;
    };
    const color = tiled(travertine.color);
    const normal = tiled(travertine.normal);
    const orm = tiled(travertine.orm);
    stone.map = color;
    stone.normalMap = normal;
    stone.roughnessMap = orm;
    stone.aoMap = orm;
    /* The photographed stone is pale; this brings its average back to the wall colour. */
    stone.color.setScalar(CITY_SKY.stoneLift);
    worldTiled(stone, PBR_SETS.travertine.tileMetres);
    stone.needsUpdate = true;
    return () => {
      color.dispose();
      normal.dispose();
      orm.dispose();
    };
  }, [stone, travertine, anisotropy]);
  const lit = Math.min(1, Math.max(0, night));
  for (const facade of geometries.facades.keys()) {
    const shop = TOWER_FACADES[facade].interior;
    facadeMaterial(facade).emissiveIntensity = shop
      ? TOWER_NIGHT.shopsByDay + (TOWER_NIGHT.shops - TOWER_NIGHT.shopsByDay) * lit
      : TOWER_NIGHT.roomsByDay + (TOWER_NIGHT.rooms - TOWER_NIGHT.roomsByDay) * lit;
  }
  for (const behind of rooms.values()) {
    behind.uRoomDay.value = TOWER_ROOMS.day + (TOWER_ROOMS.night - TOWER_ROOMS.day) * lit;
  }
  /* A crown band by day is a pale strip; by night it is a light. */
  glow.color.setScalar(0.35 + (TOWER_NIGHT.crown - 0.35) * lit);
  /*
   * The glass mirrors the sky that hangs behind it, not the generic
   * gradient the kit lends the scene: blue by day, burning at golden hour.
   * Night dims both the mirror and the haze with the panorama itself.
   */
  const dim = name === 'dusk' ? 1 - lit * (1 - CITY_SKY.nightShare) : 1;
  for (const material of [...[...geometries.facades.keys()].map(facadeMaterial), metal]) {
    if (material.envMap !== mirror) {
      material.envMap = mirror;
      material.needsUpdate = true;
    }
    material.envMapIntensity = CITY_SKY.reflection[name] * dim;
  }
  /*
   * Stone takes less sky fill than glass: the street is already lit from
   * every side, and a stone facade lit evenly is a flat one. Glass keeps its
   * full mirror.
   */
  for (const facade of geometries.facades.keys()) {
    const def = TOWER_FACADES[facade];
    if (def.pier > 0 || def.skin === 'punched') {
      facadeMaterial(facade).envMapIntensity *= CITY_SKY.stoneFill;
    }
  }
  matte.envMapIntensity = CITY_SKY.stoneFill;
  stone.envMapIntensity = CITY_SKY.stoneFill;
  HAZE.uHaze.value.set(CITY_SKY.haze.colour[name]).multiplyScalar(dim);
  HAZE.uHazeAmount.value = CITY_SKY.haze.amount[name];

  useEffect(
    () => () => {
      const { facades, metal: frames, glow: lights, matte: roofs, stone: piers } = geometries;
      for (const tiles of [...facades.values(), frames, lights, roofs, piers])
        for (const tile of tiles) tile.dispose();
    },
    [geometries],
  );

  return (
    <group>
      {[...geometries.facades.entries()].map(([facade, tiles]) => (
        <Tiles key={facade} tiles={tiles} material={facadeMaterial(facade)} shadows={shadows} />
      ))}
      <Tiles tiles={geometries.metal} material={metal} shadows={shadows} />
      <Tiles tiles={geometries.glow} material={glow} shadows={false} />
      <Tiles tiles={geometries.matte} material={matte} shadows={shadows} />
      <Tiles tiles={geometries.stone} material={stone} shadows={shadows} />
    </group>
  );
}
