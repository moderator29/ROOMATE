/**
 * The city in winter, as seen from inside a home: snow on the ground and on
 * the roofs, the block across the street with its windows lit, snow on the
 * outer sills, and snow falling past the glass.
 *
 * It stands in for `Surround` in staged home scenes (the pitch's apartment
 * video). Everything is a handful of boxes and one points cloud, so a phone
 * pays a few draw calls for it. The windows are one small canvas texture,
 * repeated; how brightly they burn is the look's `cityWindows`.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  RepeatWrapping,
  SRGBColorSpace,
  type Points,
} from 'three';
import type { InteriorObjectDef } from '@roomate/content';

/** A building across the street: where, how big, and what it is faced in. */
interface Block {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly facade: string;
}

/** Where the home stands, on the plan. */
export interface WinterBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

const SNOW = '#e6edf6';
const SNOW_SHADE = '#b4c2d6';
/** Snow on the ground under a night sky: blue-grey, never a pale void. */
const SNOW_NIGHT = '#4c5a72';
/** Metres across one window and its share of wall, on a facade. */
const WINDOW_PITCH = 2.6;
const FLAKES = 1400;

function blocksAround(b: WinterBounds): readonly Block[] {
  // The street is narrow: the block across it fills the windows.
  const north = b.minZ - 5;
  return [
    { x: b.minX - 4, z: north - 3, width: 7, depth: 6, height: 13, facade: '#8f8178' },
    { x: b.minX + 3.5, z: north - 4, width: 8, depth: 8, height: 18, facade: '#9d8c7d' },
    { x: b.minX + 11, z: north - 3.5, width: 7, depth: 7, height: 14, facade: '#a99784' },
    { x: b.maxX + 5, z: north - 5, width: 8, depth: 8, height: 21, facade: '#7f8896' },
    { x: b.maxX + 9, z: b.minZ + 4, width: 7, depth: 9, height: 12, facade: '#93857a' },
    { x: b.minX - 9, z: b.minZ + 3, width: 7, depth: 9, height: 13, facade: '#8a8f98' },
  ];
}

/**
 * One window bay, drawn once: a frame, the glass and the wall round it. The
 * glass is either lit (warm, the curtains half drawn) or dark. The emissive
 * copy carries only the lit glass.
 */
function windowTextures(): { readonly base: CanvasTexture; readonly glow: CanvasTexture } {
  const size = 128;
  const cells = 4;
  const cell = size / cells;
  const draw = (lit: boolean): CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx !== null) {
      ctx.fillStyle = lit ? '#000000' : '#ffffff';
      ctx.fillRect(0, 0, size, size);
      // A fixed pattern of lit and dark windows, so it never flickers.
      const on = [1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0];
      for (let row = 0; row < cells; row += 1) {
        for (let col = 0; col < cells; col += 1) {
          const x = col * cell + cell * 0.22;
          const y = row * cell + cell * 0.18;
          const w = cell * 0.56;
          const h = cell * 0.6;
          const isOn = on[row * cells + col] === 1;
          if (lit) {
            if (!isOn) continue;
            ctx.fillStyle = '#ffc77e';
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = '#d9894a';
            ctx.fillRect(x, y, w * 0.28, h);
          } else {
            ctx.fillStyle = '#5d5a5a';
            ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
            ctx.fillStyle = isOn ? '#f1c98f' : '#2c3442';
            ctx.fillRect(x, y, w, h);
            // Snow on the sill under each window.
            ctx.fillStyle = '#f4f7fb';
            ctx.fillRect(x - 3, y + h + 1, w + 6, 3);
          }
        }
      }
    }
    const texture = new CanvasTexture(canvas);
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.colorSpace = SRGBColorSpace;
    return texture;
  };
  return { base: draw(false), glow: draw(true) };
}

function Building({
  block,
  textures,
  glow,
}: {
  readonly block: Block;
  readonly textures: { readonly base: CanvasTexture; readonly glow: CanvasTexture };
  readonly glow: number;
}): React.JSX.Element {
  const faces = useMemo(() => {
    const base = textures.base.clone();
    const lit = textures.glow.clone();
    const across = Math.max(1, Math.round(block.width / WINDOW_PITCH)) / 4;
    const up = Math.max(1, Math.round(block.height / WINDOW_PITCH)) / 4;
    base.repeat.set(across, up);
    lit.repeat.set(across, up);
    base.needsUpdate = true;
    lit.needsUpdate = true;
    return { base, lit };
  }, [block, textures]);
  useEffect(
    () => () => {
      faces.base.dispose();
      faces.lit.dispose();
    },
    [faces],
  );
  const tint = useMemo(() => new Color(block.facade), [block.facade]);
  return (
    <group position={[block.x, 0, block.z]}>
      <mesh position={[0, block.height / 2, 0]} receiveShadow>
        <boxGeometry args={[block.width, block.height, block.depth]} />
        <meshStandardMaterial
          color={tint}
          map={faces.base}
          emissive="#ffffff"
          emissiveMap={faces.lit}
          emissiveIntensity={glow}
          roughness={0.9}
        />
      </mesh>
      {/* Snow lying on the flat roof, a little proud of the parapet. */}
      <mesh position={[0, block.height + 0.12, 0]}>
        <boxGeometry args={[block.width + 0.1, 0.24, block.depth + 0.1]} />
        <meshStandardMaterial color={SNOW} roughness={0.95} />
      </mesh>
    </group>
  );
}

