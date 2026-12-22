/**
 * The hero corner (`HERO_CORNER`): Number 14 and its neighbours with real
 * windows, fitted shopfronts, cornices, a front door and, in winter, snow
 * on every sill, ledge, awning and canopy. Laid over the district kit's
 * own buildings, which still draw their walls and roofs; see
 * `heroLayout.ts` for where things go and `heroPieces.ts` for the pieces.
 *
 * One instanced mesh per material, built once. The lit rooms and shops,
 * the door lamp and the warm pools follow the night; nothing else moves.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  type InstancedMesh,
  type Material,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  type Texture,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { HERO_CORNER, WINTER } from '@roomate/content';
import type { DistrictLayout } from '@roomate/world';
import {
  heroBuildings,
  heroEdges,
  heroKitParts,
  heroShops,
  heroWindows,
  homeDoor,
} from './heroLayout.ts';
import {
  edgePieces,
  entrancePieces,
  kitShopPieces,
  lampLightAt,
  ledgeSnow,
  shopPieces,
  windowPieces,
  type Piece,
  type PieceShape,
} from './heroPieces.ts';
import {
  awningStripes,
  fanlight,
  fasciaSign,
  housePlaque,
  poolTexture,
  ROOM_CELLS,
  roomAtlas,
  shopInterior,
} from './heroTextures.ts';
import { snowCap } from './snowCap.ts';
import { stillCaster } from '../../render/stillCasters.ts';

interface Group {
  readonly key: string;
  readonly shape: PieceShape;
  readonly material: string;
  readonly pieces: readonly Piece[];
}

function grouped(pieces: readonly Piece[]): readonly Group[] {
  const map = new Map<string, Piece[]>();
  for (const piece of pieces) {
    const key = `${piece.shape}|${piece.material}`;
    const list = map.get(key);
    if (list === undefined) map.set(key, [piece]);
    else list.push(piece);
  }
  return [...map.entries()].map(([key, list]) => {
    const first = list[0];
    return {
      key,
      shape: first?.shape ?? 'box',
      material: first?.material ?? 'stone',
      pieces: list,
    };
  });
}

/** A unit plane whose UVs show one cell of the room atlas. */
function roomPlane(cell: number): BufferGeometry {
  const plane = new PlaneGeometry(1, 1);
  const uv = plane.getAttribute('uv');
  const u0 = cell / ROOM_CELLS;
  const u1 = (cell + 1) / ROOM_CELLS;
  const out = new Float32Array(uv.count * 2);
  for (let i = 0; i < uv.count; i += 1) {
    out[i * 2] = uv.getX(i) < 0.5 ? u0 : u1;
    out[i * 2 + 1] = uv.getY(i);
  }
  plane.setAttribute('uv', new BufferAttribute(out, 2));
  return plane;
}

/** What a lit picture glows with, by day and after dark. */
interface Lit {
  readonly material: MeshStandardMaterial | MeshBasicMaterial;
  readonly day: number;
  readonly night: number;
}

interface Kit {
  readonly geometry: (shape: PieceShape, material: string) => BufferGeometry;
  readonly material: (key: string) => Material;
  readonly lit: readonly Lit[];
  readonly dispose: () => void;
}

function standard(colour: string, roughness = 0.85, metalness = 0): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: colour, roughness, metalness });
}

function glowing(map: Texture | null, roughness = 0.6): MeshStandardMaterial {
  return new MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffffff',
    roughness,
  });
}

