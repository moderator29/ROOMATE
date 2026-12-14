/**
 * What a scene holds on the GPU, estimated from the scene graph.
 *
 * `renderer.info` counts textures and geometries but not their bytes, and
 * the budget harness (`tools/perf/`) needs bytes: texture memory is one of
 * the three numbers every lane's gate is written in. So this walks the
 * scene once and prices every unique texture, vertex buffer and shadow map
 * from its dimensions and format, the way a driver would allocate them.
 *
 * An estimate, labelled as one wherever it is shown: a driver may pad rows,
 * store RGB as RGBA or keep a copy, and a texture made outside the scene
 * graph (a post-processing target) is not seen here.
 */

import {
  AlphaFormat,
  ByteType,
  FloatType,
  HalfFloatType,
  IntType,
  LinearMipmapLinearFilter,
  LinearMipmapNearestFilter,
  NearestMipmapLinearFilter,
  NearestMipmapNearestFilter,
  RedFormat,
  RedIntegerFormat,
  RGBAFormat,
  RGBAIntegerFormat,
  RGBFormat,
  RGFormat,
  ShortType,
  UnsignedByteType,
  UnsignedIntType,
  UnsignedShortType,
  type BufferAttribute,
  type BufferGeometry,
  type InterleavedBufferAttribute,
  type Light,
  type Material,
  type Object3D,
  type Texture,
} from 'three';

export interface SceneCost {
  /** Unique textures referenced by the scene's materials, background and environment. */
  readonly textures: number;
  readonly textureBytes: number;
  /** Shadow maps of the lights that cast, depth and colour together. */
  readonly shadowMapBytes: number;
  /** Unique geometries and the bytes of their vertex, index and instance buffers. */
  readonly geometries: number;
  readonly geometryBytes: number;
  readonly materials: number;
  readonly meshes: number;
  /** Instanced meshes, and the copies they draw between them. */
  readonly instancedMeshes: number;
  readonly instances: number;
  readonly skinnedMeshes: number;
  readonly lights: number;
  readonly shadowLights: number;
  /**
   * The meshes holding the most triangles, copies included: where a scene
   * over its triangle budget should look first. Counted from the scene
   * graph, so before frustum culling and without shadow passes.
   */
  readonly heaviest: readonly HeavyMesh[];
  /** Triangles in skinned meshes (characters), scene graph, before culling. */
  readonly skinnedTriangles: number;
  /** The textures holding the most memory, largest first. */
  readonly largestTextures: readonly HeavyTexture[];
}

export interface HeavyTexture {
  /** The texture's name, or its kind and size when it has none. */
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
  readonly compressed: boolean;
}

export interface HeavyMesh {
  readonly label: string;
  readonly triangles: number;
  readonly copies: number;
}

/** How many of the heaviest meshes a cost lists. */
const HEAVIEST = 8;

/**
 * A name a person can find in the code: the object's, its geometry's, its
 * material's, or the nearest named parent's. Failing all of those, what it
 * is made of: geometry type, material type and colour, which is usually
 * enough to tell a window strip from a kerb.
 */
function labelOf(
  object: Object3D,
  geometry: BufferGeometry,
  material: Material | undefined,
): string {
  if (object.name !== '') return object.name;
  if (geometry.name !== '') return geometry.name;
  if (material !== undefined && material.name !== '') return `${object.type} (${material.name})`;
  for (let up = object.parent; up !== null; up = up.parent) {
    if (up.name !== '') return `${object.type} in ${up.name}`;
  }
  const colour = (material as (Material & { color?: { getHexString: () => string } }) | undefined)
    ?.color;
  const paint = colour === undefined ? '' : ` #${colour.getHexString()}`;
  return `${object.type} (${geometry.type}, ${material?.type ?? 'no material'}${paint})`;
}

function trianglesOf(geometry: BufferGeometry): number {
  const vertices =
    geometry.index !== null ? geometry.index.count : (geometry.attributes['position']?.count ?? 0);
  const drawn = Number.isFinite(geometry.drawRange.count)
    ? Math.min(vertices, geometry.drawRange.count)
    : vertices;
  return Math.floor(drawn / 3);
}

const MIPMAP_FILTERS: ReadonlySet<number> = new Set([
  NearestMipmapNearestFilter,
  NearestMipmapLinearFilter,
  LinearMipmapNearestFilter,
  LinearMipmapLinearFilter,
]);