/** Snow banked on the outer sill of every window in an outside wall. */
function Sills({
  windows,
  bounds,
}: {
  readonly windows: readonly InteriorObjectDef[];
  readonly bounds: WinterBounds;
}): React.JSX.Element {
  return (
    <>
      {windows.flatMap((w) => {
        const onNorth = Math.abs(w.z - bounds.minZ) < 0.3;
        if (!onNorth) return [];
        return [
          <mesh key={w.id} position={[w.x, (w.elevation ?? 0) + 0.035, w.z - 0.17]}>
            <boxGeometry args={[w.width + 0.06, 0.07, 0.14]} />
            <meshStandardMaterial color={SNOW} roughness={0.95} />
          </mesh>,
        ];
      })}
    </>
  );
}

/** Flakes falling in the air outside, never inside the walls. */
function Snowfall({ bounds }: { readonly bounds: WinterBounds }): React.JSX.Element {
  const points = useRef<Points>(null);
  const geometry = useMemo(() => {
    const at = new Float32Array(FLAKES * 3);
    let seed = 7;
    const next = (): number => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < FLAKES; i += 1) {
      // Three slabs of air: north of the home, east of it, west of it.
      const slab = next();
      let x: number;
      let z: number;
      if (slab < 0.6) {
        x = bounds.minX - 6 + next() * (bounds.maxX - bounds.minX + 12);
        z = bounds.minZ - 0.4 - next() * 9;
      } else if (slab < 0.8) {
        x = bounds.maxX + 0.4 + next() * 6;
        z = bounds.minZ - 2 + next() * (bounds.maxZ - bounds.minZ + 4);
      } else {
        x = bounds.minX - 0.4 - next() * 6;
        z = bounds.minZ - 2 + next() * (bounds.maxZ - bounds.minZ + 4);
      }
      at[i * 3] = x;
      at[i * 3 + 1] = next() * 9;
      at[i * 3 + 2] = z;
    }
    const made = new BufferGeometry();
    made.setAttribute('position', new BufferAttribute(at, 3));
    return made;
  }, [bounds]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const clock = useRef(0);
  useFrame((_, delta) => {
    clock.current += delta;
    const position = geometry.getAttribute('position');
    const array = position.array as Float32Array;
    for (let i = 0; i < FLAKES; i += 1) {
      const y = (array[i * 3 + 1] ?? 0) - delta * (0.55 + (i % 7) * 0.06);
      array[i * 3 + 1] = y < 0 ? y + 9 : y;
      array[i * 3] = (array[i * 3] ?? 0) + Math.sin(clock.current * 0.8 + i) * delta * 0.12;
    }
    position.needsUpdate = true;
  });
  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial color="#ffffff" size={0.06} sizeAttenuation transparent opacity={0.85} />
    </points>
  );
}

export interface WinterViewProps {
  readonly bounds: WinterBounds;
  readonly windows: readonly InteriorObjectDef[];
  /** How brightly the windows across the street burn: 1 at night, low by day. */
  readonly cityWindows: number;
}

export function WinterView({ bounds, windows, cityWindows }: WinterViewProps): React.JSX.Element {
  const textures = useMemo(windowTextures, []);
  useEffect(
    () => () => {
      textures.base.dispose();
      textures.glow.dispose();
    },
    [textures],
  );
  const blocks = useMemo(() => blocksAround(bounds), [bounds]);
  // The brighter the city's windows, the darker the night round them.
  const ground = useMemo(
    () => new Color(SNOW_SHADE).lerp(new Color(SNOW_NIGHT), Math.min(1, cityWindows)),
    [cityWindows],
  );
  return (
    <group>
      {/* The snow on the ground all round, a touch below the floor. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6, -0.06, 0]} receiveShadow>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial color={ground} roughness={0.97} />
      </mesh>
      {blocks.map((block) => (
        <Building
          key={`${block.x},${block.z}`}
          block={block}
          textures={textures}
          glow={cityWindows}
        />
      ))}
      <Sills windows={windows} bounds={bounds} />
      <Snowfall bounds={bounds} />
    </group>
  );
}