/** Materials and geometries, made on first ask and kept for the corner's life. */
function makeKit(): Kit {
  const geometries = new Map<string, BufferGeometry>();
  const materials = new Map<string, Material>();
  const lit: Lit[] = [];
  const w = HERO_CORNER.window;
  const s = HERO_CORNER.shop;
  const e = HERO_CORNER.entrance;

  const geometry = (shape: PieceShape, material: string): BufferGeometry => {
    /* The shrubs borrow the snow's shape, at a size where the rounding shows. */
    const shrub = shape === 'snow' && material === 'leaf';
    const key =
      shape === 'plane' && material.startsWith('room:') ? material : shrub ? 'shrub' : shape;
    const held = geometries.get(key);
    if (held !== undefined) return held;
    const made =
      shape === 'box'
        ? new BoxGeometry(1, 1, 1)
        : shape === 'snow'
          ? shrub
            ? new RoundedBoxGeometry(1, 1, 1, 2, 0.1)
            : snowCap()
          : key.startsWith('room:')
            ? roomPlane(Number(key.slice(5)))
            : new PlaneGeometry(1, 1);
    geometries.set(key, made);
    return made;
  };

  const build = (key: string): Material => {
    if (key.startsWith('room:')) {
      const cell = Number(key.slice(5));
      const atlas = roomAtlas();
      if (cell < 4) {
        const m = glowing(atlas, 0.4);
        lit.push({ material: m, day: w.glowDay, night: w.glowNight });
        return m;
      }
      return new MeshStandardMaterial({ map: atlas, roughness: 0.12, metalness: 0.1 });
    }
    if (key.startsWith('paint:')) return standard(key.slice(6), 0.55);
    if (key.startsWith('awning:')) {
      return new MeshStandardMaterial({
        map: awningStripes(key.slice(7), s.cream),
        roughness: 0.9,
      });
    }
    if (key.startsWith('fascia:')) {
      const [, pictogram, colour] = key.split(':');
      const pict =
        pictogram === 'cup' || pictogram === 'loaf' || pictogram === 'leaf' ? pictogram : 'star';
      return new MeshStandardMaterial({
        map: fasciaSign(pict, colour ?? '#333333', s.cream),
        roughness: 0.6,
      });
    }
    switch (key) {
      case 'stone':
        return standard(w.stone);
      case 'bars':
        return standard(w.bars, 0.45);
      case 'cornice':
        return standard(HERO_CORNER.cornice.stone);
      case 'plinth':
        return standard(HERO_CORNER.plinth.stone, 0.9);
      case 'cream':
        return standard(s.cream, 0.7);
      case 'door':
        return standard(e.door.colour, 0.35);
      case 'doorPanel':
        return standard(e.door.colour, 0.3);
      case 'metal':
        return standard(e.metal, 0.45, 0.6);
      case 'brass':
        return standard(e.brass, 0.3, 0.85);
      case 'pot':
        return standard(e.shrub.pot, 0.9);
      case 'leaf':
        return standard(e.shrub.leaf, 0.95);
      case 'snow':
        return new MeshStandardMaterial({
          color: WINTER.coverColour,
          roughness: 0.9,
          emissive: WINTER.pileGlow,
        });
      case 'glass':
        return new MeshStandardMaterial({
          color: '#a8bad6',
          transparent: true,
          opacity: 0.14,
          roughness: 0.04,
          metalness: 0.4,
          depthWrite: false,
        });
      case 'shop': {
        const m = glowing(shopInterior());
        lit.push({ material: m, day: s.glowDay, night: s.glowNight });
        return m;
      }
      case 'fanlight': {
        const m = glowing(fanlight());
        lit.push({ material: m, day: s.glowDay, night: s.glowNight });
        return m;
      }
      case 'lamp': {
        const m = new MeshStandardMaterial({ color: e.lampColour, emissive: e.lampColour });
        lit.push({ material: m, day: 0.2, night: 2.2 });
        return m;
      }
      case 'plaque':
        return new MeshStandardMaterial({ map: housePlaque(e.plaque.colour), roughness: 0.3 });
      case 'pool': {
        const m = new MeshBasicMaterial({
          map: poolTexture(),
          color: '#ffffff',
          transparent: true,
          opacity: 0,
          blending: AdditiveBlending,
          depthWrite: false,
        });
        lit.push({ material: m, day: 0, night: s.poolNight });
        return m;
      }
      default:
        return standard('#888888');
    }
  };

  const material = (key: string): Material => {
    const held = materials.get(key);
    if (held !== undefined) return held;
    const made = build(key);
    materials.set(key, made);
    return made;
  };

  return {
    geometry,
    material,
    lit,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

function Instances({
  group,
  kit,
}: {
  readonly group: Group;
  readonly kit: Kit;
}): React.JSX.Element {
  const ref = useRef<InstancedMesh>(null);
  /* Bricks and awnings: their shadow is kept between frames (`render/stillCasters.ts`). */
  const keep = useCallback((mesh: InstancedMesh | null) => {
    ref.current = mesh;
    return stillCaster(mesh);
  }, []);
  const geometry = kit.geometry(group.shape, group.material);
  const material = kit.material(group.material);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    group.pieces.forEach((piece, i) => mesh.setMatrixAt(i, piece.matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [group]);
  const flat = group.material === 'pool' || group.material === 'glass';
  return (
    <instancedMesh
      ref={keep}
      args={[geometry, material, group.pieces.length]}
      castShadow={!flat && group.shape !== 'plane'}
      receiveShadow={!flat}
      userData={{ roomateNoSnow: true }}
    />
  );
}

export function HeroCorner({
  layout,
  winter,
  night,
}: {
  readonly layout: DistrictLayout;
  readonly winter: boolean;
  /** How far up the night is, 0 to 1: the lit rooms, the shops and the lamp follow it. */
  readonly night: number;
}): React.JSX.Element | null {
  const kit = useMemo(makeKit, []);
  useEffect(() => () => kit.dispose(), [kit]);

  const door = useMemo(() => homeDoor(layout), [layout]);
  const groups = useMemo(() => {
    if (heroBuildings(layout).length === 0) return [];
    const pieces = [
      ...windowPieces(heroWindows(layout), winter),
      ...edgePieces(heroEdges(layout), winter),
      ...shopPieces(heroShops(layout), winter),
      ...kitShopPieces(heroKitParts(layout, 'shopfront'), heroKitParts(layout, 'awning'), winter),
      ...(winter ? ledgeSnow(heroKitParts(layout, 'band')) : []),
      ...(door === null ? [] : entrancePieces(door, winter)),
    ];
    return grouped(pieces);
  }, [layout, winter, door]);

  /* Materials are made as the groups ask for them, so set the glow after. */
  useEffect(() => {
    const k = Math.min(1, Math.max(0, night));
    for (const entry of kit.lit) {
      const level = entry.day + (entry.night - entry.day) * k;
      if (entry.material instanceof MeshBasicMaterial) entry.material.opacity = level;
      else entry.material.emissiveIntensity = level;
    }
  }, [kit, night, groups]);

  const lamp = useMemo(() => (door === null ? null : lampLightAt(door)), [door]);
  const e = HERO_CORNER.entrance;

  if (groups.length === 0) return null;
  return (
    <group>
      {groups.map((group) => (
        <Instances key={group.key} group={group} kit={kit} />
      ))}
      {lamp === null ? null : (
        <pointLight
          position={lamp}
          color={e.lampColour}
          intensity={e.lampLight * Math.min(1, Math.max(0, night))}
          distance={e.lampReachM}
          decay={2}
        />
      )}
    </group>
  );
}