function channelsOf(format: number): number {
  switch (format) {
    case AlphaFormat:
    case RedFormat:
    case RedIntegerFormat:
      return 1;
    case RGFormat:
      return 2;
    case RGBFormat:
      return 3;
    case RGBAFormat:
    case RGBAIntegerFormat:
      return 4;
    default:
      return 4;
  }
}

function bytesPerChannel(type: number): number {
  switch (type) {
    case UnsignedByteType:
    case ByteType:
      return 1;
    case ShortType:
    case UnsignedShortType:
    case HalfFloatType:
      return 2;
    case IntType:
    case UnsignedIntType:
    case FloatType:
      return 4;
    default:
      return 1;
  }
}

interface Sized {
  readonly width?: number;
  readonly height?: number;
  readonly depth?: number;
  readonly naturalWidth?: number;
  readonly naturalHeight?: number;
  readonly videoWidth?: number;
  readonly videoHeight?: number;
}

function sizeOf(image: unknown): {
  readonly width: number;
  readonly height: number;
  readonly depth: number;
} {
  if (image === null || typeof image !== 'object') return { width: 0, height: 0, depth: 1 };
  const sized = image as Sized;
  const width = sized.videoWidth || sized.naturalWidth || sized.width || 0;
  const height = sized.videoHeight || sized.naturalHeight || sized.height || 0;
  return { width, height, depth: sized.depth ?? 1 };
}

/** One texture's estimated GPU bytes, mip chain included. */
export function textureBytes(texture: Texture): number {
  /*
   * A compressed texture (KTX2 among them) carries its own mip levels as
   * byte arrays, already in the size the GPU keeps: count them as they are.
   */
  const levels = (texture as Texture & { mipmaps?: unknown }).mipmaps;
  if ((texture as Texture & { isCompressedTexture?: boolean }).isCompressedTexture === true) {
    if (!Array.isArray(levels)) return 0;
    let total = 0;
    for (const level of levels as readonly { readonly data?: ArrayBufferView }[]) {
      total += level.data?.byteLength ?? 0;
    }
    return total;
  }

  const faces = Array.isArray(texture.image)
    ? (texture.image as readonly unknown[])
    : [texture.image];
  const texel = channelsOf(texture.format) * bytesPerChannel(texture.type);
  let base = 0;
  for (const face of faces) {
    const { width, height, depth } = sizeOf(face);
    base += width * height * depth * texel;
  }
  /* A full mip chain adds a third. */
  const mipped = texture.generateMipmaps && MIPMAP_FILTERS.has(texture.minFilter);
  return Math.round(mipped ? (base * 4) / 3 : base);
}

function isTexture(value: unknown): value is Texture {
  return (
    value !== null &&
    typeof value === 'object' &&
    (value as { isTexture?: boolean }).isTexture === true
  );
}

/** Every texture a material samples: its maps, and a shader's uniforms. */
function texturesOf(material: Material, into: Set<Texture>): void {
  for (const value of Object.values(material)) {
    if (isTexture(value)) into.add(value);
  }
  const uniforms = (material as Material & { uniforms?: Record<string, { value?: unknown }> })
    .uniforms;
  if (uniforms === undefined) return;
  for (const uniform of Object.values(uniforms)) {
    if (isTexture(uniform.value)) into.add(uniform.value);
  }
}

type Attribute = BufferAttribute | InterleavedBufferAttribute;

function attributeBytes(attribute: Attribute, seen: Set<unknown>): number {
  const interleaved =
    (attribute as InterleavedBufferAttribute).isInterleavedBufferAttribute === true;
  const owner: unknown = interleaved ? (attribute as InterleavedBufferAttribute).data : attribute;
  if (seen.has(owner)) return 0;
  seen.add(owner);
  const array = interleaved
    ? (attribute as InterleavedBufferAttribute).data.array
    : (attribute as BufferAttribute).array;
  return array.byteLength;
}

function geometryBytes(geometry: BufferGeometry, seen: Set<unknown>): number {
  let total = 0;
  for (const attribute of Object.values(geometry.attributes))
    total += attributeBytes(attribute, seen);
  for (const list of Object.values(geometry.morphAttributes)) {
    for (const attribute of list ?? []) total += attributeBytes(attribute, seen);
  }
  if (geometry.index !== null) total += attributeBytes(geometry.index, seen);
  return total;
}

interface Drawable extends Object3D {
  readonly geometry?: BufferGeometry;
  readonly material?: Material | readonly Material[];
  readonly isMesh?: boolean;
  readonly isInstancedMesh?: boolean;
  readonly isBatchedMesh?: boolean;
  readonly isSkinnedMesh?: boolean;
  readonly count?: number;
  readonly instanceMatrix?: BufferAttribute;
  readonly instanceColor?: BufferAttribute | null;
}

