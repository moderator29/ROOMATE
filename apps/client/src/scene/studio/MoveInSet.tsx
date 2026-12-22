/**
 * The moving-in set: where a new raccoon is first seen.
 *
 * Creation's gold key says "Move in", so the stage behind him is the hall of
 * the flat on the evening he arrives: an ink wall, oak boards, the front door
 * open on the lit landing, the mat, somebody's coat, and his boxes still
 * taped shut. A wide screen sees more of the hall (more boxes, a lamp).
 *
 * One lamp on the landing lights it through the doorway, with one real
 * shadow map: the wall, the boxes and he all stand in that light, so the
 * bright shape on the boards is the door's and the long dark one is his.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  DoubleSide,
  LatheGeometry,
  Mesh,
  Object3D,
  ShaderMaterial,
  Texture,
  Vector2,
  type Group,
} from 'three';
import { STAGE_HOME } from '@roomate/content';
import { CALM } from './calm.ts';
import { DustInTheLight } from './MoveInAlive.tsx';
import { MoveInCoat } from './MoveInCoat.tsx';
import { MoveInLanding } from './MoveInLanding.tsx';
import { MoveInProp } from './MoveInProp.tsx';
import { setMaterial } from './moveInMaterial.ts';
import { setWords } from './setWords.ts';

const { roll, pen, rail, wall, skirting, door, floor, boxes, lamp, light, mat, props, alive } =
  STAGE_HOME;

/** The lamp's light in the hall, and the one shadow map. */
function DoorLight(): React.JSX.Element {
  const [target] = useState(() => {
    const at = new Object3D();
    at.position.set(0, 0.45, 0.1);
    at.updateMatrixWorld();
    return at;
  });
  return (
    <spotLight
      position={light.from}
      target={target}
      color={light.colour}
      intensity={light.onRaccoon}
      angle={light.angle}
      penumbra={0.4}
      decay={0}
      castShadow
      shadow-mapSize={[light.shadowMap, light.shadowMap]}
      shadow-radius={light.softness}
      shadow-bias={-0.0006}
      shadow-normalBias={0.012}
      shadow-camera-near={0.8}
      shadow-camera-far={11}
    />
  );
}

type MovingBox = (typeof boxes)[number];

/** How far through its small hop the restless box is, or 0 while it keeps still. */
function restless(clock: number): number {
  const { every, first, for: lasts } = alive.box;
  const into = (clock - first) % every;
  return clock < first || into > lasts ? 0 : into / lasts;
}

function Box({ box }: { readonly box: MovingBox }): React.JSX.Element {
  const [width, height, depth] = box.size;
  const on = 'on' in box ? box.on : 0;
  const occupied = 'occupied' in box;
  const mesh = useRef<Mesh>(null);
  const material = useMemo(
    () =>
      setMaterial({
        surface: 'card',
        colour: STAGE_HOME.card,
        second: STAGE_HOME.tape,
        third: STAGE_HOME.ink,
        words: box.words === '' ? null : setWords(box.words, width / height, 0.42, 0.24, -0.05),
      }),
    [box, width, height],
  );
  /* One box says one thing and holds another: every so often it shuffles. */
  useFrame((state) => {
    const it = mesh.current;
    if (!occupied || CALM || it === null) return;
    const at = restless(state.clock.elapsedTime);
    const shake = Math.sin(at * Math.PI * 7) * Math.sin(at * Math.PI);
    it.rotation.set(0, box.turn + shake * alive.box.twist, shake * alive.box.tilt);
    it.position.y = on + height / 2 + Math.abs(shake) * alive.box.hop;
  });
  return (
    <mesh
      ref={mesh}
      position={[box.at[0], on + height / 2, box.at[1]]}
      rotation={[0, box.turn, 0]}
      material={material}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[width, height, depth]} />
    </mesh>
  );
}

/** Takes the set down: its paint and its written words. The models' own files stay cached. */
function strike(set: Group): void {
  set.traverse((child) => {
    if (!(child instanceof Mesh) || !(child.material instanceof ShaderMaterial)) return;
    const words: unknown = child.material.uniforms['uWords']?.value;
    if (words instanceof Texture) words.dispose();
    child.material.dispose();
  });
}

