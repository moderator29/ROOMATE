/**
 * Every crate in the bay: on the shelves of the van, in the air, on his
 * head, put down by the wall and all over the floor. One draw for the boxes
 * and one for each kind of goods, however many there are.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import {
  Euler,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  SphereGeometry,
  TextureLoader,
  Vector3,
  Color,
  type Group,
  type BufferGeometry,
} from 'three';
import { PORTER, PORTER_LOADS, type PorterLoad } from '@roomate/content';
import { porterFlight, porterPlace, porterTop, type PorterHeld } from '@roomate/sim';
import { useAssetGLTF } from '../../perf/gltfLoaders.ts';
import {
  CRATE,
  CRATE_LOADS,
  SPILL,
  crateGeometry,
  goodsGeometry,
  type CrateLoad,
} from './crateShapes.ts';
import { VAN } from './bayShapes.ts';
import { hazeTexture } from './bayTextures.ts';
import { LOOK } from './look.ts';
import { STOOL } from './carry.ts';
import { carriedY, type PorterFrame } from './frame.ts';

const MOST_CRATES = 64;
const MOST_EACH = 32;
const MOST_CRUMBS = 72;
const DUCKS = 4;
const DUCK_TALL = 0.3;

/** Where each van's load is put down, once it has been carried. */
const PUT_DOWN: readonly (readonly [number, number, number])[] = [
  [-1.62, 0.02, -1.05],
  [1.08, 0.02, -1.5],
  [-1.0, 0.02, -1.55],
];

/** What is still in the van behind him: never runs out, which is the job. */
const SHELVES = [1.2, 1.74, 2.28].flatMap((y, row) =>
  [-1, 1].flatMap((side) =>
    [0, 1, 2].map((back) => ({
      load: CRATE_LOADS[(row * 2 + (side + 1) + back) % CRATE_LOADS.length] ?? 'apples',
      x: side * 0.86,
      y,
      z: VAN.back - 0.42 - back * 0.82,
      turn: side * (Math.PI / 2) + (row - 1) * 0.05,
    })),
  ),
);

/** Stacked at the back of the bed, half in the dark. */
const BACK_ROW: readonly {
  readonly load: CrateLoad;
  readonly x: number;
  readonly up: number;
  readonly turn: number;
}[] = [
  { load: 'bricks', x: -0.32, up: 0, turn: 0.08 },
  { load: 'lemons', x: 0.33, up: 0, turn: -0.1 },
  { load: 'bread', x: -0.3, up: 1, turn: -0.05 },
  { load: 'apples', x: 0.34, up: 1, turn: 0.12 },
  { load: 'eggs', x: 0.3, up: 2, turn: -0.2 },
  { load: 'apples', x: -0.28, up: 2, turn: 0.1 },
  { load: 'lemons', x: 0.32, up: 3, turn: 0.06 },
];

const m = new Matrix4();
const q = new Quaternion();
const e = new Euler();
const at = new Vector3();
const by = new Vector3();

class Stock {
  readonly boxes: InstancedMesh;
  readonly goods: ReadonlyMap<CrateLoad, InstancedMesh>;
  readonly crumbs: InstancedMesh;
  readonly shapes: BufferGeometry[];
  readonly #count = new Map<CrateLoad, number>();
  #total = 0;

