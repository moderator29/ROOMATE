/**
 * The parts every prop is built from, and the merge that turns a flat full of
 * them into a handful of draw calls.
 *
 * A prop is described as a list of `Part`s — a shape, a colour and where it
 * sits inside the object's own footprint. Nothing in the room is shiny,
 * metallic or textured, so the whole flat needs only a few materials, and
 * once the geometry is baked into world space every part sharing a material
 * can be merged into one mesh. That is what keeps a phone at frame rate.
 *
 * The locked look (`docs/ART-DIRECTION.md`) is real proportions with softened
 * forms, so beside the plain box and cylinder there are turned shapes
 * (`lathe`), bent rods (`tube`) and boxes eased on every edge (`soft`): a
 * prop seen close by the upright camera is built from those, not from two
 * recoloured primitives.
 */

import {
  BoxGeometry,
  BufferAttribute,
  CatmullRomCurve3,
  CircleGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Euler,
  LatheGeometry,
  Matrix3,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { PIECE_ATTRIBUTE } from '../camera/pieceTable.ts';

export type Vec3 = readonly [number, number, number];

/**
 * Which material family a part belongs to.
 * - `solid` is everything the light touches.
 * - `floor` is lit the same way but never casts: a plank joint must not drop
 *   a shadow on the floor it is painted on.
 * - `leaf` is solid, plus the shader sway that keeps foliage and curtains alive.
 * - `glow` is painted light: a lit screen, a bulb, the inside of the fridge.
 * - `soft` is a flat translucent decal: a contact shadow.
 * - `pool` is a painted pool of warm light, which the hour dims or raises.
 */
/**
 * `gloss` is a polished surface that holds a highlight from the sun: car
 * paint, chrome, a terrazzo floor, a steel counter. `glass` is see-through
 * with a highlight: a terminal's curtain wall, a shop window, a windscreen.
 * Both are the quality bar's "nothing is a flat colour" (`docs/QUALITY-BAR.md`).
 */
export type Surface =
  | 'solid'
  | 'leaf'
  | 'floor'
  | 'glow'
  | 'soft'
  | 'pool'
  | 'gloss'
  | 'glass'
  /** A home's window pane: glass clear enough to see the street through. */
  | 'pane'
  /** Real plaster and oak slats (`INTERIOR_TEXTURES`), tiled in world metres. */
  | 'plaster'
  /** Printed paper: the foods' shared label sheet (`food/labels.ts`). */
  | 'print'
  /** Printed paper: the shop goods' own label sheet (`goods/labels.ts`). */
  | 'goods-print'
  | 'oak-slats'
  /** The rebuilt home's surfaces: real brick and timber, in world metres. */
  | 'old-brick'
  | 'timber'
  /** Upholstery and hung cloth: a velvet weave on the shape's own UVs, in metres. */
  | 'cloth'
  /** Worn hide, on the shape's own UVs as well. */
  | 'leather'
  /** Fire: painted light that licks upwards, pinned at the foot of its own shape. */
  | 'flame';

export type PartShape =
  | { readonly form: 'box'; readonly size: Vec3 }
  | { readonly form: 'round'; readonly size: Vec3 }
  | {
      readonly form: 'cylinder';
      readonly top: number;
      readonly bottom: number;
      readonly height: number;
      readonly sides?: number;
    }
  | { readonly form: 'cone'; readonly radius: number; readonly height: number }
  | { readonly form: 'ball'; readonly radius: number }
  /** A flat patch lying on the floor: rugs, light pools, contact shadows. */
  | { readonly form: 'decal'; readonly size: readonly [number, number] }
  /** A round patch lying on the floor: the pool a lamp paints. */
  | { readonly form: 'disc'; readonly radius: number }
  /**
   * A turned shape: a profile of [radius, height] points spun about the
   * upright axis. A stool seat with a soft edge, a basin, a lamp foot, a mug.
   */
  | {
      readonly form: 'lathe';
      readonly profile: readonly (readonly [number, number])[];
      readonly sides?: number;
      /**
       * Folds down its length: how many, and how deep as a share of the
       * radius. Hanging cloth is a turned shape that pleats: a coat, a curtain.
       */
      readonly folds?: readonly [number, number];
    }
  /** A bent rod through the given points: a hook, a tap, a handle, a rail. */
  | {
      readonly form: 'tube';
      readonly path: readonly Vec3[];
      readonly radius: number;
      readonly sides?: number;
      readonly closed?: boolean;
    }
  /** A box with every edge eased: a cushion, a cistern, an appliance case. */
  | {
      readonly form: 'soft';
      readonly size: Vec3;
      readonly radius: number;
      /** A rounder ease, for cloth seen close: a pillow, a rolled sheet. */
      readonly smooth?: boolean;
    }
  /** Shaped once by its own builder and kept; every use of it is a copy. */
  | { readonly form: 'made'; readonly geometry: BufferGeometry };

export interface PartExtra {
  /** Rotation in radians, applied about the part's own centre. */
  readonly turn?: Vec3;
  /** Non-uniform scale, for shapes a primitive cannot give on its own. */
  readonly scale?: Vec3;
  readonly surface?: Surface;
  readonly opacity?: number;
  /**
   * Keeps the part out of the merge and gives it its own named group, so
   * another system can move it: the fridge door, the lamp, the TV screen.
   */
  readonly node?: string;
  /**
   * Where that named group's origin sits, relative to the object. A door
   * hinges about its edge, so it is given a pivot there rather than at the
   * middle of the object.
   */
  readonly pivot?: Vec3;
}

export interface Part extends PartExtra {
  readonly shape: PartShape;
  readonly colour: string;
  /** Centre of the part, relative to the object's origin on its own floor. */
  readonly at: Vec3;
}

const part = (shape: PartShape, colour: string, at: Vec3, extra: PartExtra): Part => ({
  shape,
  colour,
  at,
  ...extra,
});

export const box = (colour: string, at: Vec3, size: Vec3, extra: PartExtra = {}): Part =>
  part({ form: 'box', size }, colour, at, extra);

/** A box with rounded vertical edges: the soft toy silhouette of the refs. */
export const round = (colour: string, at: Vec3, size: Vec3, extra: PartExtra = {}): Part =>
  part({ form: 'round', size }, colour, at, extra);

export const cylinder = (
  colour: string,
  at: Vec3,
  dims: readonly [number, number, number],
  extra: PartExtra = {},
): Part =>
  part({ form: 'cylinder', top: dims[0], bottom: dims[1], height: dims[2] }, colour, at, extra);

export const cone = (
  colour: string,
  at: Vec3,
  dims: readonly [number, number],
  extra: PartExtra = {},
): Part => part({ form: 'cone', radius: dims[0], height: dims[1] }, colour, at, extra);

export const ball = (colour: string, at: Vec3, radius: number, extra: PartExtra = {}): Part =>
  part({ form: 'ball', radius }, colour, at, extra);

/** A turned shape from a [radius, height] profile, bottom to top. */
export const lathe = (
  colour: string,
  at: Vec3,
  profile: readonly (readonly [number, number])[],
  extra: PartExtra & { readonly sides?: number; readonly folds?: readonly [number, number] } = {},
): Part => {
  const { sides, folds, ...rest } = extra;
  return part(
    {
      form: 'lathe',
      profile,
      ...(sides === undefined ? {} : { sides }),
      ...(folds === undefined ? {} : { folds }),
    },
    colour,
    at,
    rest,
  );
};

/** A rod bent smoothly through `path`, in metres from the part's `at`. */
export const tube = (
  colour: string,
  at: Vec3,
  path: readonly Vec3[],
  radius: number,
  extra: PartExtra & { readonly sides?: number; readonly closed?: boolean } = {},
): Part => {
  const { sides, closed, ...rest } = extra;
  return part(
    {
      form: 'tube',
      path,
      radius,
      ...(sides === undefined ? {} : { sides }),
      ...(closed === undefined ? {} : { closed }),
    },
    colour,
    at,
    rest,
  );
};

/** A box with every edge eased by `radius`. */
export const soft = (
  colour: string,
  at: Vec3,
  size: Vec3,
  radius: number,
  extra: PartExtra & { readonly smooth?: boolean } = {},
): Part => {
  const { smooth, ...rest } = extra;
  return part(
    smooth === true ? { form: 'soft', size, radius, smooth } : { form: 'soft', size, radius },
    colour,
    at,
    rest,
  );
};

export const disc = (colour: string, at: Vec3, radius: number, extra: PartExtra = {}): Part =>
  part({ form: 'disc', radius }, colour, at, extra);

export const decal = (
  colour: string,
  at: Vec3,
  size: readonly [number, number],
  extra: PartExtra = {},
): Part => part({ form: 'decal', size }, colour, at, extra);

/**
 * A painted pool of light: two discs, the outer one fainter, so the edge
 * steps down rather than ending in a hard line. There are no textures in
 * this project, so a gradient has to be built out of geometry.
 *
 * These are geometry rather than lights, so they do not know the time on
 * their own: the `pool` surface is what lets the hour dim every one of them
 * at once, faint at noon and warm at night.
 */
export function lightPool(colour: string, at: Vec3, radius: number): Part[] {
  return [disc(colour, at, radius * 1.15, { surface: 'pool', opacity: 0.24 })];
}
/** Corner radius of a rounded box, held under a quarter of the short side. */
const CORNER = 0.06;
/** Round shapes are low-poly on purpose; this is the budget for a full turn. */
const SIDES = 10;
/** A turned shape is seen close and by its outline, so it gets a rounder turn. */
const LATHE_SIDES = 12;

function roundedGeometry(size: Vec3): BufferGeometry {
  const [w, h, d] = size;
  const radius = Math.min(CORNER, w / 2.5, d / 2.5);
  const shape = new Shape();
  const x = -w / 2;
  const z = -d / 2;
  shape.moveTo(x + radius, z);
  shape.lineTo(x + w - radius, z);
  shape.quadraticCurveTo(x + w, z, x + w, z + radius);
  shape.lineTo(x + w, z + d - radius);
  shape.quadraticCurveTo(x + w, z + d, x + w - radius, z + d);
  shape.lineTo(x + radius, z + d);
  shape.quadraticCurveTo(x, z + d, x, z + d - radius);
  shape.lineTo(x, z + radius);
  shape.quadraticCurveTo(x, z, x + radius, z);
  const geometry = new ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 2 });
  // Extrude builds along +Z from zero; stand it up so `h` is the height and
  // centre it, so a rounded box sits exactly where a plain box would.
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -h / 2, 0);
  return geometry;
}

