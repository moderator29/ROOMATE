/**
 * The ROOMATE material pass: the one function that turns a photoreal base
 * into something that belongs beside the raccoons.
 *
 * The style rule (main coordinator, 14 December 2026, docs/DECISIONS.md):
 * photoreal CC0 bases are allowed only through this pass: simplified
 * roughness, palette moved onto the world palette, no scanned grime or dirt
 * maps, edges softened. GRAPHICS.md rule one: a quality upgrade, never an
 * art-style replacement.
 *
 * What it does to one material:
 *
 * - **Roughness and metal**: the scanned roughness and metalness maps are
 *   dropped. A surface is either matte at one roughness or a soft metal.
 * - **Grime**: the ambient-occlusion map (baked dirt and contact shadow) is
 *   dropped, and in the colour texture the dark outliers are lifted.
 * - **Palette**: the colour texture keeps a share of its variation and every
 *   colour is pulled toward the world palette's nearest colours.
 * - **Edges**: the normal map is weakened, and `softenEdges` smooths the
 *   shading across every edge that is not a real corner.
 *
 * The pixel work and the surface rule are pure functions, tested without a
 * browser. The numbers are `MATERIAL_PASS` in `packages/content`. The game
 * and the Asset Gallery's viewer both call `passObject`; nothing else in the
 * repository should restyle a third-party material.
 */

