/**
 * The hero car, assembled: the refined shell and its four doors from
 * `hero-car.glb`, the cabin built in code, four wheels, the steering wheel,
 * lamps and, on the taxi, the roof sign.
 *
 * The tree:
 *
 *   root            the car's place on the road (the caller sets it)
 *   ├ fitted        the whole car at `HERO_CAR.fit`, sized for raccoons
 *   │ ├ sprung      pitch, roll and bounce over the wheels
 *   │ │ ├ shell, cabin, dials, screen
 *   │ │ ├ door.fl … a pivot on each hinge line, holding its panel and card
 *   │ │ └ steering  the wheel on its column, turned about its own axis
 *   │ └ wheel × 4  each a steer pivot holding a spin pivot
 *   └ riders        follows `sprung` unscaled: the raccoons sit in here
 *
 * `poseHeroCar` drives it every frame from a plain state object, so a
 * script, the drive and a film can all move the same car.
 */

import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  PlaneGeometry,
  type Texture,
} from 'three';
import { cutOpening, sunroofParts } from './sunroof.ts';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  HERO_CAR,
  HERO_CAR_URL,
  HERO_DOORS,
  type HeroDoor,
  type HeroLivery,
} from '@roomate/content';
import { readoutKph } from '@roomate/sim';
import {
  DIALS_MOUNT,
  SCREEN_MOUNT,
  STEERING_MOUNT,
  buildCabin,
  buildDoorCard,
  buildSteeringWheel,
  joined,
  type CabinParts,
  type CabinSlot,
} from './cabin.ts';
import { WHEEL_TURN_PER_STEER } from './wheelGrip.ts';
import { DIAL, cabinTextures } from './cabinTextures.ts';

/** The file's parts, by mesh name (`body.paint`, `door.fl.glass`, `wheel.tyre`). */
export interface HeroCarSource {
  readonly parts: ReadonlyMap<string, Mesh<BufferGeometry, Material>>;
  /** Wheel centres and size from the file's extras, before `scale`. */
  readonly wheels: {
    readonly frontZ: number;
    readonly rearZ: number;
    readonly trackHalf: number;
    readonly radius: number;
  };
  readonly hinges: {
    readonly front: { readonly z: number; readonly x: number };
    readonly rear: { readonly z: number; readonly x: number };
  };
}

let loading: Promise<HeroCarSource> | null = null;

function isMesh(object: Object3D): object is Mesh<BufferGeometry, Material> {
  return object instanceof Mesh && !Array.isArray(object.material);
}

/**
 * The mesh's geometry in plain floats, its node's transform baked in. The
 * file is quantised (positions as normalised integers under a scaled node),
 * and a quantised attribute cannot hold the car's metres.
 */
function floatGeometry(mesh: Mesh<BufferGeometry, Material>): BufferGeometry {
  const source = mesh.geometry;
  const made = new BufferGeometry();
  const count = source.getAttribute('position').count;
  for (const [name, size] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
  ] as const) {
    const from = source.getAttribute(name);
    if (from === undefined) continue;
    const out = new Float32Array(count * size);
    for (let i = 0; i < count; i += 1) {
      out[i * size] = from.getX(i);
      out[i * size + 1] = from.getY(i);
      if (size === 3) out[i * size + 2] = from.getZ(i);
    }
    made.setAttribute(name, new BufferAttribute(out, size));
  }
  const index = source.getIndex();
  if (index !== null) made.setIndex(new BufferAttribute(Uint32Array.from(index.array), 1));
  made.applyMatrix4(mesh.matrixWorld);
  return made;
}

interface Extras {
  wheels?: HeroCarSource['wheels'];
  hinges?: HeroCarSource['hinges'];
}

let ready: HeroCarSource | null = null;

/** The file, if it has already come: a car that can be drawn this frame. */
export function heroCarSource(): HeroCarSource | null {
  return ready;
}

