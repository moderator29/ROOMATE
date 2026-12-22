/**
 * The food, from the board to the plate: the load coming to the knife, what
 * has been cut off it, the same pieces in the pan as they brown, what went
 * over the side, and the smoke off anything left too long.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Color,
  CylinderGeometry,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COOKING, type FoodTag } from '@roomate/content';
import { fedPast, type BoardLoad, type CookPiece } from '@roomate/sim';
import { painted } from './kitchenShapes.ts';
import { smokeTexture } from './kitchenTextures.ts';
import { KITCHEN, panPlace } from './look.ts';
import { panTip, type CookFrame, type FrameRef } from './frame.ts';

const MOST = 40;
const PUFFS = 24;

interface FoodLook {
  /** What is seen before a cut, and after. */
  readonly skin: string;
  readonly flesh: string;
  readonly core: string;
  readonly square?: true;
}

/** Each kind of food, and what a second load of the same kind is instead. */
const FOOD: Readonly<Partial<Record<FoodTag, readonly FoodLook[]>>> = {
  veg: [
    { skin: '#f59a4c', flesh: '#ffc58c', core: '#f7a65a' },
    { skin: '#5f9c4a', flesh: '#eef2c4', core: '#dfe8a0' },
  ],
  protein: [{ skin: '#eab4a0', flesh: '#f7d3c2', core: '#f7d3c2', square: true }],
  flavour: [{ skin: '#a86a9e', flesh: '#f6ecf4', core: '#d9b4d2' }],
  sweet: [{ skin: '#f2cf4a', flesh: '#fdf3cf', core: '#e9d7a0' }],
};
const PLAIN: FoodLook = { skin: '#e8c88a', flesh: '#f6e4ba', core: '#e8c88a' };

/** What the nth load on the board looks like. */
function lookOf(board: readonly BoardLoad[], load: number): FoodLook {
  const tag = board[load]?.tag;
  if (tag === undefined) return PLAIN;
  const before = board.slice(0, load).filter((one) => one.tag === tag).length;
  const looks = FOOD[tag] ?? [PLAIN];
  return looks[before % looks.length] ?? PLAIN;
}

/** One metre of it lying along x, one metre through: scaled to each piece. */
function foodShape(look: FoodLook): BufferGeometry {
  if (look.square === true) {
    const block = new RoundedBoxGeometry(1, 1.7, 1.7, 2, 0.16);
    return painted(block, look.skin);
  }
  const skin = new CylinderGeometry(1, 1, 1, 18, 1, true);
  skin.rotateZ(Math.PI / 2);
  const ends = [-0.5, 0.5].map((x) => {
    const cap = new CylinderGeometry(0.93, 0.93, 0.02, 18);
    cap.rotateZ(Math.PI / 2);
    cap.translate(x, 0, 0);
    return painted(cap, look.flesh);
  });
  const core = [-0.505, 0.505].map((x) => {
    const cap = new CylinderGeometry(0.4, 0.4, 0.02, 12);
    cap.rotateZ(Math.PI / 2);
    cap.translate(x, 0, 0);
    return painted(cap, look.core);
  });
  return mergeGeometries([painted(skin, look.skin), ...ends, ...core]);
}

const RAW = new Color('#ffffff');
const GOLD = new Color('#c9742a');
const DARK = new Color('#3a1d10');
const COAL = new Color('#15110f');

/** The colour laid over a piece by how brown it is. */
function brownInto(out: Color, done: number): Color {
  const { golden, burnt, smoke } = COOKING.done;
  if (done < golden) return out.copy(RAW).lerp(GOLD, (done / golden) * 0.75);
  if (done < burnt)
    return out
      .copy(RAW)
      .lerp(GOLD, 0.75)
      .lerp(DARK, ((done - golden) / (burnt - golden)) * 0.55);
  return out.copy(DARK).lerp(COAL, Math.min(1, (done - burnt) / (smoke - burnt) + 0.35));
}