import {
  FOLIAGE_NAMES,
  GLASS_NAMES,
  MATERIAL_PASS,
  MATERIAL_PASS_KINDS,
  MATERIAL_PASS_PALETTE,
  type MaterialPassKind,
  type MaterialPassParams,
} from '@roomate/content';
import {
  CanvasTexture,
  Color,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  SkinnedMesh,
  Vector2,
  type BufferGeometry,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Rgb = readonly [number, number, number];

export function hexToRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

const luminance = (r: number, g: number, b: number): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/**
 * Where the world palette would put a colour: a blend of the palette, each
 * colour weighted by how near it is. It is a smooth function of the input,
 * so a gradient in the texture stays a gradient and never bands.
 */
export function paletteTarget(
  r: number,
  g: number,
  b: number,
  palette: readonly Rgb[],
  focus: number,
): Rgb {
  let weightSum = 0;
  let tr = 0;
  let tg = 0;
  let tb = 0;
  for (const [pr, pg, pb] of palette) {
    const distance = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
    const weight = 1 / (distance + 24) ** focus;
    weightSum += weight;
    tr += pr * weight;
    tg += pg * weight;
    tb += pb * weight;
  }
  return [tr / weightSum, tg / weightSum, tb / weightSum];
}

/** One colour through the pass: for a material that has no colour texture. */
export function passColour(
  rgb: Rgb,
  params: MaterialPassParams = MATERIAL_PASS,
  palette: readonly Rgb[] = WORLD_PALETTE,
): Rgb {
  const [r, g, b] = rgb;
  const [tr, tg, tb] = paletteTarget(r, g, b, palette, params.paletteFocus);
  const k = params.paletteStrength;
  return [r + (tr - r) * k, g + (tg - g) * k, b + (tb - b) * k];
}

const WORLD_PALETTE: readonly Rgb[] = MATERIAL_PASS_PALETTE.map(hexToRgb);

/** The local-mean grid is this many cells on its longer side. */
const MEAN_CELLS = 48;

interface MeanGrid {
  readonly columns: number;
  readonly rows: number;
  /** RGB per cell. */
  readonly cells: Float32Array;
}

/**
 * The texture's colour, region by region. One mean for the whole image would
 * drag a model's wood and its leather toward the same mud, because both live
 * in one atlas; a coarse grid of means keeps each region's own colour.
 */
function meanGrid(pixels: Uint8ClampedArray, width: number, height: number): MeanGrid {
  const scale = MEAN_CELLS / Math.max(width, height);
  const columns = Math.max(1, Math.round(width * scale));
  const rows = Math.max(1, Math.round(height * scale));
  const sums = new Float32Array(columns * rows * 3);
  const counts = new Uint32Array(columns * rows);
  for (let y = 0; y < height; y += 1) {
    const row = Math.min(rows - 1, Math.floor((y / height) * rows));
    for (let x = 0; x < width; x += 1) {
      const cell = row * columns + Math.min(columns - 1, Math.floor((x / width) * columns));
      const i = (y * width + x) * 4;
      sums[cell * 3] = (sums[cell * 3] ?? 0) + (pixels[i] ?? 0);
      sums[cell * 3 + 1] = (sums[cell * 3 + 1] ?? 0) + (pixels[i + 1] ?? 0);
      sums[cell * 3 + 2] = (sums[cell * 3 + 2] ?? 0) + (pixels[i + 2] ?? 0);
      counts[cell] = (counts[cell] ?? 0) + 1;
    }
  }
  for (let cell = 0; cell < counts.length; cell += 1) {
    const count = Math.max(1, counts[cell] ?? 1);
    sums[cell * 3] = (sums[cell * 3] ?? 0) / count;
    sums[cell * 3 + 1] = (sums[cell * 3 + 1] ?? 0) / count;
    sums[cell * 3 + 2] = (sums[cell * 3 + 2] ?? 0) / count;
  }
  return { columns, rows, cells: sums };
}

/** The grid read between its cells, so the local mean has no seams. */
function localMean(grid: MeanGrid, u: number, v: number, out: [number, number, number]): void {
  const gx = Math.min(Math.max(u * grid.columns - 0.5, 0), grid.columns - 1);
  const gy = Math.min(Math.max(v * grid.rows - 0.5, 0), grid.rows - 1);
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const x1 = Math.min(grid.columns - 1, x0 + 1);
  const y1 = Math.min(grid.rows - 1, y0 + 1);
  const fx = gx - x0;
  const fy = gy - y0;
  for (let channel = 0; channel < 3; channel += 1) {
    const at = (x: number, y: number): number =>
      grid.cells[(y * grid.columns + x) * 3 + channel] ?? 0;
    const top = at(x0, y0) + (at(x1, y0) - at(x0, y0)) * fx;
    const bottom = at(x0, y1) + (at(x1, y1) - at(x0, y1)) * fx;
    out[channel] = top + (bottom - top) * fy;
  }
}

/**
 * A colour texture through the pass. `pixels` is RGBA bytes in sRGB, as a
 * canvas gives them, `width` by `height`; a new array is returned and alpha
 * is left alone.
 *
 * 1. Each texel's difference from the colour of its own region is scaled
 *    down: stains, scuffs and baked shadow fade, the region's colour stays.
 * 2. Anything still much darker than its region is lifted: that is the grime.
 * 3. Each colour is pulled toward the world palette.
 */
export function passPixels(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  params: MaterialPassParams = MATERIAL_PASS,
  palette: readonly Rgb[] = WORLD_PALETTE,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(pixels.length);
  if (width <= 0 || height <= 0 || pixels.length < width * height * 4) return out;
  const grid = meanGrid(pixels, width, height);
  const mean: [number, number, number] = [0, 0, 0];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      localMean(grid, (x + 0.5) / width, (y + 0.5) / height, mean);
      let r = mean[0] + ((pixels[i] ?? 0) - mean[0]) * params.detail;
      let g = mean[1] + ((pixels[i + 1] ?? 0) - mean[1]) * params.detail;
      let b = mean[2] + ((pixels[i + 2] ?? 0) - mean[2]) * params.detail;
      const light = luminance(r, g, b);
      const floor = luminance(mean[0], mean[1], mean[2]) * params.grimeFloor;
      if (light < floor && light > 0) {
        const lift = floor / light;
        r *= lift;
        g *= lift;
        b *= lift;
      }
      const [pr, pg, pb] = passColour([r, g, b], params, palette);
      out[i] = pr;
      out[i + 1] = pg;
      out[i + 2] = pb;
      out[i + 3] = pixels[i + 3] ?? 255;
    }
  }
  return out;
}