export function MoveInSet(): React.JSX.Element {
  const materials = useMemo(
    () => ({
      wall: setMaterial({ surface: 'panelled', colour: wall.colour }),
      skirting: setMaterial({ colour: skirting.colour }),
      floor: setMaterial({ surface: 'boards' }),
      frame: setMaterial({ colour: door.frameColour }),
      leaf: setMaterial({ colour: door.leaf }),
      handle: setMaterial({ colour: door.handle }),
      mat: setMaterial({
        surface: 'coir',
        colour: mat.colour,
        second: mat.edge,
        words: setWords(mat.words, mat.size[0] / mat.size[1], 0.5, 0.34),
      }),
      tape: setMaterial({ colour: STAGE_HOME.tape }),
      pen: setMaterial({ colour: STAGE_HOME.ink }),
      cap: setMaterial({ colour: pen.cap }),
      rail: setMaterial({ colour: rail.colour }),
      pole: setMaterial({ colour: lamp.pole }),
    }),
    [],
  );
  const set = useRef<Group>(null);
  useEffect(() => {
    const whole = set.current;
    return () => {
      if (whole !== null) strike(whole);
    };
  }, []);

  /* A ring with square shoulders, turned on a lathe: out, up, in and down again. */
  const ring = useMemo(() => {
    const turned = new LatheGeometry(
      [
        new Vector2(roll.core, 0),
        new Vector2(roll.out, 0),
        new Vector2(roll.out, roll.wide),
        new Vector2(roll.core, roll.wide),
        new Vector2(roll.core, 0),
      ],
      36,
    ).toNonIndexed();
    turned.computeVertexNormals();
    return turned;
  }, []);
  const post = door.width / 2 + door.frame / 2;
  const left = door.x - door.width / 2;
  const right = door.x + door.width / 2;
  const edge = wall.width / 2;
  const inWall = wall.z - wall.thick / 2;
  return (
    <group ref={set}>
      <DoorLight />
      <MoveInLanding />

      {/* The wall, in three pieces round the doorway: it is what shapes the light. */}
      {(
        [
          [-edge, left],
          [right, edge],
        ] as const
      ).map(([from, to]) => (
        <group key={from}>
          <mesh
            position={[(from + to) / 2, wall.height / 2, inWall]}
            material={materials.wall}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[to - from, wall.height, wall.thick]} />
          </mesh>
          <mesh
            position={[(from + to) / 2, skirting.height / 2, wall.z + skirting.depth / 2]}
            material={materials.skirting}
            receiveShadow
          >
            <boxGeometry args={[to - from, skirting.height, skirting.depth]} />
          </mesh>
        </group>
      ))}
      <mesh
        position={[door.x, (door.height + wall.height) / 2, inWall]}
        material={materials.wall}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[door.width, wall.height - door.height, wall.thick]} />
      </mesh>
      {/* A hair under his contact shadow, which lies at zero: two planes in one place fight. */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.003, 0]}
        material={materials.floor}
        receiveShadow
      >
        <planeGeometry args={[floor.size, floor.size]} />
      </mesh>

      {/* The front door's joinery, and the leaf swung in. */}
      {[-post, post].map((x) => (
        <mesh
          key={x}
          position={[door.x + x, door.height / 2, inWall + 0.02]}
          material={materials.frame}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[door.frame, door.height + door.frame, wall.thick + 0.09]} />
        </mesh>
      ))}
      <mesh
        position={[door.x, door.height + door.frame / 2, inWall + 0.02]}
        material={materials.frame}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[door.width + door.frame * 2, door.frame, wall.thick + 0.09]} />
      </mesh>
      <group position={[right + door.frame, 0, wall.z + 0.06]} rotation={[0, -1.1, 0]}>
        <mesh
          position={[door.width / 2, door.height / 2, 0]}
          material={materials.leaf}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[door.width, door.height, 0.045]} />
        </mesh>
        <mesh position={[door.width * 0.88, door.height * 0.48, 0.05]} material={materials.handle}>
          <sphereGeometry args={[0.035, 16, 12]} />
        </mesh>
      </group>

      <mesh position={[mat.at[0], 0.009, mat.at[1]]} material={materials.mat} receiveShadow>
        <boxGeometry args={[mat.size[0], 0.018, mat.size[1]]} />
      </mesh>

      <MoveInCoat />
      <mesh position={rail.at} material={materials.rail} receiveShadow>
        <boxGeometry args={rail.size} />
      </mesh>
      <mesh
        geometry={ring}
        position={[roll.at[0], 0, roll.at[1]]}
        material={materials.tape}
        castShadow
        receiveShadow
      />
      <group position={[pen.at[0], pen.thick, pen.at[1]]} rotation={[0, pen.turn, Math.PI / 2]}>
        <mesh material={materials.pen} castShadow receiveShadow>
          <cylinderGeometry args={[pen.thick, pen.thick, pen.long, 12]} />
        </mesh>
        <mesh position={[0, pen.long * 0.36, 0]} material={materials.cap} castShadow receiveShadow>
          <cylinderGeometry args={[pen.thick * 1.18, pen.thick * 1.18, pen.long * 0.34, 12]} />
        </mesh>
      </group>
      <DustInTheLight />
      {boxes.map((box) => (
        <Box key={`${String(box.at[0])},${String(box.at[1])}`} box={box} />
      ))}

      {/* Our own models. Each waits for its file alone: the hall is up before them. */}
      {Object.values(props).map((prop) => (
        <Suspense key={prop.model} fallback={null}>
          <MoveInProp {...prop} />
        </Suspense>
      ))}

      {/* A lamp he plugged in first, for a screen wide enough to see it. */}
      <group position={[lamp.x, 0, lamp.z]}>
        <mesh position={[0, lamp.height / 2, 0]} material={materials.pole}>
          <cylinderGeometry args={[0.018, 0.018, lamp.height, 10]} />
        </mesh>
        <mesh position={[0, 0.02, 0]} material={materials.pole}>
          <cylinderGeometry args={[0.16, 0.18, 0.04, 20]} />
        </mesh>
        <mesh position={[0, lamp.height + 0.12, 0]}>
          <cylinderGeometry args={[0.15, 0.24, 0.3, 24, 1, true]} />
          <meshBasicMaterial color={lamp.shade} side={DoubleSide} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
