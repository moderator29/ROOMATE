/**
 * Dev only: one raccoon really walking across a tiled floor, seen side on,
 * with a mark left wherever a foot is on the ground.
 *
 * `?walkstrip=<character>&speed=<m/s>[&start=<s>][&view=side|behind]
 * [&held=<HandTool>][&meet=<character>]&step`.
 * He is moved by the sim's own mover, as the player is. A planted foot that
 * stays put leaves one dot; a foot that slides leaves a smear, so the picture
 * cannot flatter the walk. With `&step` the clock is the page's
 * (`window.roomateStep`), so frame n is the same frame every time; the body
 * carries `data-walk-ready` once he is loaded and the clock has started.
 * `held` puts something in his arms; `meet` sends somebody past him the other
 * way, close enough to brush shoulders.
 */

import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  CanvasTexture,
  NearestFilter,
  Object3D,
  RepeatWrapping,
  Vector3,
  type DirectionalLight,
  type InstancedMesh,
} from 'three';
import { FACE_RIGS, HAND_TOOLS, MOVEMENT, type CharacterId, type HandTool } from '@roomate/content';
import { stepMovement, type MoverState } from '@roomate/sim';
import { Stepper } from './Stepper.tsx';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { CHARACTER_HEIGHT_M } from '../scene/normaliseCharacter.ts';
import { StudioLights } from '../scene/studio/StudioLights.tsx';

const OPEN = { boxes: [], arena: { minX: -500, maxX: 500, minZ: -500, maxZ: 500 } };
const TILE_M = 0.25;
const MARKS = 900;
/** Who comes the other way: as near as two bodies get, on the far side from the lens, and how far down the floor he starts. */
const MEET = { asideM: -2 * MOVEMENT.radius, fromM: 5.4 };
/** A ball of a foot this close to where it rests when he stands is on the ground, metres. */
const CONTACT_M = 0.012;
/** A lamp overhead, a little behind the camera's side, so his shadow says whether he is on the floor. */
const LAMP = { x: -0.8, y: 5, z: -0.4, reachM: 1.6 };
const FEET = ['mixamorigLeftToeBase', 'mixamorigRightToeBase'] as const;
const MARK_COLOURS = ['#c2410c', '#1d4ed8'] as const;

function tiles(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2;
  const pen = canvas.getContext('2d');
  if (pen !== null) {
    pen.fillStyle = '#e9dcc9';
    pen.fillRect(0, 0, 2, 2);
    pen.fillStyle = '#d6c5ad';
    pen.fillRect(0, 0, 1, 1);
    pen.fillRect(1, 1, 1, 1);
  }
  const texture = new CanvasTexture(canvas);
  texture.magFilter = NearestFilter;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(200 / (TILE_M * 2), 200 / (TILE_M * 2));
  return texture;
}

