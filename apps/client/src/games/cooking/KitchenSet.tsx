/** The kitchen he cooks in: the wall and floor behind, the island in front, the things on it and the pan on the gas. */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending,
  Box3,
  Color,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Vector3,
  type Group,
} from 'three';
import { gasUp } from '@roomate/sim';
import { useAssetGLTF } from '../../perf/gltfLoaders.ts';
import { createGradientEnvironment } from '../../scene/lighting/gradientEnvironment.ts';
import { kitchenShapes, panShape, plateShape } from './kitchenShapes.ts';
import { eveningTexture, flameTexture, floorTexture, rugTexture } from './kitchenTextures.ts';
import { KITCHEN, LOOK } from './look.ts';
import { ease, panTip, type FrameRef } from './frame.ts';

/** What the pan, the stone and the brass have to reflect. */
export function KitchenReflections(): null {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    scene.environment = createGradientEnvironment(gl, {
      key: 'cooking-kitchen',
      width: 64,
      height: 32,
      top: '#8b8078',
      horizon: '#b9a48c',
      bottom: '#4a4038',
      lobe: { colour: '#ffdca8', direction: [-0.5, 0.8, 0.3], tightness: 10, gain: 3 },
    });
    scene.environmentIntensity = 0.42;
    return () => {
      scene.environment = null;
    };
  }, [gl, scene]);
  return null;
}

const TILE = { wide: 0.2, tall: 0.1, across: 34, up: 12 } as const;

/** Glazed tiles, no two quite the same green. */
function Tiles(): React.JSX.Element {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    const m = new Matrix4();
    const tint = new Color();
    const light = new Color(LOOK.tileLight);
    for (let i = 0; i < TILE.across * TILE.up; i += 1) {
      const row = Math.floor(i / TILE.across);
      const x = ((i % TILE.across) - TILE.across / 2 + (row % 2) / 2) * TILE.wide;
      mesh.setMatrixAt(i, m.makeTranslation(x, 0.2 + row * TILE.tall, KITCHEN.wallZ));
      mesh.setColorAt(i, tint.set(LOOK.tile).lerp(light, ((i * 37) % 11) / 10));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, TILE.across * TILE.up]} receiveShadow>
      <boxGeometry args={[TILE.wide - 0.008, TILE.tall - 0.008, 0.02]} />
      <meshStandardMaterial roughness={0.24} />
    </instancedMesh>
  );
}

interface StoodProps {
  readonly asset: string;
  readonly at: readonly [number, number, number];
  readonly turn?: number;
  /** Metres tall; the model keeps its proportions. */
  readonly tall: number;
}

/** One of the gallery's kitchen things, stood on its foot. */
function Stood({ asset, at, turn = 0, tall }: StoodProps): React.JSX.Element {
  const { scene } = useAssetGLTF(`/assets/gallery/${asset}/${asset}.glb`);
  const { copy, scale, foot, middle } = useMemo(() => {
    const own = scene.clone(true);
    own.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      child.castShadow = true;
      child.receiveShadow = true;
    });
    const box = new Box3().setFromObject(own);
    return {
      copy: own,
      scale: tall / Math.max(box.getSize(new Vector3()).y, 1e-3),
      foot: box.min.y,
      middle: box.getCenter(new Vector3()),
    };
  }, [scene, tall]);
  return (
    <group position={[at[0], at[1], at[2]]} rotation-y={turn} scale={scale}>
      <primitive object={copy} position={[-middle.x, -foot, -middle.z]} />
    </group>
  );
}

const FLAMES = 22;

/** The gas: a ring of small blue tongues, tall and orange round the pan when somebody helps. */
function Gas({ frame }: { readonly frame: FrameRef }): React.JSX.Element {
  const up = useRef(0);
  const { flames, map } = useMemo(() => {
    const tongue = new PlaneGeometry(0.036, 0.06);
    tongue.translate(0, 0.03, 0);
    const texture = flameTexture();
    const mesh = new InstancedMesh(
      tongue,
      new MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
      }),
      FLAMES,
    );
    mesh.frustumCulled = false;
    return { flames: mesh, map: texture };
  }, []);
  useEffect(
    () => () => {
      flames.geometry.dispose();
      flames.dispose();
      map.dispose();
    },
    [flames, map],
  );
  useFrame(({ camera, clock }, delta) => {
    const { state, top } = frame.current;
    const lit = state.heated && state.phase === 'cook';
    up.current = ease(up.current, gasUp(state) ? 1 : 0, 7, delta);
    const { pan } = KITCHEN;
    /* Turned to the camera, but always standing up. */
    const facing = Math.atan2(camera.position.x - pan.x, camera.position.z - pan.z);
    for (let i = 0; i < FLAMES; i += 1) {
      const round = (i / FLAMES) * Math.PI * 2;
      const far = 0.12 + up.current * 0.075;
      const flick = 1 + Math.sin(clock.elapsedTime * (17 + (i % 5) * 3) + i * 2.3) * 0.25;
      const tall = lit ? (0.6 + up.current * 1.5) * flick : 0;
      place.makeRotationY(facing);
      place.scale(reach.set(0.9 + up.current * 0.8, tall, 1));
      place.setPosition(pan.x + Math.cos(round) * far, top + 0.02, pan.z + Math.sin(round) * far);
      flames.setMatrixAt(i, place);
      flames.setColorAt(i, tint.set(LOOK.flame).lerp(hot, up.current));
    }
    flames.instanceMatrix.needsUpdate = true;
    if (flames.instanceColor !== null) flames.instanceColor.needsUpdate = true;
  });
  return <primitive object={flames} />;
}

