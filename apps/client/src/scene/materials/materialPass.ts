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

import { MATERIAL_PASS, MATERIAL_PASS_PALETTE, type MaterialPassParams } from '@roomate/content';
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

/**
 * A colour texture through the pass. `pixels` is RGBA bytes in sRGB, as a
 * canvas gives them; a new array is returned and alpha is left alone.
 *
 * 1. The texture's variation is scaled toward its mean colour: stains,
 *    scuffs and baked shadow fade, the overall colour stays.
 * 2. Anything still much darker than the mean is lifted: that is the grime.
 * 3. Each colour is pulled toward the world palette.
 */
export function passPixels(
  pixels: Uint8ClampedArray,
  params: MaterialPassParams = MATERIAL_PASS,
  palette: readonly Rgb[] = WORLD_PALETTE,
): Uint8ClampedArray {
  const count = pixels.length / 4;
  const out = new Uint8ClampedArray(pixels.length);
  if (count === 0) return out;
  let mr = 0;
  let mg = 0;
  let mb = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    mr += pixels[i] ?? 0;
    mg += pixels[i + 1] ?? 0;
    mb += pixels[i + 2] ?? 0;
  }
  mr /= count;
  mg /= count;
  mb /= count;
  const floor = luminance(mr, mg, mb) * params.grimeFloor;

  for (let i = 0; i < pixels.length; i += 4) {
    let r = mr + ((pixels[i] ?? 0) - mr) * params.detail;
    let g = mg + ((pixels[i + 1] ?? 0) - mg) * params.detail;
    let b = mb + ((pixels[i + 2] ?? 0) - mb) * params.detail;
    const light = luminance(r, g, b);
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

const passedTextures = new WeakMap<Texture, Texture>();

/** A colour texture through the pass, drawn once and remembered. Needs a browser canvas. */
export function passTexture(texture: Texture, params: MaterialPassParams = MATERIAL_PASS): Texture {
  const known = passedTextures.get(texture);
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
  data.data.set(passPixels(data.data, params));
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
  passedTextures.set(texture, passed);
  return passed;
}

/**
 * One material through the pass. Returns a new material; the one passed in
 * is not changed, so a viewer can show both. A material that is not a
 * standard (PBR) material is returned as it is.
 */
export function passMaterial(
  material: Material,
  params: MaterialPassParams = MATERIAL_PASS,
  remap: (texture: Texture) => Texture = (texture) => passTexture(texture, params),
): Material {
  if (!(material instanceof MeshStandardMaterial)) return material;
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
    passed.map = remap(material.map);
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
 * Edges softened: shading is smoothed across every edge gentler than the
 * crease angle, so a model built of hard facets reads as one moulded shape.
 * Real corners stay corners. Returns a new geometry.
 */
export function softenEdges(
  geometry: BufferGeometry,
  params: MaterialPassParams = MATERIAL_PASS,
): BufferGeometry {
  return toCreasedNormals(geometry, (params.creaseAngleDegrees * Math.PI) / 180);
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
