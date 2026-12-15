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
  Color,
  DataTexture,
  LinearMipmapLinearFilter,
  LinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  type Texture,
  UnsignedByteType,
} from 'three';
import { SURFACE_DETAIL, WINTER } from '@roomate/content';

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
export function detailShaderPatch(shader: ShaderParts, tiles?: TileUniform): void {
  const perMetre =
    tiles === undefined ? SURFACE_DETAIL.tilesPerMetre.toFixed(4) : 'roomateTilesPerMetre';
  if (tiles !== undefined) {
    if (shader.uniforms !== undefined) shader.uniforms.roomateTilesPerMetre = tiles;
    shader.vertexShader = `uniform float roomateTilesPerMetre;\n${shader.vertexShader}`;
  }
  /*
   * Every map the material carries reads the same scaled coordinate: the
   * grain, and once the surface sets land, the normal and roughness maps
   * too. Three's own defines name the attribute each map reads, so they are
   * pointed at the scaled one rather than each varying being fixed up after.
   */
  shader.vertexShader = shader.vertexShader.replace(
    '#include <uv_vertex>',
    `#if defined( USE_MAP ) && defined( USE_INSTANCING )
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
  vec2 roomateUv = uv * roomateSpan * ${perMetre};
  #undef MAP_UV
  #define MAP_UV roomateUv
  #ifdef USE_NORMALMAP
    #undef NORMALMAP_UV
    #define NORMALMAP_UV roomateUv
  #endif
  #ifdef USE_ROUGHNESSMAP
    #undef ROUGHNESSMAP_UV
    #define ROUGHNESSMAP_UV roomateUv
  #endif
#endif
#include <uv_vertex>`,
  );
  /* A streamed grain is stored about mid-grey, so it is brought back up to
     average one and the instance's own colour comes through unchanged. */
  if (shader.fragmentShader !== undefined) {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
#ifdef ROOMATE_GRAIN
  diffuseColor.rgb *= 2.0;
#endif`,
    );
  }
}

/** The shader pieces the patch touches. */
export interface ShaderParts {
  vertexShader: string;
  fragmentShader?: string;
  uniforms?: Record<string, { value: unknown }>;
}

/** How many grain tiles per metre, shared with the shader so it can change. */
export interface TileUniform {
  value: number;
}

/** How wet the street is, 0 to 1, shared by every ground material. */
export const STREET_WET: TileUniform = { value: 0 };

/**
 * How much snow is on the street, 0 to 1, shared by every ground material:
 * slush on the road, trodden snow on the pavement (`WINTER`). Zero is the
 * street as it always was; a change is a uniform, never a recompile.
 */
export const STREET_SNOW: TileUniform = { value: 0 };

/** A colour as a GLSL vec3 literal. */
function vec3Of(hex: string): string {
  const c = new Color(hex);
  return `vec3( ${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)} )`;
}

/**
 * The ground's own life: patched tarmac, wet patches and worn paint.
 *
 * `docs/QUALITY-BAR.md`, "Added 19:00": the ground is the hero. Asphalt
 * has repairs darker than the road around them and damp patches that go
 * smooth and dark and take the sky's reflection; road paint is worn
 * through at the edges. Both come from a value noise on the world's own
 * metres, so a patch stays put on the road whatever the instance is.
 */
export function groundShaderPatch(shader: ShaderParts, kind: 'asphalt' | 'paint' | 'paving'): void {
  if (shader.uniforms !== undefined) {
    shader.uniforms.roomateWet = STREET_WET;
    shader.uniforms.roomateSnow = STREET_SNOW;
  }
  shader.vertexShader = `varying vec2 vRoomateMetres;\n${shader.vertexShader}`.replace(
    '#include <uv_vertex>',
    `#include <uv_vertex>
#ifdef USE_INSTANCING
  vRoomateMetres = ( modelMatrix * instanceMatrix * vec4( position, 1.0 ) ).xz;
#else
  vRoomateMetres = ( modelMatrix * vec4( position, 1.0 ) ).xz;
#endif`,
  );
  if (shader.fragmentShader === undefined) return;
  const noise = `
varying vec2 vRoomateMetres;
uniform float roomateWet;
uniform float roomateSnow;
float roomateHash( vec2 p ) {
  return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
}
float roomateNoise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  vec2 u = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( roomateHash( i ), roomateHash( i + vec2( 1.0, 0.0 ) ), u.x ),
              mix( roomateHash( i + vec2( 0.0, 1.0 ) ), roomateHash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}
float roomateFbm( vec2 p ) {
  return roomateNoise( p ) * 0.55 + roomateNoise( p * 2.3 ) * 0.3 + roomateNoise( p * 5.1 ) * 0.15;
}
`;
  const body =
    kind === 'paint'
      ? `
  float roomateWear = smoothstep( 0.45, 0.8, roomateFbm( vRoomateMetres * 1.7 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.16 ), roomateWear * 0.65 );
  roughnessFactor = mix( roughnessFactor, 0.9, roomateWear );
  float roomateSlushPaint = smoothstep( 0.42, 0.7, roomateFbm( vRoomateMetres * 0.7 + 5.3 ) ) * roomateSnow;
  diffuseColor.rgb = mix( diffuseColor.rgb, ${vec3Of(WINTER.slushColour)}, roomateSlushPaint * ${WINTER.slush.toFixed(3)} );`
      : kind === 'asphalt'
        ? `
  float roomatePatch = step( 0.68, roomateFbm( vRoomateMetres * 0.09 + 3.1 ) );
  diffuseColor.rgb *= 1.0 - roomatePatch * 0.22;
  float roomateDamp = smoothstep( 0.52, 0.62, roomateFbm( vRoomateMetres * 0.06 ) + roomateWet * 0.35 );
  roomateDamp *= roomateWet;
  diffuseColor.rgb *= 1.0 - roomateDamp * 0.45;
  roughnessFactor = mix( roughnessFactor, 0.06, roomateDamp );
  float roomateSlush = smoothstep( 0.5, 0.78, roomateFbm( vRoomateMetres * vec2( 0.35, 1.6 ) + 9.1 ) ) * roomateSnow;
  diffuseColor.rgb = mix( diffuseColor.rgb, ${vec3Of(WINTER.slushColour)}, roomateSlush * ${WINTER.slush.toFixed(3)} );
  roughnessFactor = mix( roughnessFactor, 0.45, roomateSlush );`
        : `
  float roomateStain = smoothstep( 0.55, 0.85, roomateFbm( vRoomateMetres * 0.25 + 7.7 ) );
  diffuseColor.rgb *= 1.0 - roomateStain * 0.12;
  float roomateDamp = smoothstep( 0.6, 0.7, roomateFbm( vRoomateMetres * 0.08 + 1.3 ) + roomateWet * 0.3 ) * roomateWet;
  roughnessFactor = mix( roughnessFactor, 0.12, roomateDamp );
  float roomateTrodden = smoothstep( 0.3, 0.62, roomateFbm( vRoomateMetres * 0.6 + 2.2 ) ) * roomateSnow;
  diffuseColor.rgb = mix( diffuseColor.rgb, ${vec3Of(WINTER.coverColour)}, roomateTrodden * ${WINTER.pavement.toFixed(3)} );
  roughnessFactor = mix( roughnessFactor, 0.8, roomateTrodden );`;
  shader.fragmentShader = `${noise}${shader.fragmentShader}`.replace(
    '#include <roughnessmap_fragment>',
    `#include <roughnessmap_fragment>${body}`,
  );
}
