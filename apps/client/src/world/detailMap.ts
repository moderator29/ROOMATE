/**
 * The grain on every surface in the district, generated rather than
 * downloaded.
 *
 * `docs/GRAPHICS.md` §5: different surfaces must look different, and
 * concrete must not look like plastic. The district had no texture map at
 * all — one flat colour per part, which is half of why a street of correct
 * shapes still read as cardboard. This is the cheapest honest first step:
 * **one tiling greyscale map, shared by every opaque material**, which
 * `MeshLambertMaterial` multiplies into the instance's own colour. Same
 * material, same batch, **no new draw call**.
 *
 * It costs no bytes either. A 512-square map would be about 100 kB as a
 * file; generated here from a seeded lattice it is 256 kB of memory, a few
 * milliseconds at start-up and nothing at all on the 8 MB first load. The
 * gradient environment in `scene/lighting` already works this way.
 *
 * §0 of the same document governs this: it is the art direction executed,
 * not replaced. The grain runs between 0.9 and 1.0, so the Row's palette
 * comes through within a few percent of the hex the artist chose — a tooth
 * on the surface, never a new colour over it.
 */

import {
  DataTexture,
  LinearMipmapLinearFilter,
  LinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  type Texture,
  UnsignedByteType,
} from 'three';
import { SURFACE_DETAIL } from '@roomate/content';

/**
 * A stable value in 0..1 for a lattice point.
 *
 * The same hash the kit uses to decide which window is lit, for the same
 * reason: no `Math.random` anywhere near the look of the world, so every
 * device grinds the same surface.
 */
function latticeAt(x: number, y: number, cells: number, salt: number): number {
  let hash = 2_166_136_261 ^ salt;
  hash = Math.imul(hash ^ (((x % cells) + cells) % cells), 16_777_619);
  hash = Math.imul(hash ^ (((y % cells) + cells) % cells), 16_777_619);
  hash ^= hash >>> 13;
  return ((hash >>> 0) % 4096) / 4096;
}

/** Smoothstep, so the lattice reads as a surface rather than as a grid. */
function ease(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * One octave of tileable value noise, sampled at a point in 0..1 square.
 *
 * Tileable because the lattice wraps: the map repeats across a facade and
 * along a carriageway without a seam to find.
 */
function octave(u: number, v: number, cells: number, salt: number): number {
  const x = u * cells;
  const y = v * cells;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = ease(x - x0);
  const fy = ease(y - y0);
  const a = latticeAt(x0, y0, cells, salt);
  const b = latticeAt(x0 + 1, y0, cells, salt);
  const c = latticeAt(x0, y0 + 1, cells, salt);
  const d = latticeAt(x0 + 1, y0 + 1, cells, salt);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

let cached: Texture | null = null;

/**
 * The shared detail map: three octaves of tileable noise, kept close to
 * white so it grinds the surface without moving the palette.
 */
export function surfaceDetailMap(): Texture {
  if (cached !== null) return cached;

  const size = SURFACE_DETAIL.size;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const v = y / size;
      const value =
        octave(u, v, 8, 1) * 0.5 + octave(u, v, 24, 2) * 0.33 + octave(u, v, 96, 3) * 0.17;
      /* Up to the top of the range, down by the strength: a map that only
         ever darkens, and only a little. */
      const shade = 1 - SURFACE_DETAIL.strength * (1 - value);
      const byte = Math.round(Math.min(1, Math.max(0, shade)) * 255);
      const at = (y * size + x) * 4;
      data[at] = byte;
      data[at + 1] = byte;
      data[at + 2] = byte;
      data[at + 3] = 255;
    }
  }

  const texture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  /* Mipmaps and anisotropy, so a pavement at a glancing angle stays a
     pavement rather than turning to noise (`docs/GRAPHICS.md` §1). */
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = SURFACE_DETAIL.anisotropy;
  texture.needsUpdate = true;
  cached = texture;
  return texture;
}

const tiled = new Map<number, Texture>();

/**
 * The same grain, on a surface that is not an instance of the kit.
 *
 * The ground the district stands on is one plane the size of the whole
 * world, drawn without `instanceMatrix`, so the shader patch below cannot
 * reach it — and it was the one untextured surface left in a street frame,
 * a flat slab of colour running out to the horizon. A clone shares the
 * texture's own pixels, so this costs no memory and no upload: all it
 * carries of its own is how many times the grain repeats across it.
 */
export function tiledDetailMap(repeats: number): Texture {
  const key = Math.round(repeats);
  const found = tiled.get(key);
  if (found !== undefined) return found;
  const texture = surfaceDetailMap().clone();
  texture.repeat.set(key, key);
  texture.needsUpdate = true;
  tiled.set(key, texture);
  return texture;
}

/**
 * The patch that keeps the grain the same size in the world.
 *
 * Every part of the district is the same unit shape at a different scale,
 * so its UVs are 0..1 whatever it is: without this, a ten-metre facade and
 * a bin get one tile each and the facade's grain is stretched sixty times
 * — which `docs/GRAPHICS.md` §1 forbids by name. The instance's own scale
 * is in `instanceMatrix`, so the vertex shader reads it and multiplies the
 * map's coordinates by the part's size in metres. The result is one grain
 * density for the whole street, and still one draw call a batch.
 *
 * **Each face by its own two sides, not by the longest one.** Scaling both
 * coordinates by the part's largest dimension is only right on a cube: a
 * carriageway is a hundred metres long and twelve across, so its tarmac
 * got a hundred metres of grain squeezed across twelve, and photographed
 * as fine stripes running down the road — the stretched asset
 * `docs/GRAPHICS.md` §1 forbids, in the biggest surface on the screen. The
 * face a vertex belongs to is the axis its normal points down, and the two
 * sides of that face are the two scales left over.
 */
export function detailShaderPatch(shader: { vertexShader: string }): void {
  shader.vertexShader = shader.vertexShader.replace(
    '#include <uv_vertex>',
    `#include <uv_vertex>
#if defined( USE_MAP ) && defined( USE_INSTANCING )
  vec3 roomateSize = vec3(
    length( instanceMatrix[ 0 ].xyz ),
    length( instanceMatrix[ 1 ].xyz ),
    length( instanceMatrix[ 2 ].xyz ) );
  vec3 roomateFace = abs( normal );
  vec2 roomateSpan = roomateFace.x > max( roomateFace.y, roomateFace.z )
    ? vec2( roomateSize.z, roomateSize.y )
    : roomateFace.y > roomateFace.z
      ? vec2( roomateSize.x, roomateSize.z )
      : vec2( roomateSize.x, roomateSize.y );
  vMapUv *= roomateSpan * ${SURFACE_DETAIL.tilesPerMetre.toFixed(4)};
#endif`,
  );
}