  constructor(wood: MeshStandardMaterial, goods: MeshStandardMaterial) {
    const box = crateGeometry();
    this.shapes = [box];
    this.boxes = new InstancedMesh(box, wood, MOST_CRATES);
    this.goods = new Map(
      CRATE_LOADS.map((load) => {
        const shape = goodsGeometry(load);
        this.shapes.push(shape);
        return [load, new InstancedMesh(shape, goods, MOST_EACH)];
      }),
    );
    const bit = new SphereGeometry(1, 10, 8);
    this.shapes.push(bit);
    this.crumbs = new InstancedMesh(
      bit,
      new MeshStandardMaterial({ roughness: 0.45 }),
      MOST_CRUMBS,
    );
    for (const mesh of this.all()) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
    }
  }

  all(): InstancedMesh[] {
    return [this.boxes, ...this.goods.values(), this.crumbs];
  }

  begin(): void {
    this.#total = 0;
    for (const load of CRATE_LOADS) this.#count.set(load, 0);
  }

  put(
    load: CrateLoad,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    sy = 1,
    s = 1,
  ): void {
    const each = this.#count.get(load) ?? 0;
    const mesh = this.goods.get(load);
    if (mesh === undefined || each >= MOST_EACH || this.#total >= MOST_CRATES) return;
    /* Eggs and bricks travel in a shallower box than apples do. */
    const tall = (PORTER_LOADS[load].height / PORTER_LOADS.apples.height) * sy * s;
    m.compose(at.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), by.set(s, tall, s));
    this.boxes.setMatrixAt(this.#total, m);
    mesh.setMatrixAt(each, m);
    this.#total += 1;
    this.#count.set(load, each + 1);
  }

  end(): void {
    this.boxes.count = this.#total;
    this.boxes.instanceMatrix.needsUpdate = true;
    for (const load of CRATE_LOADS) {
      const mesh = this.goods.get(load);
      if (mesh === undefined) continue;
      mesh.count = this.#count.get(load) ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    for (const shape of this.shapes) shape.dispose();
    for (const mesh of this.all()) mesh.dispose();
    (this.crumbs.material as MeshStandardMaterial).dispose();
  }
}

const { topOut, footOut, footDown } = STOOL.leg;
const LEG_LONG = Math.hypot(footOut - topOut, footDown - STOOL.seat.thick);
const SPLAY = Math.atan2(footOut - topOut, footDown - STOOL.seat.thick);

const smooth = (k: number): number => k * k * (3 - 2 * k);
const clamp01 = (k: number): number => Math.min(1, Math.max(0, k));

/** Seconds a dropped thing lies there before it is swept away. */
const LIES_FOR = 5;

export function Loads({
  frame,
}: {
  readonly frame: { readonly current: PorterFrame };
}): React.JSX.Element {
  const wood = useLoader(TextureLoader, '/assets/textures/pbr/oak-light/1k/color.webp');
  const duck = useAssetGLTF('/assets/gallery/ph-rubber-duck-toy/ph-rubber-duck-toy.glb').scene;
  const rings = useRef<Group>(null);
  const edges = useRef<Group>(null);
  const shades = useRef<Group>(null);
  const flock = useRef<Group>(null);
  const stool = useRef<Group>(null);
  /** The tower as it was when he started putting it down, a van at a time. */
  const carried = useRef<(readonly PorterHeld[])[]>([]);

  const materials = useMemo(() => {
    const grain = wood.clone();
    grain.colorSpace = SRGBColorSpace;
    grain.needsUpdate = true;
    return {
      wood: new MeshStandardMaterial({
        map: grain,
        vertexColors: true,
        color: '#efc48d',
        roughness: 0.78,
      }),
      goods: new MeshStandardMaterial({ vertexColors: true, roughness: 0.46 }),
    };
  }, [wood]);
  const stock = useMemo(() => new Stock(materials.wood, materials.goods), [materials]);
  const colours = useMemo(
    () => new Map(CRATE_LOADS.map((load) => [load, new Color(SPILL[load].colour)])),
    [],
  );
  const ducks = useMemo(() => {
    return Array.from({ length: DUCKS }, () => {
      const one = duck.clone(true);
      one.traverse((child) => {
        if (child instanceof Mesh) child.castShadow = true;
      });
      return one;
    });
  }, [duck]);
  const haze = useMemo(() => hazeTexture(), []);
  useEffect(
    () => () => {
      haze.dispose();
    },
    [haze],
  );
  const duckFit = useMemo(() => {
    let low = Infinity;
    let high = -Infinity;
    duck.updateMatrixWorld(true);
    const p = new Vector3();
    duck.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      const position = (child.geometry as BufferGeometry).getAttribute('position');
      for (let i = 0; i < position.count; i += 1) {
        p.fromBufferAttribute(position, i).applyMatrix4(child.matrixWorld);
        low = Math.min(low, p.y);
        high = Math.max(high, p.y);
      }
    });
    const scale = DUCK_TALL / Math.max(high - low, 1e-3);
    return { scale, lift: -low * scale };
  }, [duck]);

  useEffect(
    () => () => {
      stock.dispose();
      materials.wood.map?.dispose();
      materials.wood.dispose();
      materials.goods.dispose();
    },
    [stock, materials],
  );

  useFrame(() => {
    const now = frame.current;
    const { state } = now;
    if (state.tick === 0) carried.current = [];
    stock.begin();
    let duckAt = 0;
    const put = (
      load: PorterLoad,
      x: number,
      y: number,
      z: number,
      rx: number,
      ry: number,
      rz: number,
      squash = 1,
      size = 1,
    ): void => {
      if (load !== 'duck') {
        stock.put(load, x, y, z, rx, ry, rz, squash, size);
        return;
      }
      const one = flock.current?.children[duckAt];
      duckAt += 1;
      if (one === undefined) return;
      one.visible = size > 0.02;
      one.position.set(x, y, z);
      one.rotation.set(rx, ry, rz);
      one.scale.set(size, size * squash, size);
    };

    for (const one of SHELVES) put(one.load, one.x, one.y, one.z, 0, one.turn, 0);

    for (const one of BACK_ROW) {
      put(one.load, one.x, VAN.bed + 0.01 + one.up * 0.25, VAN.back - 2.7, 0, one.turn, 0);
    }

    /* His own tower. Each crate sits a little askew, the same way every frame. */
    const squash = 1 - 0.16 * now.bounce;
    const tower = (held: readonly PorterHeld[], sx: number, lean: number): void => {
      held.forEach((one, i) => {
        const place = porterPlace({ x: sx, held, lean }, i);
        const y = carriedY(now, PORTER.trayHeight + (place.y - PORTER.trayHeight) * squash);
        put(
          one.load,
          place.x,
          y,
          0,
          0,
          one.load === 'duck' ? 0 : ((i * 37) % 7) * 0.016 - 0.05,
          -lean,
          squash,
        );
      });
    };
    if (state.phase === 'van') tower(state.held, state.x, state.lean);

    /* Put down by the wall, one crate after another, bottom first. */
    if (state.phase === 'unload') carried.current[state.van] = state.held;
    carried.current.forEach((held, van) => {
      const pile = PUT_DOWN[van];
      if (pile === undefined) return;
      const live = state.phase === 'unload' && van === state.van;
      let y = pile[1];
      held.forEach((one, i) => {
        const k = live ? smooth(clamp01((state.phaseTick - 16 - i * 9) / 34)) : 1;
        const from = porterPlace({ x: state.x, held, lean: state.lean }, i);
        put(
          one.load,
          from.x + (pile[0] + one.off * 0.25 - from.x) * k,
          carriedY(now, from.y) * (1 - k) + y * k + Math.sin(Math.PI * k) * 0.75,
          pile[2] * k,
          0,
          ((i * 53) % 9) * 0.03 - 0.12 + k * Math.PI * (one.load === 'duck' ? 2 : 0),
          -state.lean * (1 - k),
        );
        y += PORTER_LOADS[one.load].height;
      });
    });

    /* In the air. */
    const landing = rings.current?.children ?? [];
    const rims = edges.current?.children ?? [];
    const darks = shades.current?.children ?? [];
    let ring = 0;
    if (state.phase === 'van') {
      for (let i = state.next; i < state.throws.length; i += 1) {
        const one = state.throws[i];
        if (one === undefined || state.phaseTick < one.tick) break;
        const ticks = state.phaseTick - one.tick;
        const flight = porterFlight(one, ticks);
        /* It comes down on to the tower where it is drawn, or past it to the floor. */
        const above = flight.y - porterTop(state.held);
        const meets =
          flight.share < 0.4
            ? 0
            : Math.min(smooth(clamp01(1 - above / 0.9)), clamp01(flight.y / PORTER.trayHeight));
        const place = { ...flight, y: flight.y + (carriedY(now, flight.y) - flight.y) * meets };
        const cross = clamp01(place.share / PORTER.crossShare);
        const z = (VAN.back - 0.25) * (1 - smooth(cross));
        const tumble = (1 - clamp01(place.share / 0.66)) * (i % 2 === 0 ? 1 : -1);
        /* It leaves his paws, wherever in the van he is standing. */
        const out = place.x - 0.3 * now.throwSide * (1 - smooth(clamp01(place.share / 0.4)));
        put(one.load, out, place.y, z, tumble * -1.6, tumble * 0.8, tumble * 0.5);
        const mark = landing[ring];
        const rim = rims[ring];
        const dark = darks[ring];
        ring += 1;
        if (rim !== undefined) {
          /* Behind it, square to the glass, and gone as it lands. */
          rim.visible = true;
          rim.position.set(out, place.y + CRATE.height / 2, z - CRATE.depth / 2 - 0.06);
          rim.scale.setScalar(one.load === 'duck' ? 0.62 : 1);
          rim.rotation.z = tumble * 0.5;
          if (rim instanceof Mesh && rim.material instanceof MeshBasicMaterial) {
            rim.material.opacity = 0.85 * smooth(clamp01(place.share / 0.15));
          }
        }
        if (dark !== undefined) {
          /* Its shadow gathers on the floor as it comes down. */
          const near = smooth(clamp01(place.share / 0.8));
          dark.visible = true;
          dark.position.set(one.landsAt, 0.01, 0);
          dark.scale.setScalar(0.35 + 0.65 * near);
          if (dark instanceof Mesh && dark.material instanceof MeshBasicMaterial) {
            dark.material.opacity = 0.18 + 0.5 * near;
          }
        }
        if (mark !== undefined) {
          const close = clamp01(place.share / 0.75);
          mark.visible = true;
          mark.position.set(one.landsAt, 0.014, 0);
          mark.scale.setScalar(1.55 - 0.55 * smooth(close));
        }
      }
    }
    for (; ring < landing.length; ring += 1) {
      for (const one of [landing[ring], rims[ring], darks[ring]]) {
        if (one !== undefined) one.visible = false;
      }
    }

    /* On the floor, or getting there. */
    for (const one of now.loose) {
      const size = 1 - smooth(clamp01((one.age - LIES_FOR) / 0.5));
      put(one.load, one.x, one.y, one.z, 0, one.turn * 0.4, one.turn, 1, size);
    }
    stock.end();
    now.crumbs.slice(-MOST_CRUMBS).forEach((one, i) => {
      const { size, rolls } = SPILL[one.load];
      const s = size * (1 - smooth(clamp01((one.age - LIES_FOR) / 0.5)));
      const flat = one.load === 'eggs' && one.y <= size ? 0.2 : 1;
      const wide = flat < 1 ? 1.9 : rolls ? 1 : 1.25;
      m.compose(
        at.set(one.x, one.y * (flat < 1 ? 0.25 : 1), one.z),
        q.setFromEuler(e.set(one.turn, one.turn * 0.6, 0)),
        by.set(s * wide, s * flat * (rolls ? 0.95 : 0.8), s * wide),
      );
      if (flat < 1) m.compose(at, q.identity(), by);
      stock.crumbs.setMatrixAt(i, m);
      stock.crumbs.setColorAt(i, colours.get(one.load) ?? new Color('#ffffff'));
    });
    stock.crumbs.count = Math.min(MOST_CRUMBS, now.crumbs.length);
    stock.crumbs.instanceMatrix.needsUpdate = true;
    if (stock.crumbs.instanceColor !== null) stock.crumbs.instanceColor.needsUpdate = true;

    flock.current?.children.forEach((one, i) => {
      if (i >= duckAt) one.visible = false;
    });
    const under = stool.current;
    if (under !== null) {
      under.position.set(state.x, STOOL.sits + now.crown, 0);
      under.rotation.z = -state.lean;
    }
  });

  return (
    <group>
      {stock.all().map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
      {/* A stool, upside down to him: his crown under the seat, a paw round the end of each leg. */}
      <group ref={stool} name="stool">
        <mesh position-y={-STOOL.seat.thick / 2} castShadow receiveShadow>
          <boxGeometry args={[STOOL.seat.width, STOOL.seat.thick, STOOL.seat.depth]} />
          <meshStandardMaterial map={materials.wood.map} color="#b98a55" roughness={0.7} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[(side * (topOut + footOut)) / 2, -footDown / 2 - STOOL.seat.thick / 2, 0]}
            rotation-z={side * SPLAY}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[STOOL.leg.thick, LEG_LONG, STOOL.leg.depth]} />
            <meshStandardMaterial map={materials.wood.map} color="#c8472f" roughness={0.6} />
          </mesh>
        ))}
      </group>
      <group ref={flock}>
        {ducks.map((one) => (
          <group key={one.uuid} visible={false}>
            <primitive object={one} scale={duckFit.scale} position-y={duckFit.lift} />
          </group>
        ))}
      </group>
      {/* A warm haze behind whatever is in the air, so it stands off the sign and the hall. */}
      <group ref={edges}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} visible={false}>
            <planeGeometry args={[1.5, 0.86]} />
            <meshBasicMaterial
              map={haze}
              color={LOOK.haze}
              transparent
              toneMapped={false}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
      <group ref={shades}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation-x={-Math.PI / 2} visible={false}>
            <circleGeometry args={[0.3, 32]} />
            <meshBasicMaterial color="#0a0c16" transparent opacity={0} depthWrite={false} />
          </mesh>
        ))}
      </group>
      <group ref={rings}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation-x={-Math.PI / 2} visible={false}>
            <ringGeometry args={[0.27, 0.34, 40]} />
            <meshBasicMaterial
              color={LOOK.ring}
              transparent
              opacity={0.92}
              toneMapped={false}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** The top of what he is carrying, for the words that pop up over it. */
export function towerTop(now: PorterFrame): { x: number; y: number } {
  const { state } = now;
  const y = porterTop(state.held);
  return { x: state.x + state.lean * (y - PORTER.trayHeight), y: carriedY(now, y) };
}