const at = new Vector3();
const from = new Vector3();
const size = new Vector3();
const turn = new Quaternion();
const lie = new Euler();
const matrix = new Matrix4();
const tint = new Color();

/** Where on the board a stretch of the load is, by how much of it has been fed. */
function onBoard(out: Vector3, top: number, past: number, middle: number, gap: number): Vector3 {
  const { knife, board, slice, food } = KITCHEN;
  return out.set(
    knife.x + (past - middle) * slice + gap,
    top + board.thick + 0.006 + food,
    knife.z,
  );
}

/** A place on the plate for the nth piece: round and round from the middle, a second layer on the first. */
function onPlate(out: Vector3, top: number, index: number, count: number): Vector3 {
  const { plate } = KITCHEN;
  const lower = Math.ceil(count * 0.68);
  const up = index >= lower;
  const n = up ? index - lower : index;
  const far =
    plate.radius *
    (up ? 0.3 : 0.62) *
    Math.sqrt((n + 0.4) / Math.max(1, up ? count - lower : lower));
  const round = n * 2.39996;
  return out.set(
    plate.x + Math.cos(round) * far,
    top + 0.034 + (up ? 0.036 : 0),
    plate.z + Math.sin(round) * far * 0.94,
  );
}

function soft(k: number): number {
  const t = Math.max(0, Math.min(1, k));
  return t * t * (3 - 2 * t);
}

/** Puts one piece where it is this frame. */
function placePiece(now: CookFrame, piece: CookPiece, index: number, wasAt: number): void {
  const { pan, food, slice } = KITCHEN;
  const { state, top } = now;
  const lump = piece.size > 1.5;
  const spin = index * 2.1 + piece.x * 0.02;
  size.set(piece.size * slice, food, food);
  const lies = lump ? food : (piece.size * slice) / 2;
  const floor = top + pan.sits + 0.008 + lies;
  const there = panPlace(piece.x, piece.y);
  const load = state.board[piece.load];
  onBoard(from, top, load?.length ?? 6, wasAt, 0.012);
  const tip = soft(piece.age / COOKING.pan.tipInTicks);
  /* A little hop while the spoon has it. */
  const speed = Math.hypot(piece.vx, piece.vy);
  at.set(there.x, floor + Math.min(0.018, speed * 0.004), there.z);
  if (!state.heated) at.copy(from);
  else if (tip < 1) {
    at.lerpVectors(from, at, tip);
    at.y += Math.sin(Math.PI * tip) * (0.1 + (index % 3) * 0.025);
  }
  lie.set(0, spin, lump ? 0 : Math.PI / 2, 'YXZ');
  if (tip < 1) lie.set(tip * 7, spin * tip, lump ? 0 : (tip * Math.PI) / 2, 'YXZ');

  if (piece.over) {
    /* Over the lip, a bounce on the worktop, and there it stays as evidence. */
    const t = now.over.get(index) ?? 9;
    const out = Math.hypot(piece.x, piece.y) || 1;
    const far = pan.radius * (1.02 + 0.32 * soft(t / 0.5) + 0.12 * soft((t - 0.5) / 0.4));
    const lift =
      t < 0.5
        ? Math.sin((Math.PI * (t + 0.18)) / 0.68) * 0.16
        : Math.abs(Math.sin(((t - 0.5) / 0.4) * Math.PI)) * 0.04 * (t < 0.9 ? 1 : 0);
    at.set(pan.x + (piece.x / out) * far, top + 0.018 + lies + lift, pan.z + (piece.y / out) * far);
    lie.x += Math.min(t, 0.9) * 9;
  } else if (state.phase === 'plate') {
    const go = soft((now.sincePlated - 0.35 - index * 0.025) / 0.5);
    /* Up with the pan first, then out of it. */
    const tip = panTip(now);
    from.copy(at);
    from.x += tip.x;
    from.y += tip.y + (there.x - pan.x) * Math.sin(tip.turn);
    from.z += tip.z;
    if (!state.heated) from.copy(at);
    onPlate(at, top, index, state.pieces.length);
    at.y += lies - 0.012;
    at.lerpVectors(from, at, go);
    at.y += Math.sin(Math.PI * go) * 0.16;
  }
  turn.setFromEuler(lie);
}

