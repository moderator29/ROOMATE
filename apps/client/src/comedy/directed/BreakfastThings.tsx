/**
 * What is left of a breakfast, for the first scene of the game: the box on
 * its side, a bowl with nothing in it but the evidence, and what did not
 * make it to anybody's mouth. The box is the shop's own; the rest is built
 * here, small enough to need no file.
 */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  CanvasTexture,
  Color,
  DoubleSide,
  type InstancedMesh,
  Matrix4,
  Mesh,
  Object3D,
  SRGBColorSpace,
  Vector2,
} from 'three';
import { FOOD_PROPS } from '@roomate/content';
import { foodParts } from '../../scene/props/food/index.ts';
import { paintedMaterialFor } from '../../scene/props/materials.ts';
import { paintParts, placeParts } from '../../scene/props/shapes.tsx';

const HERE = new Matrix4();
const BOX = 'food-breakfast-cereal';
/** Its size, should the shop ever stop selling it. */
const SIZE = { width: 0.243, depth: 0.112, height: 0.304 } as const;

const LABEL = { wide: 0.2, high: 0.05, dots: 1024 } as const;

/** A strip of paper with somebody's name on it, in his own capitals. */
function nameStrip(name: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = LABEL.dots;
  canvas.height = (LABEL.dots * LABEL.high) / LABEL.wide;
  const ink = canvas.getContext('2d');
  if (ink !== null) {
    ink.fillStyle = '#fff6d6';
    ink.fillRect(0, 0, canvas.width, canvas.height);
    ink.fillStyle = '#171d33';
    ink.textAlign = 'center';
    ink.textBaseline = 'middle';
    const words = name.toUpperCase();
    let size = canvas.height * 0.78;
    const set = (): void => {
      ink.font = `850 ${String(Math.round(size))}px 'Mona Sans', system-ui, sans-serif`;
    };
    set();
    size *= Math.min(1, (canvas.width * 0.9) / Math.max(1, ink.measureText(words).width));
    set();
    ink.fillText(words, canvas.width / 2, canvas.height * 0.53);
  }
  const made = new CanvasTexture(canvas);
  made.colorSpace = SRGBColorSpace;
  made.anisotropy = 8;
  return made;
}

/**
 * The shop's cereal box: over on its side with its mouth open, or up on its
 * end and new. The name on it is the right way up either way.
 */
export function CerealBox({
  name,
  standing,
}: {
  readonly name?: string | undefined;
  readonly standing: boolean;
}): React.JSX.Element {
  const { height: tall, depth: deep, width: wide } = FOOD_PROPS[BOX] ?? SIZE;
  const made = useMemo(
    () =>
      paintParts(placeParts(foodParts(BOX, tall), HERE)).map((painted) => {
        const mesh = new Mesh(
          painted.geometry,
          paintedMaterialFor(painted.surface, painted.opacity),
        );
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        return mesh;
      }),
    [tall],
  );
  const strip = useMemo(() => (name === undefined ? null : nameStrip(name)), [name]);
  useEffect(() => () => strip?.dispose(), [strip]);
  return (
    <group>
      <group
        position={standing ? [0, 0, 0] : [tall / 2, wide / 2, 0]}
        rotation={[0, 0, standing ? 0 : Math.PI / 2]}
      >
        {made.map((mesh) => (
          <primitive key={mesh.uuid} object={mesh} />
        ))}
      </group>
      {strip === null ? null : (
        <mesh
          position={[standing ? 0 : 0.02, standing ? tall * 0.5 : wide * 0.56, deep / 2 + 0.004]}
          rotation={[0, 0, 0.05]}
        >
          <planeGeometry args={[LABEL.wide, LABEL.high]} />
          <meshStandardMaterial map={strip} roughness={0.9} />
        </mesh>
      )}
    </group>
  );
}

/** Half a bowl's outline, from the middle of its foot to its rim and back inside. */
const BOWL = [
  [0, 0],
  [0.042, 0],
  [0.046, 0.008],
  [0.074, 0.03],
  [0.088, 0.062],
  [0.092, 0.066],
  [0.086, 0.066],
  [0.07, 0.034],
  [0.04, 0.014],
  [0, 0.012],
].map(([x, y]) => new Vector2(x, y));

/** Blue, chipped nowhere, licked clean. The spoon is still in it. */
export function EmptyBowl(): React.JSX.Element {
  return (
    <group>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[BOWL, 40]} />
        <meshStandardMaterial color="#2f6fd0" roughness={0.28} side={DoubleSide} />
      </mesh>
      {/* What milk there was. */}
      <mesh position={[0.004, 0.0165, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.034, 28]} />
        <meshStandardMaterial color="#f3efe6" roughness={0.2} />
      </mesh>
      <group position={[0.03, 0.03, 0.01]} rotation={[0, -0.5, 0.62]}>
        <mesh position={[0.075, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[0.0045, 0.12, 4, 10]} />
          <meshStandardMaterial color="#c9ced6" roughness={0.25} metalness={0.85} />
        </mesh>
        <mesh scale={[1.5, 0.45, 1]} castShadow>
          <sphereGeometry args={[0.018, 16, 10]} />
          <meshStandardMaterial color="#c9ced6" roughness={0.25} metalness={0.85} />
        </mesh>
      </group>
    </group>
  );
}

const PIECES = 110;

/** Round and golden, thickest by the mouth of the box and thinning to the edge. */
export function CerealCrumbs(): React.JSX.Element {
  const pieces = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = pieces.current;
    if (mesh === null) return;
    const one = new Object3D();
    const toast = new Color();
    for (let i = 0; i < PIECES; i += 1) {
      /* A golden-angle scatter, stretched along the spill: the same breakfast every time. */
      const turn = i * 2.39996;
      const out = Math.sqrt(i / PIECES);
      const flat = Math.sin(i * 12.9898) * 0.5 + 0.5;
      one.position.set(
        0.1 + Math.cos(turn) * out * 0.27 - out * 0.05,
        0.0065 + (i < 26 ? (i % 3) * 0.008 : 0),
        0.05 + Math.sin(turn) * out * 0.17,
      );
      one.rotation.set(flat * 1.1, turn, (1 - flat) * 0.9);
      one.scale.setScalar(i % 9 === 0 ? 0.55 : 0.85 + flat * 0.3);
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
      mesh.setColorAt(i, toast.setHSL(0.085 + flat * 0.02, 0.78, 0.4 + flat * 0.13));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={pieces} args={[undefined, undefined, PIECES]} castShadow receiveShadow>
      <torusGeometry args={[0.0085, 0.0042, 7, 12]} />
      <meshStandardMaterial roughness={0.75} />
    </instancedMesh>
  );
}