/** A box eased on all twelve edges: a rounded plan, extruded with a bevel. */
function softGeometry(size: Vec3, wanted: number, smooth = false): BufferGeometry {
  const [w, h, d] = size;
  const radius = Math.max(0.002, Math.min(wanted, w / 2.2, h / 2.2, d / 2.2));
  const iw = w - radius * 2;
  const id = d - radius * 2;
  const corner = Math.min(radius, iw / 2, id / 2);
  const shape = new Shape();
  const x = -iw / 2;
  const z = -id / 2;
  shape.moveTo(x + corner, z);
  shape.lineTo(x + iw - corner, z);
  shape.quadraticCurveTo(x + iw, z, x + iw, z + corner);
  shape.lineTo(x + iw, z + id - corner);
  shape.quadraticCurveTo(x + iw, z + id, x + iw - corner, z + id);
  shape.lineTo(x + corner, z + id);
  shape.quadraticCurveTo(x, z + id, x, z + id - corner);
  shape.lineTo(x, z + corner);
  shape.quadraticCurveTo(x, z, x + corner, z);
  const geometry = new ExtrudeGeometry(shape, {
    depth: h - radius * 2,
    bevelEnabled: true,
    bevelSize: radius,
    bevelThickness: radius,
    bevelSegments: smooth ? 3 : 1,
    curveSegments: smooth ? 4 : 1,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -h / 2 + radius, 0);
  return geometry;
}

function tubeGeometry(
  path: readonly Vec3[],
  radius: number,
  sides: number,
  closed: boolean,
): BufferGeometry {
  const curve = new CatmullRomCurve3(
    path.map(([x, y, z]) => new Vector3(x, y, z)),
    closed,
    'catmullrom',
    0.35,
  );
  const spans = path.length - (closed ? 0 : 1);
  return new TubeGeometry(curve, Math.max(1, spans * 2), radius, sides, closed);
}

/** A turned shape, pleated if it has folds: each fold pulls the wall in and lets it out again. */
function latheGeometry(
  profile: readonly (readonly [number, number])[],
  sides: number,
  folds: readonly [number, number] | undefined,
): BufferGeometry {
  const geometry = new LatheGeometry(
    profile.map(([radius, y]) => new Vector2(radius, y)),
    sides,
  );
  if (folds === undefined) return geometry;
  const [count, depth] = folds;
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const pleat = 1 + depth * Math.cos(Math.atan2(z, x) * count);
    position.setXYZ(i, x * pleat, position.getY(i), z * pleat);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function geometryFor(shape: PartShape): BufferGeometry {
  switch (shape.form) {
    case 'box':
      return new BoxGeometry(shape.size[0], shape.size[1], shape.size[2]);
    case 'round':
      return roundedGeometry(shape.size);
    case 'cylinder':
      return new CylinderGeometry(shape.top, shape.bottom, shape.height, shape.sides ?? SIDES);
    case 'cone':
      return new ConeGeometry(shape.radius, shape.height, 5);
    case 'ball':
      return new SphereGeometry(shape.radius, 8, 6);
    case 'lathe':
      return latheGeometry(shape.profile, shape.sides ?? LATHE_SIDES, shape.folds);
    case 'tube':
      return tubeGeometry(shape.path, shape.radius, shape.sides ?? 5, shape.closed ?? false);
    case 'soft':
      return softGeometry(shape.size, shape.radius, shape.smooth);
    case 'decal': {
      const plane = new PlaneGeometry(shape.size[0], shape.size[1]);
      plane.rotateX(-Math.PI / 2);
      return plane;
    }
    case 'made':
      return shape.geometry.clone();
    case 'disc': {
      const circle = new CircleGeometry(shape.radius, 14);
      circle.rotateX(-Math.PI / 2);
      return circle;
    }
  }
}

/** Points round a soft patch, and how far out it is still at full strength, as a share. */
const SOFT_PATCH = { around: 12, full: 0.45 } as const;

/** Light and shade lying on the floor: they have no edge. */
const fadesOut = ({ shape, surface }: Part): boolean =>
  (surface === 'soft' || surface === 'pool') && (shape.form === 'decal' || shape.form === 'disc');

/**
 * A patch at full strength in its middle and nothing at its rim: a drawn edge
 * on a shadow or a pool of light reads as a sheet of card from close by.
 */
function softPatch(shape: PartShape): Template {
  const { around, full } = SOFT_PATCH;
  const [w, d] =
    shape.form === 'decal'
      ? shape.size
      : shape.form === 'disc'
        ? [shape.radius * 2, shape.radius * 2]
        : [0, 0];
  /* A shadow keeps the corners of what casts it, eased; light is round. */
  const square = shape.form === 'decal' ? 0.6 : 1;
  const at = (i: number, out: number): readonly [number, number, number, number] => {
    const turn = (i / around) * Math.PI * 2;
    const bend = (v: number): number => Math.sign(v) * Math.abs(v) ** square;
    return [
      (bend(Math.cos(turn)) * w * out) / 2,
      0,
      (bend(Math.sin(turn)) * d * out) / 2,
      out === 1 ? 0 : 1,
    ];
  };
  const corners = Array.from({ length: around }, (_, i) => [
    [0, 0, 0, 1] as const,
    at(i + 1, full),
    at(i, full),
    at(i, full),
    at(i + 1, full),
    at(i + 1, 1),
    at(i, full),
    at(i + 1, 1),
    at(i, 1),
  ]).flat();
  return {
    count: corners.length,
    position: corners.flatMap(([x, y, z]) => [x, y, z]),
    normal: corners.flatMap(() => [0, 1, 0]),
    uv: corners.flatMap(() => [0, 0]),
    shade: null,
    strength: corners.map(([, , , strength]) => strength),
  };
}

/** A part with the world transform of the object it belongs to already in it. */
export interface PlacedPart {
  readonly part: Part;
  readonly matrix: Matrix4;
  /**
   * The slot of the piece this part belongs to (`camera/pieceTable.ts`), so a
   * whole piece of merged furniture can be cleared from in front of the
   * lens. Left out, the part is never cleared.
   */
  readonly piece?: number;
}

export interface MergedMesh {
  readonly key: string;
  readonly surface: Surface;
  readonly colour: string;
  readonly opacity: number;
  readonly geometry: BufferGeometry;
}

const keyOf = (surface: Surface, colour: string, opacity: number): string =>
  `${surface}|${colour}|${opacity}`;

/** One shape's vertices with nothing shared between faces, ready to be copied into a merge. */
interface Template {
  readonly count: number;
  readonly position: ArrayLike<number>;
  readonly normal: ArrayLike<number>;
  readonly uv: ArrayLike<number>;
  /** Red, green and blue a vertex, where a made shape comes shaded: the part's colour is laid over it. */
  readonly shade: ArrayLike<number> | null;
  /** How much of its opacity each vertex keeps, where a patch fades out. */
  readonly strength: ArrayLike<number> | null;
}

/**
 * Every shape built so far, by its numbers. Kept between merges: the flat is
 * merged again whenever a wall is cut for the camera or a thing is moved,
 * and nearly every shape in it is one it had before.
 */
const templates = new Map<string, Template>();
/** Shapes kept before the store is emptied and starts again; a home uses a few hundred. */
const MAX_TEMPLATES = 4_000;
/** Made shapes are told apart by the geometry itself: writing one out as text costs more than building it. */
const madeTemplates = new WeakMap<BufferGeometry, Template>();

function templateFor(part: Part, fading: boolean): Template {
  const { shape } = part;
  if (shape.form === 'made') {
    const kept = madeTemplates.get(shape.geometry) ?? templateOf(shape);
    madeTemplates.set(shape.geometry, kept);
    return kept;
  }
  const soft = fading && fadesOut(part);
  const key = `${soft ? 'soft' : ''}${JSON.stringify(shape)}`;
  const known = templates.get(key);
  if (known !== undefined) return known;
  if (templates.size >= MAX_TEMPLATES) templates.clear();
  const made = soft ? softPatch(shape) : templateOf(shape);
  templates.set(key, made);
  return made;
}

function templateOf(shape: PartShape): Template {
  const built = geometryFor(shape);
  // Extruded shapes arrive flattened already, so only index the ones that are.
  const flat = built.index ? built.toNonIndexed() : built;
  const shaded = flat.hasAttribute('color') ? flat.getAttribute('color') : null;
  return {
    count: flat.getAttribute('position').count,
    position: flat.getAttribute('position').array,
    normal: flat.getAttribute('normal').array,
    uv: flat.getAttribute('uv').array,
    shade:
      shaded === null
        ? null
        : Float32Array.from({ length: shaded.count * 3 }, (_, i) =>
            shaded.getComponent(Math.floor(i / 3), i % 3),
          ),
    strength: null,
  };
}

interface Baked {
  readonly key: string;
  /** The first part of the group: what they all share can be read off it. */
  readonly first: Part;
  readonly geometry: BufferGeometry;
}

/**
 * Bakes parts into world space, one geometry per key, writing each part's
 * vertices straight into the finished arrays.
 *
 * It used to make a geometry per part, flatten it, move it and then copy the
 * lot again to merge it. A flat is thousands of parts drawn from a few
 * hundred shapes, and that was the longest freeze of the whole load. Each
 * different shape is now built once and copied; the numbers are the same.
 *
 * `paint` is how many colour channels a surface's vertices carry, or null
 * where the colour stays on the material.
 */
function bakeGroups(
  placed: readonly PlacedPart[],
  keyFor: (surface: Surface, colour: string, opacity: number) => string,
  paint: ((surface: Surface) => 3 | 4) | null,
): Baked[] {
  const groups = new Map<
    string,
    { readonly first: Part; readonly items: { placed: PlacedPart; template: Template }[] }
  >();
  for (const one of placed) {
    const { part } = one;
    const template = templateFor(part, paint !== null);
    const key = keyFor(part.surface ?? 'solid', part.colour, part.opacity ?? 1);
    const group = groups.get(key);
    if (group === undefined) groups.set(key, { first: part, items: [{ placed: one, template }] });
    else group.items.push({ placed: one, template });
  }

  const turn = new Matrix3();
  const colour = new Color();
  return [...groups].map(([key, { first, items }]) => {
    const total = items.reduce((sum, { template }) => sum + template.count, 0);
    const channels = paint?.(first.surface ?? 'solid') ?? 0;
    const position = new Float32Array(total * 3);
    const normal = new Float32Array(total * 3);
    const uv = new Float32Array(total * 2);
    const painted = new Float32Array(total * channels);
    let at = 0;
    for (const { placed: one, template } of items) {
      const from = one.matrix.elements;
      const n = turn.getNormalMatrix(one.matrix).elements;
      if (channels > 0) colour.set(one.part.colour);
      /* A pool's own strength is the material's, which the hour dims. */
      const alpha = first.surface === 'pool' ? 1 : (one.part.opacity ?? 1);
      uv.set(template.uv, at * 2);
      for (let v = 0; v < template.count; v += 1, at += 1) {
        const x = template.position[v * 3] ?? 0;
        const y = template.position[v * 3 + 1] ?? 0;
        const z = template.position[v * 3 + 2] ?? 0;
        position[at * 3] = from[0] * x + from[4] * y + from[8] * z + from[12];
        position[at * 3 + 1] = from[1] * x + from[5] * y + from[9] * z + from[13];
        position[at * 3 + 2] = from[2] * x + from[6] * y + from[10] * z + from[14];
        const nx = template.normal[v * 3] ?? 0;
        const ny = template.normal[v * 3 + 1] ?? 0;
        const nz = template.normal[v * 3 + 2] ?? 0;
        const wx = n[0] * nx + n[3] * ny + n[6] * nz;
        const wy = n[1] * nx + n[4] * ny + n[7] * nz;
        const wz = n[2] * nx + n[5] * ny + n[8] * nz;
        const long = Math.sqrt(wx * wx + wy * wy + wz * wz) || 1;
        normal[at * 3] = wx / long;
        normal[at * 3 + 1] = wy / long;
        normal[at * 3 + 2] = wz / long;
        if (channels > 0) {
          painted[at * channels] = colour.r * (template.shade?.[v * 3] ?? 1);
          painted[at * channels + 1] = colour.g * (template.shade?.[v * 3 + 1] ?? 1);
          painted[at * channels + 2] = colour.b * (template.shade?.[v * 3 + 2] ?? 1);
          if (channels === 4) painted[at * channels + 3] = alpha * (template.strength?.[v] ?? 1);
        }
      }
    }
    const pieces = items.some(({ placed: one }) => (one.piece ?? 0) > 0)
      ? new Float32Array(total)
      : null;
    if (pieces !== null) {
      let from = 0;
      for (const { placed: one, template } of items) {
        pieces.fill(one.piece ?? 0, from, from + template.count);
        from += template.count;
      }
    }
    const geometry = new BufferGeometry();
    if (pieces !== null) geometry.setAttribute(PIECE_ATTRIBUTE, new BufferAttribute(pieces, 1));
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('normal', new BufferAttribute(normal, 3));
    geometry.setAttribute('uv', new BufferAttribute(uv, 2));
    if (channels > 0) geometry.setAttribute('color', new BufferAttribute(painted, channels));
    return { key, first, geometry };
  });
}

/**
 * Bake every part into world space and merge the ones that share a material.
 * One mesh per colour, not one per prop: a flat with four hundred boxes in it
 * still draws in the time a phone has.
 */
export function mergeParts(placed: readonly PlacedPart[]): MergedMesh[] {
  return bakeGroups(
    placed,
    (surface, colour, opacity) => keyOf(surface, colour, opacity),
    null,
  ).map(({ key, first, geometry }) => ({
    key,
    surface: first.surface ?? 'solid',
    colour: first.colour,
    opacity: first.opacity ?? 1,
    geometry,
  }));
}

/**
 * A merged mesh that carries its colours in its vertices.
 *
 * One mesh per *surface*, not one per colour. `mergeParts` above keys on the
 * colour as well, which is right for the few small sets that use it — but it
 * means a palette is a draw-call budget: every new hex a prop invents is
 * another call, and Fairlight Square's forty prop kinds were twenty-two of
 * them on their own, more than half of Market Row's whole frame.
 *
 * Baking the colour into a vertex attribute instead costs three floats a
 * vertex and nothing per frame, and the pixels are identical: `Color` is
 * converted to the renderer's working space on construction, which is
 * exactly what three expects of a vertex colour, and the material's own
 * colour is left white so the multiply is an identity.
 */
export interface PaintedMesh {
  readonly key: string;
  readonly surface: Surface;
  /**
   * Material-level opacity. Only `pool` uses it: the hour multiplies it, so
   * a pool's own strength has to stay on the material rather than move into
   * the vertices, and pools group by opacity as well as by surface.
   */
  readonly opacity: number;
  readonly geometry: BufferGeometry;
}

/** `soft` has its opacity part by part, and both fade out towards their rims. */
const paintsAlpha = (surface: Surface): boolean => surface === 'soft' || surface === 'pool';

const paintKeyOf = (surface: Surface, opacity: number): string =>
  surface === 'pool' ? `pool|${opacity}` : surface;

/**
 * Bake every part into world space and merge everything that shares a
 * surface, with each part's colour written into its own vertices.
 *
 * One draw call per surface for a whole scene of props, whatever its palette.
 */
export function paintParts(placed: readonly PlacedPart[]): PaintedMesh[] {
  return bakeGroups(
    placed,
    (surface, _colour, opacity) => paintKeyOf(surface, opacity),
    (surface) => (paintsAlpha(surface) ? 4 : 3),
  ).map(({ key, first, geometry }) => ({
    key,
    surface: first.surface ?? 'solid',
    opacity: first.opacity ?? 1,
    geometry,
  }));
}

/** A world transform from a position and an XYZ Euler rotation. */
export function composeMatrix(position: Vec3, rotation: Vec3, scale: Vec3 = [1, 1, 1]): Matrix4 {
  return new Matrix4().compose(
    new Vector3(position[0], position[1], position[2]),
    new Quaternion().setFromEuler(new Euler(rotation[0], rotation[1], rotation[2], 'XYZ')),
    new Vector3(scale[0], scale[1], scale[2]),
  );
}

/** Put a prop's parts into world space under one transform. */
export function placeParts(parts: readonly Part[], world: Matrix4): PlacedPart[] {
  return parts.map((part) => ({
    part,
    matrix: world
      .clone()
      .multiply(composeMatrix(part.at, part.turn ?? [0, 0, 0], part.scale ?? [1, 1, 1])),
  }));
}