export interface Surface {
  readonly roughness: number;
  readonly metalness: number;
}

/**
 * Simplified roughness: a surface is matte, or it is a soft metal. A scanned
 * metalness map makes no surface metal on its own; only a material that says
 * it is metal as a whole is treated as one.
 */
export function simplifiedSurface(
  scanned: { readonly metalness: number; readonly hasMetalnessMap: boolean },
  params: MaterialPassParams = MATERIAL_PASS,
): Surface {
  const metal = !scanned.hasMetalnessMap && scanned.metalness >= params.metalThreshold;
  return metal
    ? { roughness: params.metalRoughness, metalness: params.metalness }
    : { roughness: params.matteRoughness, metalness: 0 };
}

/**
 * What kind of surface a material is, for the pass. Read from what the
 * material does first (it lets light through, it gives light, it is cut out
 * with an alpha test) and from its name second.
 */
export function materialKind(material: MeshStandardMaterial): MaterialPassKind {
  const transmission =
    'transmission' in material && typeof material.transmission === 'number'
      ? material.transmission
      : 0;
  if (transmission > 0 || GLASS_NAMES.test(material.name)) return 'glass';
  if (material.transparent && material.opacity < 0.9 && material.alphaTest === 0) return 'glass';
  const glows =
    material.emissiveIntensity > 0 &&
    material.emissive.r + material.emissive.g + material.emissive.b > 0;
  if (glows || material.emissiveMap !== null) return 'lamp';
  if (material.alphaTest > 0 || FOLIAGE_NAMES.test(material.name)) return 'foliage';
  return 'general';
}

/** The parameters for one kind of surface: the general ones, with that kind's changes. */
export function paramsFor(
  kind: MaterialPassKind,
  params: MaterialPassParams = MATERIAL_PASS,
): MaterialPassParams {
  return kind === 'general' ? params : { ...params, ...MATERIAL_PASS_KINDS[kind] };
}

const passedTextures = new WeakMap<Texture, Map<string, Texture>>();

/** A colour texture through the pass, drawn once and remembered. Needs a browser canvas. */
export function passTexture(texture: Texture, params: MaterialPassParams = MATERIAL_PASS): Texture {
  // The same texture can be passed with different parameters for different kinds.
  const key = `${String(params.detail)}/${String(params.grimeFloor)}/${String(params.paletteStrength)}/${String(params.paletteFocus)}/${String(params.textureSide)}`;
  const known = passedTextures.get(texture)?.get(key);
  if (known !== undefined) return known;
  const image = texture.image as CanvasImageSource & { width: number; height: number };
  const scale = Math.min(1, params.textureSide / Math.max(image.width, image.height, 1));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (context === null) return texture;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const data = context.getImageData(0, 0, canvas.width, canvas.height);
  data.data.set(passPixels(data.data, canvas.width, canvas.height, params));
  context.putImageData(data, 0, 0);

  const passed = new CanvasTexture(canvas);
  passed.colorSpace = SRGBColorSpace;
  passed.flipY = texture.flipY;
  passed.wrapS = texture.wrapS;
  passed.wrapT = texture.wrapT;
  passed.repeat.copy(texture.repeat);
  passed.offset.copy(texture.offset);
  passed.rotation = texture.rotation;
  passed.center.copy(texture.center);
  passed.channel = texture.channel;
  passed.name = `${texture.name} (material pass)`;
  const byParams = passedTextures.get(texture) ?? new Map<string, Texture>();
  byParams.set(key, passed);
  passedTextures.set(texture, byParams);
  return passed;
}

/**
 * One material through the pass. Returns a new material; the one passed in
 * is not changed, so a viewer can show both. Glass, foliage and lamps get
 * their own parameters (`materialKind`). A material that is not a standard
 * (PBR) material is returned as it is.
 */
