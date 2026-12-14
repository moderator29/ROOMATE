/**
 * A picture of the real thing, for a shop or bag tile.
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
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  ACESFilmicToneMapping,
} from 'three';
import { placeableFor, type InteriorObjectDef } from '@roomate/content';
import { BUILDERS } from '../../scene/props/registry.ts';
import { composeMatrix, paintParts, placeParts } from '../../scene/props/shapes.tsx';
import { paintedMaterialFor } from '../../scene/props/materials.ts';

/** Pixels on each side of the picture: a 64px tile at 2x, with room to spare. */
const SIZE = 192;
/** How long the renderer waits for another request before it lets go. */
const IDLE_MS = 4000;
/** A three-quarter view from a little above, the way a catalogue shoots it. */
const VIEW = new Vector3(1, 0.72, 1.15).normalize();
const FOV = 26;
/** Breathing room round the object, as a share of its size. */
const MARGIN = 1.22;

const pictures = new Map<string, string | null>();
const pending = new Map<string, Promise<string | null>>();
let queue: Promise<unknown> = Promise.resolve();
let renderer: WebGLRenderer | null = null;
let idle: ReturnType<typeof setTimeout> | null = null;

/** Whether this item has an object the props can draw. */
export function hasThumb(itemId: string): boolean {
  return placeableFor(itemId) !== undefined;
}

/** A picture already made this session, without asking for one. */
export function cachedThumb(itemId: string): string | null | undefined {
  return pictures.get(itemId);
}

/** The picture of this item, rendered once and then remembered. */
export function renderThumb(itemId: string): Promise<string | null> {
  const known = pictures.get(itemId);
  if (known !== undefined) return Promise.resolve(known);
  const waiting = pending.get(itemId);
  if (waiting !== undefined) return waiting;
  const job = queue.then(() => draw(itemId));
  queue = job.catch(() => null);
  const settled = job
    .catch(() => null)
    .then((url) => {
      pictures.set(itemId, url);
      pending.delete(itemId);
      return url;
    });
  pending.set(itemId, settled);
  return settled;
}

function draw(itemId: string): string | null {
  const def = placeableFor(itemId);
  if (def === undefined) return null;
  const gl = ensureRenderer();
  if (gl === null) return null;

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
  /* The light a lamp throws on the floor and the shade under a sofa are the
     room's, not the object's: left in, they set the frame and the lamp
     shrinks to a dot in the middle of its own pool. */
  for (const painted of meshes.filter((m) => m.surface !== 'pool' && m.surface !== 'soft')) {
    subject.add(new Mesh(painted.geometry, paintedMaterialFor(painted.surface, painted.opacity)));
  }

  const scene = new Scene();
  scene.add(subject);
  scene.add(new HemisphereLight(0xfff4e6, 0x2a2c31, 1.1));
  scene.add(new AmbientLight(0xffffff, 0.25));
  const key = new DirectionalLight(0xfff1dc, 2.2);
  key.position.set(2, 3.5, 2.5);
  scene.add(key);
  const rim = new DirectionalLight(0xcfe0ff, 0.9);
  rim.position.set(-2.5, 1.5, -2);
  scene.add(rim);

  const camera = frame(subject);
  gl.render(scene, camera);
  const url = gl.domElement.toDataURL('image/png');

  for (const painted of meshes) painted.geometry.dispose();
  scheduleRelease();
  return url;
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
