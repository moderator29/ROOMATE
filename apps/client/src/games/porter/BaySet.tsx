/**
 * The set the porter works in: the hall, the van, the wet floor, the string
 * of bulbs, the dressing either side and the morning behind it all.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import {
  Box3,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  SphereGeometry,
  TextureLoader,
  TubeGeometry,
  CatmullRomCurve3,
  Vector3,
  type Group,
} from 'three';
import { useAssetGLTF } from '../../perf/gltfLoaders.ts';
import { createGradientEnvironment } from '../../scene/lighting/gradientEnvironment.ts';
import {
  doorTexture,
  floorTexture,
  signTexture,
  skyTexture,
  windowTexture,
} from './bayTextures.ts';
import { VAN, WALL_Z, bayShapes, windowShape } from './bayShapes.ts';
import { LOOK } from './look.ts';

const FLOOR = '/assets/textures/pbr/paving-slabs/1k';

/** What the wet floor, the van's paint and the lenses have to reflect. */
export function BayReflections(): null {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    scene.environment = createGradientEnvironment(gl, {
      key: 'porter-bay',
      width: 64,
      height: 32,
      top: '#31456f',
      horizon: '#c79a94',
      bottom: '#2c2a30',
      lobe: { colour: '#ffd49a', direction: [0.2, 0.35, -1], tightness: 14, gain: 3 },
    });
    scene.environmentIntensity = 0.5;
    return () => {
      scene.environment = null;
    };
  }, [gl, scene]);
  return null;
}

function Floor(): React.JSX.Element {
  const [color, normal, orm] = useLoader(TextureLoader, [
    `${FLOOR}/color.webp`,
    `${FLOOR}/normal.webp`,
    `${FLOOR}/orm.webp`,
  ]);
  const material = useMemo(() => {
    const maps = [color, normal, orm].flatMap((one) => (one === undefined ? [] : [one.clone()]));
    for (const map of maps) {
      map.wrapS = RepeatWrapping;
      map.wrapT = RepeatWrapping;
      map.repeat.set(14.4, 7);
      map.needsUpdate = true;
    }
    const [c, n, o] = maps;
    if (c !== undefined) c.colorSpace = SRGBColorSpace;
    const m = new MeshStandardMaterial({
      map: c ?? null,
      normalMap: n ?? null,
      roughnessMap: o ?? null,
      color: '#9fb2dc',
      /* Hosed down before opening. */
      roughness: 0.55,
      metalness: 0,
      envMapIntensity: 1.5,
    });
    return m;
  }, [color, normal, orm]);
  useEffect(
    () => () => {
      material.map?.dispose();
      material.normalMap?.dispose();
      material.roughnessMap?.dispose();
      material.dispose();
    },
    [material],
  );
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, -0.5]} material={material} receiveShadow>
      <planeGeometry args={[32, 14]} />
    </mesh>
  );
}

function Shell(): React.JSX.Element {
  const shapes = useMemo(() => ({ ...bayShapes(), windows: windowShape() }), []);
  const signs = useMemo(
    () => ({
      sky: skyTexture(),
      hall: signTexture(),
      left: doorTexture('left'),
      right: doorTexture('right'),
      floor: floorTexture(),
      windows: windowTexture(),
    }),
    [],
  );
  useEffect(
    () => () => {
      for (const shape of Object.values(shapes)) shape.dispose();
      for (const sign of Object.values(signs)) sign.dispose();
    },
    [shapes, signs],
  );
  const doorX = VAN.width / 2 + 0.6;
  const doorY = (VAN.bed + VAN.top) / 2;
  const doorTall = VAN.top - VAN.bed - 0.1;
  return (
    <>
      <mesh geometry={shapes.matte} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.86} />
      </mesh>
      <mesh geometry={shapes.gloss} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.32} envMapIntensity={1.2} />
      </mesh>
      <mesh geometry={shapes.metal} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.42} metalness={0.65} />
      </mesh>
      <mesh geometry={shapes.light}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      <mesh geometry={shapes.windows}>
        <meshBasicMaterial map={signs.windows} toneMapped={false} />
      </mesh>
      <mesh position={[0, 3.86, WALL_Z + 0.44]}>
        <planeGeometry args={[4.9, 0.766]} />
        <meshStandardMaterial
          map={signs.hall}
          emissiveMap={signs.hall}
          emissive="#ffffff"
          emissiveIntensity={0.34}
          roughness={0.6}
        />
      </mesh>
      {(['left', 'right'] as const).map((side) => (
        <mesh
          key={side}
          position={[side === 'left' ? -doorX : doorX, doorY, VAN.back + 0.02]}
          receiveShadow
        >
          <planeGeometry args={[1.08, doorTall]} />
          <meshStandardMaterial map={signs[side]} roughness={0.36} envMapIntensity={1.1} />
        </mesh>
      ))}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.006, 1.02]} receiveShadow>
        <planeGeometry args={[2.3, 0.575]} />
        <meshStandardMaterial map={signs.floor} transparent roughness={0.7} depthWrite={false} />
      </mesh>
      <mesh position={[0, 9.6, -16]}>
        <planeGeometry args={[44, 16]} />
        <meshBasicMaterial map={signs.sky} toneMapped={false} fog={false} />
      </mesh>
    </>
  );
}