/** Load the hero car's file once per tab. */
export function loadHeroCar(): Promise<HeroCarSource> {
  if (loading !== null) return loading;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loading = loader.loadAsync(HERO_CAR_URL).then((gltf) => {
    const parts = new Map<string, Mesh<BufferGeometry, Material>>();
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((object) => {
      if (!isMesh(object)) return;
      /* Mesh names use underscores (`door_fl_glass`); they are read here with dots. */
      const flat = new Mesh(floatGeometry(object), object.material);
      parts.set(object.name.replace(/_/g, '.'), flat);
    });
    const extras = gltf.scene.userData as Extras;
    ready = {
      parts,
      wheels: extras.wheels ?? { frontZ: 1.1, rearZ: -1.3, trackHalf: 0.7, radius: 0.3 },
      hinges: extras.hinges ?? { front: { z: 0.69, x: 0.84 }, rear: { z: -0.3, x: 0.86 } },
    };
    return ready;
  });
  return loading;
}

/** What the caller asks of the car each frame. */
export interface HeroCarState {
  /** 0 shut, 1 fully open, per door. */
  readonly doors: Readonly<Record<HeroDoor, number>>;
  /** Road wheels' angle, radians, left positive. */
  readonly steer: number;
  /** How far the car has rolled, metres: turns the wheels. */
  readonly rolledM: number;
  /** Body pitch and roll, radians; bounce, metres. */
  readonly pitch: number;
  readonly roll: number;
  readonly bounce: number;
  readonly headlamps: number;
  readonly braking: boolean;
  /** The dials and the screen: 0 dark (engine off), 1 lit, more while they sweep at the key. */
  readonly dash: number;
  /** The driver's window: 0 shut, 1 right down inside the door. */
  readonly window?: number;
  /** Metres a second, for the needle: the same speed the panel shows. */
  readonly speedMps?: number;
}

export const PARKED: HeroCarState = {
  doors: { fl: 0, fr: 0, rl: 0, rr: 0 },
  steer: 0,
  rolledM: 0,
  pitch: 0,
  roll: 0,
  bounce: 0,
  headlamps: 0,
  braking: false,
  dash: 0,
};

export interface HeroCarRig {
  readonly root: Group;
  readonly sprung: Group;
  /** The whole car at `HERO_CAR.fit`: a lens bolted to the car reads this. */
  readonly fitted: Group;
  /** Where passengers are drawn: `sprung`'s motion without its scale. */
  readonly riders: Group;
  readonly doors: Readonly<Record<HeroDoor, Group>>;
  readonly cabin: Group;
  readonly steering: Group;
  readonly wheels: readonly {
    readonly steer: Group;
    readonly spin: Group;
    readonly front: boolean;
  }[];
  readonly paint: MeshPhysicalMaterial;
  readonly lamps: {
    readonly head: MeshStandardMaterial | null;
    readonly tail: MeshStandardMaterial | null;
  };
  /** The driver's window, let down into its door. */
  readonly window: Mesh | null;
  /** The needles, turned about their own pins. */
  readonly needles: { readonly speed: Group; readonly revs: Group };
  /** The dials and the screen, lit with the engine. */
  readonly dash: readonly { readonly material: MeshStandardMaterial; readonly glow: number }[];
  readonly radius: number;
  readonly dispose: () => void;
}

/** One material for each cabin slot, vertex-coloured, sharing the painted textures. */
function cabinMaterial(slot: CabinSlot): Material {
  const t = cabinTextures();
  switch (slot) {
    case 'cloth':
      return new MeshStandardMaterial({
        vertexColors: true,
        map: t.fabric,
        roughness: 0.96,
        metalness: 0,
      });
    case 'vinyl':
      return new MeshPhysicalMaterial({
        vertexColors: true,
        map: t.grain,
        roughness: 0.5,
        metalness: 0,
        sheen: 0.4,
        sheenRoughness: 0.6,
      });
    case 'plastic':
      return new MeshStandardMaterial({
        vertexColors: true,
        map: t.grain,
        roughness: 0.72,
        metalness: 0,
      });
    case 'carpet':
      return new MeshStandardMaterial({
        vertexColors: true,
        map: t.carpet,
        roughness: 1,
        metalness: 0,
      });
    case 'metal':
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.9 });
    case 'mirror':
      return new MeshStandardMaterial({ color: '#dfe6ea', roughness: 0.02, metalness: 1 });
    case 'jamb':
      /* The rig hands the body's paint in; this is only the fallback. */
      return new MeshStandardMaterial({ roughness: 0.4, metalness: 0.4 });
  }
}

