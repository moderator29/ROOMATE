/** The kitchen he cooks in: the wall and floor behind, the island in front, the things on it and the pan on the gas. */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type BufferGeometry,
  type InstancedMesh,
} from 'three';
import { gasUp } from '@roomate/sim';
import { createGradientEnvironment } from '../../scene/lighting/gradientEnvironment.ts';
import { kitchenShapes, panShape, plateShape } from './kitchenShapes.ts';
import { eveningTexture, flameTexture, floorTexture, rugTexture } from './kitchenTextures.ts';
import { KITCHEN, LOOK } from './look.ts';
import { Dress, ease } from '../kit/index.ts';
import { panTip, platePlace, type FrameRef } from './frame.ts';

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

/** One ring of tongues, wider at the top than the root, open at both ends. */
const SKIRTS = [
  { repeat: 3, speed: 13, lag: 0 },
  { repeat: 2, speed: 9, lag: 0.37 },
] as const;

/** The gas: a low blue ring under the pan, and a fire up round its sides when somebody helps. */
function Gas({ frame }: { readonly frame: FrameRef }): React.JSX.Element {
  const up = useRef(0);
  const { skirts, group } = useMemo(() => {
    const root = new Group();
    const made = SKIRTS.map(({ repeat }) => {
      const map = flameTexture();
      map.repeat.set(repeat, 1);
      const shape = new CylinderGeometry(1.14, 1, 1, 44, 1, true);
      shape.translate(0, 0.5, 0);
      const mesh = new Mesh(
        shape,
        new MeshBasicMaterial({
          map,
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          side: DoubleSide,
          toneMapped: false,
        }),
      );
      root.add(mesh);
      return { mesh, map };
    });
    return { skirts: made, group: root };
  }, []);
  useEffect(
    () => () => {
      for (const { mesh, map } of skirts) {
        mesh.geometry.dispose();
        mesh.material.dispose();
        map.dispose();
      }
    },
    [skirts],
  );
  useFrame(({ clock }, delta) => {
    const { state, top } = frame.current;
    const lit = state.heated && state.phase === 'cook';
    up.current = ease(up.current, gasUp(state) ? 1 : 0, 7, delta);
    const { pan } = KITCHEN;
    group.visible = lit;
    group.position.set(pan.x, top + 0.02, pan.z);
    skirts.forEach(({ mesh, map }, i) => {
      const { speed, lag } = SKIRTS[i] ?? SKIRTS[0];
      const t = clock.elapsedTime;
      const flick = 1 + Math.sin(t * speed + lag * 9) * 0.14 + Math.sin(t * speed * 2.7) * 0.1;
      const wide = 0.163 + up.current * 0.03 + i * 0.006;
      mesh.scale.set(wide, (0.034 + up.current * 0.077) * flick * (1 - i * 0.2), wide);
      /* The tongues jump, they do not turn round the pan. */
      map.offset.x = Math.floor(t * 11 + lag * 3) * 0.385 + lag;
      mesh.material.color.set(LOOK.flame).lerp(hot, up.current);
    });
  });
  return <primitive object={group} />;
}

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

function Plate({
  frame,
  shape,
}: {
  readonly frame: FrameRef;
  readonly shape: BufferGeometry;
}): React.JSX.Element {
  const mesh = useRef<Mesh>(null);
  useFrame(() => {
    const at = platePlace(frame.current);
    mesh.current?.position.set(at.x, at.y, at.z);
  });
  return (
    <mesh ref={mesh} geometry={shape} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.2} />
    </mesh>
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
  const { wallZ } = KITCHEN;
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
        <meshStandardMaterial vertexColors roughness={0.4} />
      </mesh>
      <mesh geometry={shapes.metal} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.32} metalness={0.8} />
      </mesh>
      <Plate frame={frame} shape={shapes.plate} />
      <Pan frame={frame} />
      <Gas frame={frame} />
      <Dress asset="kit-kitchen-spice-rack" at={[0.3, 1.36, wallZ + 0.13]} tall={0.24} />
      <Dress
        asset="kit-kitchen-oil-bottles"
        at={[0.78, 1.36, wallZ + 0.13]}
        tall={0.27}
        turn={0.3}
      />
      <Dress asset="kit-kitchen-utensil-crock" at={[-0.62, top, 0.7]} tall={0.27} turn={0.5} />
      <Dress asset="kit-kitchen-fruit-bowl-real" at={[-1.7, 1.36, wallZ + 0.13]} tall={0.15} />
      <Dress asset="kit-kitchen-oil-bottles" at={[0.67, top, 0.72]} tall={0.2} turn={-0.4} />
      <Dress asset="rm-fridge-steel" at={[1.35, 0, wallZ + 0.36]} tall={1.35} />
      <Dress asset="rm-kitchen-unit-dark" at={[-1.25, 0, wallZ + 0.3]} tall={0.6} />
      <Dress
        asset="kit-kitchen-kettle-steel"
        at={[-1.1, 0.6, wallZ + 0.3]}
        tall={0.24}
        turn={0.6}
      />
      <Dress asset="kit-kitchen-pendant-dining" at={[0.5, top + 1.35, -0.55]} tall={0.9} />
    </>
  );
}
