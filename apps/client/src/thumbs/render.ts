/**
 * A picture of the real thing, for any tile that shows something you can
 * own: the shop, the bag, the phone's "your things", a receipt.
 *
 * The flat is drawn from `scene/props/registry.ts`: one builder per kind of
 * object, the same parts the world stands in a room. A tile that shows that
 * object, lit like a product shot on a transparent ground, says "this lamp"
 * where a line icon only said "a lamp". So every item the props know how to
 * build is rendered once, offscreen, and kept.
 *
 * Kept cheap for a phone:
 *  - one renderer for all of them, made on the first request and let go
 *    (context and all) a few seconds after the last one, so a shell screen
 *    never holds a second GPU context while the player is in the world;
 *  - one render at a time, in the order the tiles came into view;
 *  - each picture kept by item id for the session, so scrolling back, or
 *    opening the bag after the shop, never draws the same object twice.
 *
 * An item the props cannot build (food, clothes) has no picture here and
 * the tile keeps its line icon. So does a device that will not give us a
 * WebGL context: `renderThumb` resolves to null and nothing is thrown.
 */

import {
  AmbientLight,
  Box3,
  type BufferGeometry,
  CircleGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  ACESFilmicToneMapping,
} from 'three';
import { PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import { bakedPictureFor, propShapeFor } from './shapes.ts';
import { BUILDERS } from '../scene/props/registry.ts';
import { composeMatrix, paintParts, placeParts } from '../scene/props/shapes.tsx';
import { paintedMaterialFor } from '../scene/props/materials.ts';

/**
 * What kind of thing a picture is of. Each kind has its own way of building
 * the object it shows; `prop` (furniture, lamps, plants, rugs) comes from
 * the flat's prop registry. Vehicles (Lane 12 and Lane 30's models) and
 * wearables (the socket pieces) join here as kinds of their own, each with
 * a `build` in `BUILDS`, and every tile that already shows a picture picks
 * them up with no change of its own.
 */
export type ThumbKind = 'prop';

/** Builds the meshes for one thing, or says it cannot. */
type Build = (id: string) => Group | null;

/** Pixels on each side of the picture: a 64px tile at 2x, with room to spare. */
const SIZE = 384;
/** How long the renderer waits for another request before it lets go. */
const IDLE_MS = 4000;
/** A three-quarter view from a little above, the way a catalogue shoots it. */
const VIEW = new Vector3(1, 0.72, 1.15).normalize();
const FOV = 26;
/** Breathing room round the object, as a share of its size. */
const MARGIN = 1.22;

const BUILDS: Readonly<Record<ThumbKind, Build>> = { prop: buildProp };

const pictures = new Map<string, string | null>();
const pending = new Map<string, Promise<string | null>>();
let queue: Promise<unknown> = Promise.resolve();
let renderer: WebGLRenderer | null = null;
let idle: ReturnType<typeof setTimeout> | null = null;

const keyOf = (kind: ThumbKind, id: string): string => `${kind}:${id}`;

/**
 * Where pictures come from. The hook asks only this, so another pipeline
 * (Cloud D's gallery previews, a prebaked atlas) can replace this renderer
 * with `setPictureSource` and no tile changes.
 */
export interface PictureSource {
  readonly can: (kind: ThumbKind, id: string) => boolean;
  readonly cached: (kind: ThumbKind, id: string) => string | null | undefined;
  readonly render: (kind: ThumbKind, id: string) => Promise<string | null>;
}

let source: PictureSource = {
  can: (kind, id) => canPicture(kind, id),
  cached: (kind, id) => cachedPicture(kind, id),
  render: (kind, id) => renderPicture(kind, id),
};

/** The source the hook reads from now. */
export function pictureSource(): PictureSource {
  return source;
}

/** Swap where pictures come from, for every tile from the next request on. */
export function setPictureSource(next: PictureSource): void {
  source = next;
}

/** Whether this thing has an object a picture can be made of. */
export function canPicture(kind: ThumbKind, id: string): boolean {
  switch (kind) {
    case 'prop':
      return bakedPictureFor(id) !== undefined;
  }
}

/** A picture already asked for this session, without asking for one. */
export function cachedPicture(kind: ThumbKind, id: string): string | null | undefined {
  return pictures.get(keyOf(kind, id));
}

/** The picture of this thing, rendered once and then remembered. */
export function renderPicture(kind: ThumbKind, id: string): Promise<string | null> {
  const key = keyOf(kind, id);
  /* A picture baked ahead of time is used as it is: nothing to render, and only now is it fetched. */
  const baked = bakedPictureFor(id);
  if (baked !== undefined) pictures.set(key, baked);
  const known = pictures.get(key);
  if (known !== undefined) return Promise.resolve(known);
  const waiting = pending.get(key);
  if (waiting !== undefined) return waiting;
  const job = queue.then(() => draw(kind, id));
  queue = job.catch(() => null);
  const settled = job
    .catch(() => null)
    .then((url) => {
      pictures.set(key, url);
      pending.delete(key);
      return url;
    });
  pending.set(key, settled);
  return settled;
}

/**
 * Take a turn with the one renderer, after whatever is already queued: for a
 * picture that is not a card, such as a good standing on a shop shelf. The
 * renderer is handed over at this size and put back as it was. Null when the
 * device gives no WebGL context.
 */
export function withPictureRenderer<T>(
  width: number,
  height: number,
  take: (gl: WebGLRenderer) => T,
): Promise<T | null> {
  const job = queue.then(() => {
    const gl = ensureRenderer();
    if (gl === null) return null;
    const mapping = gl.toneMapping;
    gl.setSize(width, height, false);
    try {
      return take(gl);
    } finally {
      gl.toneMapping = mapping;
      gl.shadowMap.enabled = false;
      gl.setSize(SIZE, SIZE, false);
      scheduleRelease();
    }
  });
  queue = job.catch(() => null);
  return job;
}

function draw(kind: ThumbKind, id: string): string | null {
  const subject = BUILDS[kind](id);
  if (subject === null) return null;
  const gl = ensureRenderer();
  if (gl === null) {
    release(subject);
    return null;
  }

  /* Framed on the thing alone, before the room it stands in is added. */
  const camera = frame(subject);
  const scene = new Scene();
  scene.add(subject);
  const corner = roomCorner(subject);
  scene.add(corner.group);
  scene.add(new HemisphereLight(0xfff4e6, 0x2a2c31, 1.1));
  scene.add(new AmbientLight(0xffffff, 0.25));
  const key = new DirectionalLight(0xfff1dc, 2.2);
  key.position.set(2, 3.5, 2.5);
  scene.add(key);
  const rim = new DirectionalLight(0xcfe0ff, 0.9);
  rim.position.set(-2.5, 1.5, -2);
  scene.add(rim);

  gl.render(scene, camera);
  const url = gl.domElement.toDataURL('image/png');
  release(subject);
  corner.dispose();
  scheduleRelease();
  return url;
}

/** The geometry each built subject owns, so it can be let go after its picture. */
/** How far the floor and walls reach past the thing, as a share of its size. */
const CORNER_REACH = 2.6;
/**
 * The contact shadow: many thin discs, widest first, so the edge fades
 * instead of stepping. Each is this dark; together they are a soft pool.
 */
const SHADOW_RINGS = 14;
const SHADOW_RING_OPACITY = 0.022;

/**
 * A lit corner of a room for the thing to stand in: a floor, two walls
 * behind it and a soft shadow where it meets the floor.
 *
 * A bare model on an empty card floats and shows every flat face. Standing
 * on a floor with its shadow it reads as a thing in a home, which is what it
 * is, and nothing about the model is hidden. The walls and floor take the
 * flat's own colours.
 */
function roomCorner(subject: Group): { readonly group: Group; readonly dispose: () => void } {
  const box = new Box3().setFromObject(subject);
  const size = box.getSize(new Vector3());
  const centre = box.getCenter(new Vector3());
  const span = Math.max(size.x, size.z, size.y * 0.6) * CORNER_REACH;
  const group = new Group();
  const made: BufferGeometry[] = [];
  const mats: MeshBasicMaterial[] = [];
  const add = (geometry: BufferGeometry, colour: string, opacity = 1): Mesh => {
    const material = new MeshBasicMaterial({
      color: colour,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
    });
    made.push(geometry);
    mats.push(material);
    const mesh = new Mesh(geometry, material);
    group.add(mesh);
    return mesh;
  };

  const floorY = box.min.y - 0.001;
  const floor = add(new PlaneGeometry(span, span), PALETTE.floorWood);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(centre.x, floorY, centre.z);
  /* The camera looks from +X and +Z, so the walls stand on the far two sides. */
  const back = add(new PlaneGeometry(span, span), PROPS.linen);
  back.position.set(centre.x, floorY + span / 2, centre.z - span / 2);
  const side = add(new PlaneGeometry(span, span), PROPS.linen);
  side.rotation.y = Math.PI / 2;
  side.position.set(centre.x - span / 2, floorY + span / 2, centre.z);

  const footprint = Math.max(size.x, size.z) * 0.62;
  for (let ring = 0; ring < SHADOW_RINGS; ring += 1) {
    const reach = 1.3 - (ring / SHADOW_RINGS) * 0.75;
    const disc = add(new CircleGeometry(footprint * reach, 48), '#000000', SHADOW_RING_OPACITY);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(centre.x, floorY + 0.0004 * (ring + 1), centre.z);
  }

  return {
    group,
    dispose: () => {
      for (const geometry of made) geometry.dispose();
      for (const material of mats) material.dispose();
    },
  };
}

const owned = new WeakMap<Group, readonly BufferGeometry[]>();

/** Let the geometry go once the picture is taken; materials are shared. */
export function release(subject: Group): void {
  for (const geometry of owned.get(subject) ?? []) geometry.dispose();
}

/** A piece of furniture, as the flat builds it, minus the light it throws. */
export function buildProp(itemId: string): Group | null {
  const def = propShapeFor(itemId);
  if (def === undefined) return null;

  const object: InteriorObjectDef = {
    id: `thumb-${itemId}`,
    kind: def.kind,
    room: 'thumb',
    x: 0,
    z: 0,
    width: def.width,
    depth: def.depth,
    height: def.height,
    rotation: 0,
    solid: def.solid,
  };
  const meshes = paintParts(
    placeParts(BUILDERS[def.kind](object), composeMatrix([0, 0, 0], [0, 0, 0])),
  );
  const subject = new Group();
  const kept: BufferGeometry[] = [];
  /* The light a lamp throws on the floor and the shade under a sofa are the
     room's, not the object's: left in, they set the frame and the lamp
     shrinks to a dot in the middle of its own pool. */
  for (const painted of meshes) {
    if (painted.surface === 'pool' || painted.surface === 'soft') {
      painted.geometry.dispose();
      continue;
    }
    kept.push(painted.geometry);
    subject.add(new Mesh(painted.geometry, paintedMaterialFor(painted.surface, painted.opacity)));
  }
  owned.set(subject, kept);
  return subject;
}

/** A camera that fits the whole object, however long, flat or tall it is. */
function frame(subject: Group): PerspectiveCamera {
  const box = new Box3().setFromObject(subject);
  const centre = box.getCenter(new Vector3());
  const radius = box.getSize(new Vector3()).length() / 2;
  const distance = (radius * MARGIN) / Math.sin(((FOV / 2) * Math.PI) / 180);
  const camera = new PerspectiveCamera(FOV, 1, distance / 100, distance * 4);
  camera.position.copy(centre).addScaledVector(VIEW, distance);
  camera.lookAt(centre);
  return camera;
}

function ensureRenderer(): WebGLRenderer | null {
  if (idle !== null) {
    clearTimeout(idle);
    idle = null;
  }
  if (renderer !== null) return renderer;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const made = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'low-power',
    });
    made.setPixelRatio(1);
    made.setSize(SIZE, SIZE, false);
    made.setClearColor(0x000000, 0);
    made.outputColorSpace = SRGBColorSpace;
    made.toneMapping = ACESFilmicToneMapping;
    renderer = made;
    return made;
  } catch {
    return null;
  }
}

function scheduleRelease(): void {
  if (idle !== null) clearTimeout(idle);
  idle = setTimeout(() => {
    idle = null;
    if (renderer === null) return;
    renderer.dispose();
    renderer.forceContextLoss();
    renderer = null;
  }, IDLE_MS);
}