/**
 * Texture coordinates from position, projected on the face each triangle
 * looks along most, so one tiled texture lies at one size on every part.
 */
function boxProjected(geometry: BufferGeometry, metresPerTile: number): BufferGeometry {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 1) {
    const nx = Math.abs(normal.getX(i));
    const ny = Math.abs(normal.getY(i));
    const nz = Math.abs(normal.getZ(i));
    const x = position.getX(i) / metresPerTile;
    const y = position.getY(i) / metresPerTile;
    const z = position.getZ(i) / metresPerTile;
    const [u, v] = nx >= ny && nx >= nz ? [z, y] : ny >= nz ? [x, z] : [x, y];
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  return geometry;
}

const TILE_M: Readonly<Record<CabinSlot, number>> = {
  cloth: 0.09,
  vinyl: 0.12,
  plastic: 0.14,
  carpet: 0.2,
  metal: 1,
  mirror: 1,
  jamb: 1,
};

/** Meshes for a set of cabin parts, one per slot, into a group. */
function cabinMeshes(parts: CabinParts, into: Group, materials: Map<CabinSlot, Material>): void {
  for (const slot of parts.keys()) {
    const geometry = joined(parts, slot);
    if (geometry === null) continue;
    boxProjected(geometry, TILE_M[slot]);
    let material = materials.get(slot);
    if (material === undefined) {
      material = cabinMaterial(slot);
      materials.set(slot, material);
    }
    const mesh = new Mesh(geometry, material);
    mesh.name = `cabin.${slot}`;
    mesh.castShadow = slot !== 'mirror';
    mesh.receiveShadow = true;
    into.add(mesh);
  }
}

function lampMaterial(from: Material, colour: string): MeshStandardMaterial | null {
  if (!(from instanceof MeshStandardMaterial)) return null;
  const made = from.clone();
  made.emissive = new Color(colour);
  made.emissiveIntensity = 0;
  return made;
}

/** A face that shows a texture, `w` by `h`, looking along -Z, tilted about X. */
/** How far the driver's window goes down, in the file's metres. */
const WINDOW_DROP_M = 0.36;

/** Kilometres an hour each gear is good for, as the rev needle tells it. */
const GEAR_KPH = 26;

/** How far round each needle is, 0 to 1: the speed is the panel's own figure. */
export function dialShares(speedMps: number, engine: boolean): { speed: number; revs: number } {
  const kph = readoutKph(speedMps);
  const inGear = (kph % GEAR_KPH) / GEAR_KPH;
  return {
    speed: Math.min(1, kph / DIAL.maxKph),
    revs: !engine ? 0 : kph === 0 ? 0.11 : 0.2 + 0.35 * inGear,
  };
}

/** A needle's turn on its pin, radians, for how far round the dial it is (`paintDials`). */
export function needleTurn(share: number): number {
  return -(DIAL.fromRad + DIAL.sweepRad * share);
}