/** Two strings of bulbs across the bay, moving a little in the morning air. */
function Bulbs(): React.JSX.Element {
  const swing = useRef<Group>(null);
  const { bulbs, wire } = useMemo(() => {
    const at: Vector3[] = [];
    const strings = [-1, 1].map((side) => {
      const points = Array.from({ length: 19 }, (_, i) => {
        const k = i / 18;
        const sag = 0.62 * (1 - (2 * k - 1) * (2 * k - 1));
        return new Vector3(-9 + 18 * k, 5.15 + side * 0.18 * (2 * k - 1) - sag, -1.6 + side * 0.55);
      });
      for (const p of points) at.push(p.clone().setY(p.y - 0.1));
      return new CatmullRomCurve3(points);
    });
    const mesh = new InstancedMesh(
      new SphereGeometry(0.055, 10, 8),
      new MeshBasicMaterial({ color: LOOK.bulb, toneMapped: false }),
      at.length,
    );
    const m = new Matrix4();
    at.forEach((p, i) => {
      mesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z));
    });
    return { bulbs: mesh, wire: strings.map((s) => new TubeGeometry(s, 40, 0.009, 4)) };
  }, []);
  useEffect(
    () => () => {
      bulbs.geometry.dispose();
      (bulbs.material).dispose();
      bulbs.dispose();
      for (const one of wire) one.dispose();
    },
    [bulbs, wire],
  );
  useFrame(({ clock }) => {
    const g = swing.current;
    if (g === null) return;
    g.rotation.x = Math.sin(clock.elapsedTime * 0.9) * 0.012;
    g.position.z = Math.sin(clock.elapsedTime * 0.7) * 0.04;
  });
  return (
    <group ref={swing}>
      <primitive object={bulbs} />
      {wire.map((one, i) => (
        <mesh key={i} geometry={one}>
          <meshStandardMaterial color="#15171c" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

export interface DressProps {
  readonly asset: string;
  readonly at: readonly [number, number, number];
  readonly turn?: number;
  /** Metres tall; the model keeps its proportions. */
  readonly tall: number;
}

/** One piece from the prop library, stood on its foot at the height it should be. */
export function Dress({ asset, at, turn = 0, tall }: DressProps): React.JSX.Element {
  const { scene } = useAssetGLTF(`/assets/gallery/${asset}/${asset}.glb`);
  const { copy, scale, foot, centre } = useMemo(() => {
    const own = scene.clone(true);
    own.traverse((child) => {
      if (child instanceof Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    const box = new Box3().setFromObject(own);
    const size = box.getSize(new Vector3());
    return {
      copy: own,
      scale: tall / Math.max(size.y, 1e-3),
      foot: box.min.y,
      centre: box.getCenter(new Vector3()),
    };
  }, [scene, tall]);
  return (
    <group position={[at[0], at[1], at[2]]} rotation-y={turn} scale={scale}>
      <primitive object={copy} position={[-centre.x, -foot, -centre.z]} />
    </group>
  );
}

/** A thread of steam off the keeper's flask. */
export function Steam({
  at,
}: {
  readonly at: readonly [number, number, number];
}): React.JSX.Element {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    group.current?.children.forEach((child, i) => {
      const k = (clock.elapsedTime * 0.32 + i / 5) % 1;
      child.position.set(Math.sin(k * 5 + i) * 0.035, k * 0.5, 0);
      child.scale.setScalar(0.35 + k * 1.1);
      if (child instanceof Mesh && child.material instanceof MeshBasicMaterial) {
        child.material.opacity = 0.2 * Math.sin(Math.PI * k);
      }
    });
  });
  return (
    <group ref={group} position={[at[0], at[1], at[2]]}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.055, 8, 6]} />
          <meshBasicMaterial color="#fff4e2" transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

export function BaySet(): React.JSX.Element {
  /* The wings are only ever seen on a wide screen, so only a wide screen fetches them. */
  const wide = useThree((s) => s.size.width > s.size.height);
  return (
    <>
      <Floor />
      <Shell />
      <Bulbs />
      <Dress asset="kit-market-pallet-stack" at={[2.75, 0, -1.7]} tall={0.62} turn={0.2} />
      <Dress asset="kit-market-crates-produce" at={[-2.95, 0, -1.2]} tall={0.75} turn={0.5} />
      <Dress asset="kit-market-flower-buckets" at={[-2.35, 0, 0.35]} tall={0.62} turn={0.6} />
      <Dress asset="kit-market-keeper-thermos" at={[1.62, 0, 0.75]} tall={0.5} turn={-0.5} />
      {wide ? (
        <>
          <Dress asset="kit-market-bread-stall" at={[-5.3, 0, -3.1]} tall={2.5} turn={0.35} />
          <Dress asset="kit-square-food-truck" at={[6.3, 0, -3.3]} tall={2.7} turn={-0.5} />
          <Dress asset="kit-market-cheese-wheels" at={[4.2, 0, -0.9]} tall={0.6} turn={-0.4} />
          <Dress asset="kit-market-bin-overflow" at={[-4.3, 0, -0.4]} tall={1.0} turn={0.3} />
        </>
      ) : null}
      <Steam at={[1.62, 0.52, 0.75]} />
    </>
  );
}
