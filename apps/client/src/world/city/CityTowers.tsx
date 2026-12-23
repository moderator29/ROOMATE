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
  TOWER_RELIEF_NEAR_M,
  type TowerFacade,
} from '@roomate/content';
import { LevelTileBatch } from '../../render/LevelTileBatch.tsx';
import type { LevelTile, NearTile } from '../../render/levelTiles.ts';
import { TileBatch } from '../../render/TileBatch.tsx';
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
  withRooms(made, behind);
  rooms.set(facade, behind);
  painted.set(facade, made);
  return made;
}

/** The facades these are clad in, painted one at a time: for a quiet moment before they are seen. */
export function facadeSteps(boxes: readonly TowerBox[]): readonly (() => void)[] {
  const clad = boxes.filter(({ kind }) => kind === 'facade').map(({ facade }) => facade);
  return [...new Set(clad)].map((facade) => () => void facadeMaterial(facade));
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
  /** Which towers nobody gets near (`towerReach.ts`); none, for a film or a train. */
  readonly far?: (box: TowerBox) => boolean;
}

export function CityTowers({
  boxes,
  night,
  shadows,
  hour,
  far,
}: CityTowersProps): React.JSX.Element {
  const geometries = useMemo(() => towerGeometries(boxes, far), [boxes, far]);
  /* The boxes themselves always; what stands proud of them only from near to. */
  const proud = useMemo(() => {
    const { metal: frames, matte: roofs, relief } = geometries;
    const always = (tiles: readonly BufferGeometry[]): readonly LevelTile[] =>
      tiles.map((tile) => ({ near: tile, far: tile }));
    const nearTo = (tiles: readonly BufferGeometry[]): readonly NearTile[] =>
      tiles.map((tile) => ({ near: tile, far: null }));
    return {
      metal: [...always(frames), ...nearTo(relief.metal)],
      matte: [...always(roofs), ...nearTo(relief.matte)],
      stone: nearTo(relief.stone),
    };
  }, [geometries]);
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
  /*
   * Until it is taken, behind the loading card, the glass has the street's own
   * light like everything else. The panorama itself is another size, and a
   * mirror of another size is every tower's shader built a second time.
   */
  const mirror = useCityReflection(sky, night > 0.5);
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
      const { facades, metal: frames, glow: lights, matte: roofs, relief } = geometries;
      for (const tiles of [
        ...facades.values(),
        frames,
        lights,
        roofs,
        relief.metal,
        relief.matte,
        relief.stone,
      ])
        for (const tile of tiles) tile.dispose();
    },
    [geometries],
  );

  const both = { castShadow: shadows, receiveShadow: shadows };
  return (
    <group>
      {[...geometries.facades.entries()].map(([facade, tiles]) => (
        <TileBatch key={facade} tiles={tiles} material={facadeMaterial(facade)} {...both} />
      ))}
      <LevelTileBatch tiles={proud.metal} material={metal} {...both} nearM={TOWER_RELIEF_NEAR_M} />
      <TileBatch tiles={geometries.glow} material={glow} castShadow={false} receiveShadow={false} />
      <LevelTileBatch tiles={proud.matte} material={matte} {...both} nearM={TOWER_RELIEF_NEAR_M} />
      <LevelTileBatch tiles={proud.stone} material={stone} {...both} nearM={TOWER_RELIEF_NEAR_M} />
    </group>
  );
}