const place = new Matrix4();
const reach = new Vector3();
const tint = new Color();
const hot = new Color(LOOK.flameUp);

function Pan({ frame }: { readonly frame: FrameRef }): React.JSX.Element {
  const group = useRef<Group>(null);
  const shape = useMemo(() => panShape(), []);
  useEffect(
    () => () => {
      shape.dispose();
    },
    [shape],
  );
  useFrame(() => {
    const g = group.current;
    if (g === null) return;
    const now = frame.current;
    const { pan } = KITCHEN;
    const tip = panTip(now);
    g.position.set(pan.x + tip.x, now.top + pan.sits + tip.y, pan.z + tip.z);
    g.rotation.z = tip.turn;
  });
  return (
    <group ref={group}>
      <mesh geometry={shape} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.36} metalness={0.35} />
      </mesh>
    </group>
  );
}

export function KitchenSet({ frame }: { readonly frame: FrameRef }): React.JSX.Element {
  const { top } = frame.current;
  const shapes = useMemo(() => ({ ...kitchenShapes(top), plate: plateShape() }), [top]);
  const painted = useMemo(
    () => ({ evening: eveningTexture(), floor: floorTexture(), rug: rugTexture() }),
    [],
  );
  useEffect(
    () => () => {
      for (const shape of Object.values(shapes)) shape.dispose();
      for (const one of Object.values(painted)) one.dispose();
    },
    [shapes, painted],
  );
  const { wallZ, plate } = KITCHEN;
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[9, 9]} />
        <meshStandardMaterial map={painted.floor} roughness={0.42} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.006, 1.42]} receiveShadow>
        <planeGeometry args={[1.5, 0.86]} />
        <meshStandardMaterial map={painted.rug} roughness={0.95} transparent />
      </mesh>
      <mesh position={[0, 0.8, wallZ - 0.012]} receiveShadow>
        <planeGeometry args={[9, 1.6]} />
        <meshStandardMaterial color={LOOK.grout} roughness={0.9} />
      </mesh>
      <Tiles />
      <mesh position={[-0.52, 1.72, wallZ + 0.005]}>
        <planeGeometry args={[0.9, 0.75]} />
        <meshBasicMaterial map={painted.evening} toneMapped={false} />
      </mesh>
      <mesh geometry={shapes.matte} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.68} />
      </mesh>
      <mesh geometry={shapes.gloss} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.24} />
      </mesh>
      <mesh geometry={shapes.metal} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.32} metalness={0.8} />
      </mesh>
      <mesh geometry={shapes.plate} position={[plate.x, top, plate.z]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.2} />
      </mesh>
      <Pan frame={frame} />
      <Gas frame={frame} />
      <Stood asset="kit-kitchen-spice-rack" at={[0.3, 1.36, wallZ + 0.13]} tall={0.24} />
      <Stood
        asset="kit-kitchen-oil-bottles"
        at={[0.78, 1.36, wallZ + 0.13]}
        tall={0.27}
        turn={0.3}
      />
      <Stood asset="kit-kitchen-utensil-crock" at={[-0.62, top, 0.7]} tall={0.27} turn={0.5} />
      <Stood asset="kit-kitchen-fruit-bowl-real" at={[-1.7, 1.36, wallZ + 0.13]} tall={0.15} />
      <Stood asset="kit-kitchen-oil-bottles" at={[0.67, top, 0.72]} tall={0.2} turn={-0.4} />
      <Stood asset="rm-fridge-steel" at={[1.35, 0, wallZ + 0.36]} tall={1.35} />
      <Stood asset="rm-kitchen-unit-dark" at={[-1.25, 0, wallZ + 0.3]} tall={0.6} />
      <Stood
        asset="kit-kitchen-kettle-steel"
        at={[-1.1, 0.6, wallZ + 0.3]}
        tall={0.24}
        turn={0.6}
      />
      <Stood asset="kit-kitchen-pendant-dining" at={[0.5, top + 1.35, -0.55]} tall={0.9} />
    </>
  );
}