/** The needles over the two dials: the print has the figures, these have the drive. */
function dialNeedles(dials: Mesh): {
  needles: HeroCarRig['needles'];
  dispose: () => void;
} {
  const [w, h] = DIALS_MOUNT.size;
  const across = w / DIAL.texture[0];
  const up = h / DIAL.texture[1];
  const { tailPx, reachPx } = DIAL.needle;
  const geometry = new PlaneGeometry(tailPx + reachPx, 5).translate((reachPx - tailPx) / 2, 0, 0);
  const material = new MeshBasicMaterial({ color: '#ff7a3a', toneMapped: false });
  const over = (centreX: number): Group => {
    /* Squashed as the print is, to fit the same glass. */
    const pin = new Group();
    pin.position.set((centreX - DIAL.texture[0] / 2) * across, 0, 0.002);
    pin.scale.set(across, up, 1);
    const needle = new Group();
    needle.add(new Mesh(geometry, material));
    pin.add(needle);
    dials.add(pin);
    return needle;
  };
  return {
    needles: { speed: over(DIAL.speedAt), revs: over(DIAL.revsAt) },
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}

function face(texture: Texture, w: number, h: number, glow: number): Mesh {
  const material = new MeshStandardMaterial({
    map: texture,
    emissiveMap: texture,
    emissive: new Color('#ffffff'),
    emissiveIntensity: glow,
    roughness: 0.25,
  });
  const mesh = new Mesh(new PlaneGeometry(w, h), material);
  mesh.rotation.y = Math.PI;
  return mesh;
}

/** The taxi's roof sign: a lit box with the word front and back. */
function roofSign(): Mesh {
  const t = cabinTextures();
  const lit = new MeshStandardMaterial({
    map: t.sign,
    emissiveMap: t.sign,
    emissive: new Color('#ffffff'),
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  const side = new MeshStandardMaterial({ color: '#f4ecd8', roughness: 0.4 });
  /* BoxGeometry's groups: +x, -x, +y, -y, +z, -z. */
  const mesh = new Mesh(new BoxGeometry(0.52, 0.13, 0.18), [side, side, side, side, lit, lit]);
  mesh.name = 'taxi-sign';
  mesh.position.set(0, 1.635, -0.38);
  mesh.castShadow = true;
  return mesh;
}

const opened = new WeakMap<BufferGeometry, BufferGeometry>();

/** A part of the shell with the roof open, cut once for every car that has it. */
function openRoof(whole: BufferGeometry): BufferGeometry {
  const { opening, aboveM } = HERO_CAR.sunroof;
  const cut = opened.get(whole) ?? cutOpening(whole, opening, aboveM);
  opened.set(whole, cut);
  return cut;
}

/** Build one hero car from the loaded file. */
/**
 * The car, built. `paintColour` overrides the livery's paint: an owned car
 * wears the colour its owner bought. `sunroof` opens the roof (`sunroof.ts`).
 */
export function buildHeroCar(
  source: HeroCarSource,
  livery: HeroLivery,
  paintColour?: string,
  sunroof = false,
): HeroCarRig {
  const scale = HERO_CAR.scale;
  const root = new Group();
  root.name = 'hero-car';
  const fitted = new Group();
  fitted.name = 'fitted';
  fitted.scale.setScalar(HERO_CAR.fit);
  root.add(fitted);
  const sprung = new Group();
  fitted.add(sprung);
  const riders = new Group();
  riders.name = 'riders';
  root.add(riders);
  const shell = new Group();
  shell.scale.setScalar(scale);
  sprung.add(shell);

  const owned: { dispose: () => void }[] = [];
  const finish = HERO_CAR.paint;
  const paint = new MeshPhysicalMaterial({
    color: new Color(paintColour ?? HERO_CAR.livery[livery].paint),
    metalness: finish.metalness,
    roughness: finish.roughness,
    clearcoat: finish.clearcoat,
    clearcoatRoughness: finish.clearcoatRoughness,
    side: DoubleSide,
  });
  owned.push(paint);
  const glass = new MeshPhysicalMaterial({
    color: new Color(HERO_CAR.glass.colour),
    transparent: true,
    opacity: HERO_CAR.glass.opacity,
    roughness: HERO_CAR.glass.roughness,
    metalness: 0,
    specularIntensity: paintColour === undefined ? 1 : HERO_CAR.street.glassShine,
    side: DoubleSide,
    depthWrite: false,
  });
  owned.push(glass);
  let head: MeshStandardMaterial | null = null;
  let tail: MeshStandardMaterial | null = null;

  /** The file's material for a part, swapped for ours where we have one. */
  const materialOf = (name: string, from: Material): Material => {
    if (name.endsWith('.paint')) return paint;
    if (name.endsWith('.glass')) return glass;
    if (name.endsWith('.lamp-head')) {
      head ??= lampMaterial(from, '#fff3d6');
      return head ?? from;
    }
    if (name.endsWith('.lamp-tail')) {
      tail ??= lampMaterial(from, '#ff2a1a');
      return tail ?? from;
    }
    if (name.endsWith('.trim') && from instanceof MeshStandardMaterial) from.side = DoubleSide;
    return from;
  };

  /* Doors: a pivot on each hinge line, the panel inside it put back where it was. */
  const materials = new Map<CabinSlot, Material>([['jamb', paint]]);
  const doors = {} as Record<HeroDoor, Group>;
  let driverWindow: Mesh | null = null;
  for (const door of HERO_DOORS) {
    const hinge = door.startsWith('f') ? source.hinges.front : source.hinges.rear;
    const left = door.endsWith('l');
    const pivot = new Group();
    pivot.name = `door.${door}`;
    pivot.position.set((left ? hinge.x : -hinge.x) * scale, 0, hinge.z * scale);
    const panel = new Group();
    panel.position.set(-pivot.position.x, 0, -pivot.position.z);
    const skin = new Group();
    skin.scale.setScalar(scale);
    for (const [name, mesh] of source.parts) {
      if (!name.startsWith(`door.${door}.`)) continue;
      const part = new Mesh(mesh.geometry, materialOf(name, mesh.material));
      part.name = name;
      part.castShadow = !name.endsWith('.glass');
      part.receiveShadow = true;
      if (name === 'door.fl.glass') driverWindow = part;
      skin.add(part);
    }
    panel.add(skin);
    cabinMeshes(buildDoorCard(door), panel, materials);
    pivot.add(panel);
    sprung.add(pivot);
    doors[door] = pivot;
  }

  /* The static shell. */
  for (const [name, mesh] of source.parts) {
    if (!name.startsWith('body.')) continue;
    const part = new Mesh(
      sunroof ? openRoof(mesh.geometry) : mesh.geometry,
      materialOf(name, mesh.material),
    );
    part.name = name;
    part.castShadow = !name.endsWith('.glass');
    part.receiveShadow = true;
    shell.add(part);
  }
  const roof = source.parts.get('body.paint');
  if (sunroof && roof !== undefined) {
    const { meshes } = sunroofParts(roof.geometry);
    for (const mesh of meshes) {
      shell.add(mesh);
      owned.push(mesh.geometry, mesh.material as Material);
    }
  }

  /* The cabin. */
  const cabin = new Group();
  cabin.name = 'cabin';
  cabinMeshes(buildCabin(), cabin, materials);
  if (sunroof) {
    const { opening, aboveM } = HERO_CAR.sunroof;
    /* The lining is in the design frame, the shell in the file's. */
    const hole = {
      x0: opening.x0 * scale,
      x1: opening.x1 * scale,
      z0: opening.z0 * scale,
      z1: opening.z1 * scale,
    };
    for (const lining of cabin.children) {
      if (!(lining instanceof Mesh)) continue;
      const whole = lining.geometry as BufferGeometry;
      lining.geometry = cutOpening(whole, hole, aboveM * scale);
      whole.dispose();
    }
  }
  const t = cabinTextures();
  const dials = face(t.dials, DIALS_MOUNT.size[0], DIALS_MOUNT.size[1], 0.9);
  dials.position.set(...DIALS_MOUNT.at);
  dials.rotation.x = DIALS_MOUNT.tilt;
  const { needles, dispose: dropNeedles } = dialNeedles(dials);
  cabin.add(dials);
  const screen = face(t.screen, SCREEN_MOUNT.size[0], SCREEN_MOUNT.size[1], 0.75);
  screen.position.set(...SCREEN_MOUNT.at);
  screen.rotation.x = SCREEN_MOUNT.tilt;
  cabin.add(screen);
  const dash = [dials, screen].flatMap((mesh, i) =>
    mesh.material instanceof MeshStandardMaterial
      ? [{ material: mesh.material, glow: i === 0 ? HERO_CAR.dash.litGlow : 0.75 }]
      : [],
  );
  owned.push(dials.material as Material, screen.material as Material, { dispose: dropNeedles });
  sprung.add(cabin);

  /* The steering wheel: a tilt on the column, a turn about its own axis. */
  const column = new Group();
  column.position.set(...STEERING_MOUNT.at);
  column.rotation.x = STEERING_MOUNT.tilt;
  const steering = new Group();
  steering.name = 'steering';
  cabinMeshes(buildSteeringWheel(), steering, materials);
  column.add(steering);
  sprung.add(column);

  if (HERO_CAR.livery[livery].sign) sprung.add(roofSign());

  /* Wheels: one tyre from the file, four times, the right pair mirrored. */
  const tyre = source.parts.get('wheel.tyre');
  const wheels: { steer: Group; spin: Group; front: boolean }[] = [];
  const w = source.wheels;
  for (const [x, z, front] of [
    [w.trackHalf, w.frontZ, true],
    [-w.trackHalf, w.frontZ, true],
    [w.trackHalf, w.rearZ, false],
    [-w.trackHalf, w.rearZ, false],
  ] as const) {
    const steer = new Group();
    steer.position.set(x * scale, w.radius * scale, z * scale);
    const spin = new Group();
    if (tyre !== undefined) {
      const mesh = new Mesh(tyre.geometry, tyre.material);
      mesh.scale.set(x > 0 ? scale : -scale, scale, scale);
      mesh.castShadow = true;
      spin.add(mesh);
    }
    steer.add(spin);
    fitted.add(steer);
    wheels.push({ steer, spin, front });
  }

  /*
   * Swept: the weather lays its snow on every material it finds
   * (`winter/snowCover.ts`), and it lay on the headrests inside and over his
   * colour outside. Marked as covered, these are left alone.
   */
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    for (const material of [object.material].flat() as Material[])
      material.userData['roomateSnow'] = true;
  });

  return {
    root,
    sprung,
    fitted,
    riders,
    doors,
    cabin,
    steering,
    window: driverWindow,
    needles,
    wheels,
    paint,
    lamps: { head, tail },
    dash,
    radius: w.radius * scale * HERO_CAR.fit,
    dispose: () => {
      for (const thing of owned) thing.dispose();
      for (const material of materials.values()) material.dispose();
      root.traverse((object) => {
        if (object instanceof Mesh && object.name.startsWith('cabin.')) {
          (object.geometry as BufferGeometry).dispose();
        }
      });
      head?.dispose();
      tail?.dispose();
    },
  };
}

/** Ease a door: quick off the latch, slowing into its check strap. */
function doorEase(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return 1 - (1 - u) * (1 - u) * (1 - u);
}

/** Put the car in the state asked for. Cheap: transforms and two numbers. */
export function poseHeroCar(rig: HeroCarRig, state: HeroCarState): void {
  for (const door of HERO_DOORS) {
    const sign = door.endsWith('l') ? -1 : 1;
    const open = doorEase(state.doors[door]);
    rig.doors[door].rotation.y = (sign * open * (HERO_CAR.door.openDeg[door] * Math.PI)) / 180;
  }
  rig.steering.rotation.z = -state.steer * WHEEL_TURN_PER_STEER;
  if (rig.window !== null) {
    const down = state.window ?? 0;
    rig.window.position.y = -down * WINDOW_DROP_M;
    /* Right down it is inside the door, where its edge would show through the card. */
    rig.window.visible = down < 0.95;
  }
  const { speed, revs } = dialShares(state.speedMps ?? 0, state.dash > 0);
  rig.needles.speed.rotation.z = needleTurn(speed);
  rig.needles.revs.rotation.z = needleTurn(revs);
  const spin = state.rolledM / rig.radius;
  for (const wheel of rig.wheels) {
    wheel.steer.rotation.y = wheel.front ? state.steer : 0;
    wheel.spin.rotation.x = spin;
  }
  rig.sprung.rotation.set(state.pitch, 0, state.roll);
  rig.sprung.position.y = state.bounce;
  rig.riders.rotation.set(state.pitch, 0, state.roll);
  rig.riders.position.y = state.bounce * HERO_CAR.fit;
  if (rig.lamps.head !== null) rig.lamps.head.emissiveIntensity = state.headlamps * 2.2;
  /* Off, the dials are dark glass with their print just readable; on, they glow. */
  for (const { material, glow } of rig.dash) {
    material.emissiveIntensity = glow * state.dash;
    material.color.setScalar(0.22 + 0.78 * Math.min(1, state.dash));
  }
  if (rig.lamps.tail !== null) {
    rig.lamps.tail.emissiveIntensity = (state.braking ? 2.6 : 0) + state.headlamps * 0.8;
  }
}