export function Food({ frame }: { readonly frame: FrameRef }): React.JSX.Element {
  const shapes = useMemo(() => {
    const { board } = frame.current.state;
    return board.map((_, load) => {
      const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });
      const mesh = new InstancedMesh(foodShape(lookOf(board, load)), material, MOST);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.count = 0;
      return { load, mesh };
    });
  }, [frame]);
  const puffs = useMemo(() => {
    const material = new MeshBasicMaterial({
      map: smokeTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
      color: '#77737a',
    });
    const mesh = new InstancedMesh(new PlaneGeometry(1, 1), material, PUFFS);
    mesh.frustumCulled = false;
    mesh.count = 0;
    return mesh;
  }, []);
  useEffect(
    () => () => {
      for (const { mesh } of shapes) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      puffs.geometry.dispose();
      puffs.dispose();
    },
    [shapes, puffs],
  );
  const smoking = useRef<number[]>([]);

  useFrame(({ camera, clock }) => {
    const now = frame.current;
    const { state } = now;
    const { slice, food } = KITCHEN;
    for (const { mesh } of shapes) mesh.count = 0;
    const put = (of: number, done: number): void => {
      const mesh = shapes[of]?.mesh;
      if (mesh === undefined || mesh.count >= MOST) return;
      mesh.setMatrixAt(mesh.count, matrix.compose(at, turn, size));
      mesh.setColorAt(mesh.count, brownInto(tint, done));
      mesh.count += 1;
    };

    const load = state.board[state.load];
    if (load !== undefined) {
      const past = Math.min(load.length, fedPast(state));
      turn.identity();
      const left = load.length - state.lastCut;
      size.set(left * slice, food, food);
      onBoard(at, now.top, past, state.lastCut + left / 2, 0);
      put(state.load, 0);
      let front = 0;
      state.cut.forEach((one, i) => {
        size.set(one * slice, food, food);
        /* Each slice falls over a little once it is free. */
        const fresh = i === state.cut.length - 1 ? soft(now.sinceCut / 0.16) : 1;
        onBoard(at, now.top, past, front + one / 2, 0.012 * fresh);
        turn.setFromEuler(lie.set(0, 0, -0.18 * fresh));
        put(state.load, 0);
        front += one;
      });
    }

    smoking.current.length = 0;
    let within = 0;
    let loadOf = -1;
    state.pieces.forEach((piece, i) => {
      if (piece.load !== loadOf) {
        loadOf = piece.load;
        within = 0;
      }
      placePiece(now, piece, i, within + piece.size / 2);
      within += piece.size;
      put(piece.load, piece.done);
      if (!piece.over && piece.done > 1.12 && (piece.sat > 40 || piece.done > COOKING.done.burnt)) {
        smoking.current.push(at.x, at.y, at.z);
      }
    });
    for (const { mesh } of shapes) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    }

    /* The smoke is off the very pieces that are catching: it is the warning. */
    const sources = smoking.current.length / 3;
    puffs.count = sources === 0 ? 0 : Math.min(PUFFS, 4 + sources * 3);
    for (let i = 0; i < puffs.count; i += 1) {
      const s = (i % sources) * 3;
      const k = (clock.elapsedTime * 0.55 + i * 0.37) % 1;
      const wide = (0.07 + k * 0.26) * (k > 0.7 ? (1 - k) / 0.3 : 1);
      at.set(
        (smoking.current[s] ?? 0) + Math.sin(k * 6 + i) * 0.02,
        (smoking.current[s + 1] ?? 0) + 0.02 + k * 0.62,
        smoking.current[s + 2] ?? 0,
      );
      puffs.setMatrixAt(i, matrix.compose(at, camera.quaternion, size.setScalar(wide)));
    }
    puffs.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      {shapes.map(({ load, mesh }) => (
        <primitive key={load} object={mesh} />
      ))}
      <primitive object={puffs} />
    </>
  );
}