export function passMaterial(
  material: Material,
  general: MaterialPassParams = MATERIAL_PASS,
  remap?: (texture: Texture) => Texture,
): Material {
  if (!(material instanceof MeshStandardMaterial)) return material;
  const kind = materialKind(material);
  const params = paramsFor(kind, general);
  const passed = material.clone();
  const surface = simplifiedSurface(
    { metalness: material.metalness, hasMetalnessMap: material.metalnessMap !== null },
    params,
  );
  passed.roughness = surface.roughness;
  passed.metalness = surface.metalness;
  passed.roughnessMap = null;
  passed.metalnessMap = null;
  passed.aoMap = null;
  passed.envMapIntensity = params.environmentStrength;
  passed.normalScale = new Vector2(
    material.normalScale.x * params.normalStrength,
    material.normalScale.y * params.normalStrength,
  );
  if (material.map !== null) {
    passed.map = remap === undefined ? passTexture(material.map, params) : remap(material.map);
  } else {
    const srgb = material.color.clone().convertLinearToSRGB();
    const [r, g, b] = passColour([srgb.r * 255, srgb.g * 255, srgb.b * 255], params);
    passed.color = new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);
  }
  passed.name = `${material.name} (material pass)`;
  passed.needsUpdate = true;
  return passed;
}

/**
 * Whether a geometry is shaded in hard facets: it has no normals of its own,
 * or it is unindexed, so no two triangles share a corner. A model that
 * arrives with its author's smooth normals is left alone: recomputing them
 * would throw away shading somebody modelled on purpose.
 */
export function isFaceted(geometry: BufferGeometry): boolean {
  return geometry.getAttribute('normal') === undefined || geometry.getIndex() === null;
}

/**
 * Edges softened: shading is smoothed across every edge gentler than the
 * crease angle, so a model built of hard facets reads as one moulded shape.
 * Real corners stay corners. Returns a new geometry, or the same one when it
 * is already smooth.
 */
export function softenEdges(
  geometry: BufferGeometry,
  params: MaterialPassParams = MATERIAL_PASS,
): BufferGeometry {
  if (!isFaceted(geometry)) return geometry;
  // `toCreasedNormals` rewrites an unindexed geometry in place; work on a copy.
  return toCreasedNormals(geometry.clone(), (params.creaseAngleDegrees * Math.PI) / 180);
}

export interface PassObjectOptions {
  readonly params?: MaterialPassParams;
  /** Leave the geometry as it is. A skinned mesh is always left: its normals follow its bones. */
  readonly keepEdges?: boolean;
}

/**
 * A whole model through the pass, in place: every standard material is
 * replaced by its passed copy and every static mesh has its edges softened.
 * Returns a function that puts the model back as it was, which is how the
 * gallery shows the raw candidate and the passed one side by side.
 */
export function passObject(root: Object3D, options: PassObjectOptions = {}): () => void {
  const params = options.params ?? MATERIAL_PASS;
  const undo: (() => void)[] = [];
  const passed = new Map<Material, Material>();
  const once = (material: Material): Material => {
    const known = passed.get(material);
    if (known !== undefined) return known;
    const made = passMaterial(material, params);
    passed.set(material, made);
    return made;
  };
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const mesh = node as Mesh<BufferGeometry, Material | Material[]>;
    const { material, geometry } = mesh;
    mesh.material = Array.isArray(material) ? material.map(once) : once(material);
    if (options.keepEdges !== true && !(mesh instanceof SkinnedMesh)) {
      mesh.geometry = softenEdges(geometry, params);
    }
    undo.push(() => {
      if (mesh.geometry !== geometry) mesh.geometry.dispose();
      mesh.material = material;
      mesh.geometry = geometry;
    });
  });
  return () => {
    undo.forEach((step) => {
      step();
    });
    for (const [original, made] of passed) {
      if (made !== original) made.dispose();
    }
  };
}
