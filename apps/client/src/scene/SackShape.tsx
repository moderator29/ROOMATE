/**
 * A full bin bag, tied at the neck: a gathered throat, folds that open out
 * as they fall, corners pushed out by what is inside, and two ears of
 * plastic over the knot.
 *
 * Its own frame: the knot at the origin, where the paw has it, and the bag
 * hanging down -y. `sackHang` says how it hangs from a paw on the move.
 */

import {
  type BufferAttribute,
  ConeGeometry,
  LatheGeometry,
  MathUtils,
  MeshStandardMaterial,
  Vector2,
} from 'three';
import { TOOL_LOOK } from '@roomate/content';

const S = TOOL_LOOK.sack;

/** Down the bag from the knot: how far, and how wide, as shares of drop and radius. */
const PROFILE = [
  [0, 0.14],
  [0.07, 0.17],
  [0.16, 0.4],
  [0.3, 0.72],
  [0.48, 0.94],
  [0.66, 1],
  [0.82, 0.93],
  [0.94, 0.66],
  [1, 0],
] as const;

function sackGeometry(): LatheGeometry {
  const made = new LatheGeometry(
    PROFILE.map(([down, wide]) => new Vector2(wide * S.radius, -down * S.drop)),
    S.around,
  );
  const position = made.getAttribute('position');
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const down = -y / S.drop;
    const angle = Math.atan2(z, x);
    /* Folds are sharp at the throat and gone by the bottom, where the rubbish pushes out. */
    const fold = S.fold * Math.sin(angle * S.folds) * (1 - down);
    const full = S.lump * Math.sin(angle * 3 + 0.7) * Math.sin(down * Math.PI);
    const k = 1 + fold + full;
    position.setXYZ(i, x * k, y, z * k * S.flat);
  }
  position.needsUpdate = true;
  made.computeVertexNormals();
  /* The lathe's first and last columns are one line of bag: they share a normal, so no seam shows. */
  const normal = made.getAttribute('normal') as BufferAttribute;
  const rows = PROFILE.length;
  for (let r = 0; r < rows; r += 1) {
    const last = S.around * rows + r;
    const n = [0, 1, 2].map((c) => normal.getComponent(r, c) + normal.getComponent(last, c));
    const [nx = 0, ny = 1, nz = 0] = n;
    const long = Math.hypot(nx, ny, nz) || 1;
    normal.setXYZ(r, nx / long, ny / long, nz / long);
    normal.setXYZ(last, nx / long, ny / long, nz / long);
  }
  return made;
}

const bag = sackGeometry();
const ear = new ConeGeometry(0.028, 0.085, 7);
const plastic = new MeshStandardMaterial({
  color: TOOL_LOOK.colours.binBag,
  roughness: 0.36,
  metalness: 0,
});

/** How a sack hangs just now: its lean fore and aft, radians, and how much it has sagged, 0 to 1. */
export interface SackHang {
  lean: number;
  /** Where the bag's weight has got to, metres ahead of the feet. */
  weightAt: number | null;
}

/**
 * The bag's weight comes after the paw, so it swings a beat late.
 * `pawAhead` is the paw's place ahead of his feet, metres.
 */
export function sackHang(hang: SackHang, pawAhead: number, delta: number): SackHang {
  const from = hang.weightAt ?? pawAhead;
  const weightAt = MathUtils.damp(from, pawAhead, S.follow, delta);
  hang.weightAt = weightAt;
  hang.lean = MathUtils.clamp((pawAhead - weightAt) / S.drop, -S.mostLean, S.mostLean);
  return hang;
}

/** How tall the bag stands when the paw is this far above the floor: it sags there, never through it. */
export function sackSag(pawAbove: number): number {
  return MathUtils.clamp((pawAbove - S.clear) / S.drop, S.leastTall, 1);
}

/** The sack in its own frame (see the header). */
export function SackShape(): React.JSX.Element {
  return (
    <group>
      <mesh geometry={bag} material={plastic} castShadow />
      <mesh
        geometry={ear}
        material={plastic}
        position={[0.026, 0.034, 0]}
        rotation={[0, 0, -0.55]}
        scale={[1, 1, 0.45]}
        castShadow
      />
      <mesh
        geometry={ear}
        material={plastic}
        position={[-0.026, 0.034, 0.006]}
        rotation={[0.2, 0, 0.6]}
        scale={[1, 1, 0.45]}
        castShadow
      />
    </group>
  );
}