function Walk({
  characterId,
  speed,
  start,
  view,
  held,
  meet,
}: {
  readonly characterId: CharacterId;
  readonly speed: number;
  readonly start: number;
  readonly view: string;
  readonly held: HandTool | null;
  readonly meet: CharacterId | null;
}): React.JSX.Element {
  const motion = useRef<Motion>({ x: 0, z: 0, facing: 0, speed: 0, action: null, inHand: held });
  const other = useRef<Motion>({
    x: MEET.asideM,
    z: MEET.fromM,
    facing: Math.PI,
    speed: 0,
    action: null,
  });
  const mover = useRef<MoverState>({ x: 0, z: 0, facing: 0, speed: 0 });
  const clock = useRef(0);
  const rest = useRef(FEET.map(() => Number.POSITIVE_INFINITY));
  const lamp = useRef<DirectionalLight>(null);
  const marks = useRef<(InstancedMesh | null)[]>([null, null]);
  const count = useRef(FEET.map(() => 0));
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const floor = useMemo(tiles, []);
  const at = useMemo(() => new Vector3(), []);
  const dot = useMemo(() => new Object3D(), []);

  useFrame((_, delta) => {
    /* The clock starts when he is there to walk, so frame n is the same frame on any machine. */
    if (scene.getObjectByName(FEET[0]) === undefined) return;
    document.body.dataset['walkReady'] = '1';
    clock.current += delta;
    const go = clock.current >= start;
    const share = Math.min(1, speed / MOVEMENT.walkSpeed);
    mover.current = stepMovement(
      mover.current,
      { x: 0, z: go ? share : 0, run: go && speed > MOVEMENT.walkSpeed },
      delta,
      OPEN,
    );
    motion.current.x = mover.current.x;
    motion.current.z = mover.current.z;
    motion.current.facing = mover.current.facing;
    motion.current.speed = mover.current.speed;
    other.current.z = MEET.fromM - mover.current.z;
    other.current.speed = mover.current.speed;

    FEET.forEach((name, foot) => {
      const ball = scene.getObjectByName(name);
      const mesh = marks.current[foot];
      if (ball === undefined || mesh === null || mesh === undefined) return;
      ball.getWorldPosition(at);
      /* Where it rests while he stands, before he sets off, is the ground for this foot. */
      if (!go) {
        rest.current[foot] = at.y;
        return;
      }
      if (at.y > (rest.current[foot] ?? 0) + CONTACT_M) return;
      const made = count.current[foot] ?? 0;
      const n = made % MARKS;
      dot.position.set(at.x, 0.004, at.z);
      dot.rotation.x = -Math.PI / 2;
      dot.updateMatrix();
      mesh.setMatrixAt(n, dot.matrix);
      mesh.count = Math.min(MARKS, made + 1);
      mesh.instanceMatrix.needsUpdate = true;
      count.current[foot] = made + 1;
    });

    if (lamp.current !== null) {
      lamp.current.position.set(LAMP.x, LAMP.y, mover.current.z + LAMP.z);
      lamp.current.target.position.set(0, 0, mover.current.z);
      lamp.current.target.updateMatrixWorld();
    }
    const mid = CHARACTER_HEIGHT_M * 0.5;
    if (view === 'behind') {
      camera.position.set(mover.current.x + 1.6, 2.6, mover.current.z - 3.4);
    } else {
      camera.position.set(-5.2, mid + 0.35, mover.current.z);
    }
    camera.lookAt(mover.current.x, mid, mover.current.z);
  }, -1);

  return (
    <>
      <directionalLight
        ref={lamp}
        castShadow
        intensity={1.4}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-LAMP.reachM}
        shadow-camera-right={LAMP.reachM}
        shadow-camera-top={LAMP.reachM}
        shadow-camera-bottom={-LAMP.reachM}
        shadow-bias={-0.0005}
      />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial map={floor} roughness={0.9} />
      </mesh>
      {/* The studio's fill washes a cast shadow out: the same shadow again, in ink. */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.002} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <shadowMaterial transparent opacity={0.45} />
      </mesh>
      {MARK_COLOURS.map((colour, foot) => (
        <instancedMesh
          key={colour}
          ref={(mesh) => {
            marks.current[foot] = mesh;
            if (mesh !== null) mesh.count = 0;
          }}
          args={[undefined, undefined, MARKS]}
          frustumCulled={false}
        >
          <circleGeometry args={[0.022, 12]} />
          <meshBasicMaterial color={colour} />
        </instancedMesh>
      ))}
      <CharacterRig characterId={characterId} motion={motion} />
      {meet === null ? null : <CharacterRig characterId={meet} motion={other} />}
    </>
  );
}

export function WalkStrip({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const ids = Object.keys(FACE_RIGS) as CharacterId[];
  const characterId = ids.find((id) => id === query.get('walkstrip')) ?? 'billpayer';
  const speed = Number(query.get('speed') ?? '') || MOVEMENT.walkSpeed;
  const start = Number(query.get('start') ?? '0.2');
  const stepped = query.has('step');
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#efe6da' }}>
      <Canvas
        camera={{ fov: 22, near: 0.1, far: 120 }}
        dpr={[1, 2]}
        shadows="percentage"
        frameloop={stepped ? 'never' : 'always'}
      >
        <color attach="background" args={['#efe6da']} />
        <StudioLights />
        {stepped ? <Stepper /> : null}
        <Suspense fallback={null}>
          <Walk
            characterId={characterId}
            speed={speed}
            start={start}
            view={query.get('view') ?? 'side'}
            held={HAND_TOOLS.find((tool) => tool === query.get('held')) ?? null}
            meet={ids.find((id) => id === query.get('meet')) ?? null}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