function shadowBytes(light: Light): number {
  const shadow = (light as Light & { shadow?: { mapSize: { x: number; y: number } } }).shadow;
  if (shadow === undefined || !light.castShadow) return 0;
  /* A depth buffer and a colour target, four bytes each; a point light renders six faces. */
  const faces = (light as Light & { isPointLight?: boolean }).isPointLight === true ? 6 : 1;
  return shadow.mapSize.x * shadow.mapSize.y * 8 * faces;
}

/** Walks the scene once and prices what it holds. */
export function sceneCost(
  scene: Object3D & { background?: unknown; environment?: unknown },
): SceneCost {
  const textures = new Set<Texture>();
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const buffers = new Set<unknown>();
  let geometryTotal = 0;
  let meshes = 0;
  let instancedMeshes = 0;
  let instances = 0;
  let skinnedMeshes = 0;
  let lights = 0;
  let shadowLights = 0;
  let shadowMapBytes = 0;
  const heavy: HeavyMesh[] = [];
  let skinnedTriangles = 0;

  if (isTexture(scene.background)) textures.add(scene.background);
  if (isTexture(scene.environment)) textures.add(scene.environment);

  /*
   * Only what is shown: a texture or buffer is uploaded the first time it is
   * drawn, so an object hidden from the start holds nothing on the GPU.
   */
  scene.traverseVisible((object) => {
    const light = object as Light;
    if (light.isLight === true) {
      lights += 1;
      const bytes = shadowBytes(light);
      if (bytes > 0) shadowLights += 1;
      shadowMapBytes += bytes;
      return;
    }
    const drawable = object as Drawable;
    if (drawable.geometry === undefined || drawable.material === undefined) return;
    if (drawable.isMesh === true) meshes += 1;
    const copies = drawable.isInstancedMesh === true ? (drawable.count ?? 0) : 1;
    const first = Array.isArray(drawable.material)
      ? (drawable.material as readonly Material[])[0]
      : (drawable.material as Material);
    heavy.push({
      label: labelOf(object, drawable.geometry, first),
      triangles: trianglesOf(drawable.geometry) * copies,
      copies,
    });
    if (drawable.isSkinnedMesh === true) {
      skinnedMeshes += 1;
      skinnedTriangles += trianglesOf(drawable.geometry);
    }
    if (drawable.isInstancedMesh === true) {
      instancedMeshes += 1;
      instances += drawable.count ?? 0;
      if (drawable.instanceMatrix !== undefined)
        geometryTotal += attributeBytes(drawable.instanceMatrix, buffers);
      if (drawable.instanceColor) geometryTotal += attributeBytes(drawable.instanceColor, buffers);
    }
    if (!geometries.has(drawable.geometry)) {
      geometries.add(drawable.geometry);
      geometryTotal += geometryBytes(drawable.geometry, buffers);
    }
    const list = Array.isArray(drawable.material)
      ? (drawable.material as readonly Material[])
      : [drawable.material as Material];
    for (const material of list) {
      if (materials.has(material)) continue;
      materials.add(material);
      texturesOf(material, textures);
    }
  });

  let textureTotal = 0;
  const priced: HeavyTexture[] = [];
  for (const texture of textures) {
    const bytes = textureBytes(texture);
    textureTotal += bytes;
    const first: unknown = Array.isArray(texture.image)
      ? (texture.image as unknown[])[0]
      : texture.image;
    const { width, height } = sizeOf(first);
    const compressed =
      (texture as Texture & { isCompressedTexture?: boolean }).isCompressedTexture === true;
    const kind = Array.isArray(texture.image) ? 'cube' : compressed ? 'compressed' : 'image';
    priced.push({
      label: texture.name !== '' ? texture.name : kind,
      width,
      height,
      bytes,
      compressed,
    });
  }

  return {
    textures: textures.size,
    textureBytes: textureTotal,
    shadowMapBytes,
    geometries: geometries.size,
    geometryBytes: geometryTotal,
    materials: materials.size,
    meshes,
    instancedMeshes,
    instances,
    skinnedMeshes,
    lights,
    shadowLights,
    skinnedTriangles,
    largestTextures: priced.sort((a, b) => b.bytes - a.bytes).slice(0, HEAVIEST),
    heaviest: heavy.sort((a, b) => b.triangles - a.triangles).slice(0, HEAVIEST),
  };
}
