/**
 * The laundry basket in a raccoon's paws: a woven tub, not a box.
 *
 * An oval tub that flares to its rim, its sides a basket weave painted once
 * on a small canvas (strands over and under, each with its own shade), a
 * rolled rim, a hand-hole at each end and the washing heaped over the top.
 * Its own frame: the rim's middle at the origin, the tub hanging down -y,
 * held between the two paws (`HeldTool`).
 */

import {
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  MeshStandardMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
} from 'three';
import { TOOL_LOOK } from '@roomate/content';

const C = TOOL_LOOK.colours;
const K = TOOL_LOOK.basket;
/** The foot is this share of the rim: the flare. */
const FOOT = 0.84;

/** Strands over and under, drawn once: light where a strand rides over, dark where it dips. */
function weave(): CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const g = canvas.getContext('2d');
  if (g === null) return null;
  g.fillStyle = C.basketWeave;
  g.fillRect(0, 0, 64, 64);
  const cell = 8;
  for (let y = 0; y < 64; y += cell) {
    for (let x = 0; x < 64; x += cell) {
      const over = (x / cell + y / cell) % 2 === 0;
      const shade = g.createLinearGradient(x, y, over ? x + cell : x, over ? y : y + cell);
      shade.addColorStop(0, C.basketWeave);
      shade.addColorStop(0.5, C.basket);
      shade.addColorStop(1, C.basketWeave);
      g.fillStyle = shade;
      if (over) g.fillRect(x + 0.5, y + 1.5, cell - 1, cell - 3);
      else g.fillRect(x + 1.5, y + 0.5, cell - 3, cell - 1);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(6, 2);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const tub = new CylinderGeometry(1, FOOT, 1, 24, 1, true);
const foot = new CylinderGeometry(FOOT, FOOT, 1, 24, 1);
const rim = new TorusGeometry(1, 0.045, 6, 28);
const lump = new SphereGeometry(1, 12, 8);
let woven: MeshStandardMaterial | null = null;
function wovenMaterial(): MeshStandardMaterial {
  woven ??= new MeshStandardMaterial({
    color: '#ffffff',
    map: weave(),
    roughness: 0.85,
    side: DoubleSide,
  });
  return woven;
}
const solid = new Map<string, MeshStandardMaterial>();
function matte(colour: string): MeshStandardMaterial {
  const known = solid.get(colour);
  if (known !== undefined) return known;
  const made = new MeshStandardMaterial({ color: colour, roughness: 0.8 });
  solid.set(colour, made);
  return made;
}

export function BasketShape(): React.JSX.Element {
  const rx = K.width / 2;
  const rz = K.depth / 2;
  const h = K.height;
  return (
    <group>
      <mesh
        geometry={tub}
        material={wovenMaterial()}
        position={[0, -h / 2, 0]}
        scale={[rx, h, rz]}
        castShadow
      />
      <mesh
        geometry={foot}
        material={matte(C.basketWeave)}
        position={[0, -h + 0.006, 0]}
        scale={[rx, 0.012, rz]}
      />
      <mesh
        geometry={rim}
        material={matte(C.basket)}
        position={[0, 0, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[rx, rz, 0.5]}
        castShadow
      />
      {[1, -1].map((side) => (
        <mesh
          key={side}
          geometry={lump}
          material={matte(C.basketHandle)}
          position={[side * rx * 0.99, -0.045, 0]}
          scale={[0.008, 0.022, 0.06]}
        />
      ))}
      <mesh
        geometry={lump}
        material={matte(C.cloth)}
        position={[0.05, 0.01, 0]}
        scale={[0.14, 0.06, 0.1]}
      />
      <mesh
        geometry={lump}
        material={matte(C.sock)}
        position={[-0.08, 0.02, 0.03]}
        scale={[0.12, 0.05, 0.09]}
      />
      <mesh
        geometry={lump}
        material={matte(C.rug)}
        position={[-0.02, 0.035, -0.05]}
        scale={[0.1, 0.045, 0.07]}
      />
    </group>
  );
}
