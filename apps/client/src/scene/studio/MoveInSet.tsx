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

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  DoubleSide,
  LatheGeometry,
  Mesh,
  ShaderMaterial,
  Texture,
  Vector2,
  type Group,
} from 'three';
import { STAGE_HOME, type CharacterId } from '@roomate/content';
import { useCalm } from './calm.ts';
import type { HallCues } from './hallCues.ts';
import { HallLight } from './HallLight.tsx';
import { DustInTheLight } from './MoveInAlive.tsx';
import { MoveInBoxes } from './MoveInBoxes.tsx';
import { MoveInCoat } from './MoveInCoat.tsx';
import { MoveInDoor } from './MoveInDoor.tsx';
import { MoveInLanding } from './MoveInLanding.tsx';
import { MoveInMeter } from './MoveInMeter.tsx';
import { MoveInProp } from './MoveInProp.tsx';
import { MoveInSign } from './MoveInSign.tsx';
import { setClock, setMaterial } from './moveInMaterial.ts';
import { setWords } from './setWords.ts';

const { roll, pen, rail, wall, skirting, door, floor, lamp, mat, props } = STAGE_HOME;

/** Takes the set down: its paint and its written words. The models' own files stay cached. */
function strike(set: Group): void {
  set.traverse((child) => {
    if (!(child instanceof Mesh) || !(child.material instanceof ShaderMaterial)) return;
    const words: unknown = child.material.uniforms['uWords']?.value;
    if (words instanceof Texture) words.dispose();
    child.material.dispose();
  });
}

export interface MoveInSetProps {
  /** Who stands here: the light is his. */
  readonly characterId: CharacterId;
  /** Whose words are on the big box: the last one's until he has run past it. */
  readonly boxOf: CharacterId;
  /** What he is called: it hangs on the wall. Empty, the nail is bare. */
  readonly sign: string;
  readonly cues: HallCues;
}

export function MoveInSet({ characterId, boxOf, sign, cues }: MoveInSetProps): React.JSX.Element {
  const materials = useMemo(
    () => ({
      wall: setMaterial({ surface: 'panelled', colour: wall.colour, second: wall.panelling }),
      skirting: setMaterial({ surface: 'scuffed', colour: skirting.colour }),
      floor: setMaterial({ surface: 'boards' }),
      mat: setMaterial({
        surface: 'coir',
        colour: mat.colour,
        second: mat.edge,
        words: setWords(mat.words, mat.size[0] / mat.size[1], 0.5, 0.36),
      }),
      tape: setMaterial({ colour: STAGE_HOME.tapeRoll }),
      pen: setMaterial({ colour: STAGE_HOME.ink }),
      cap: setMaterial({ colour: pen.cap }),
      rail: setMaterial({ colour: rail.colour }),
      pole: setMaterial({ colour: lamp.pole }),
    }),
    [],
  );
  const calm = useCalm();
  useFrame((state) => {
    if (!calm) setClock.value = state.clock.elapsedTime;
  });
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
  const left = door.x - door.width / 2;
  const right = door.x + door.width / 2;
  const edge = wall.width / 2;
  const inWall = wall.z - wall.thick / 2;
  return (
    <group ref={set}>
      <HallLight characterId={characterId} />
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

      <MoveInDoor />

      <mesh
        position={[mat.at[0], 0.009, mat.at[1]]}
        rotation={[0, mat.turn, 0]}
        material={materials.mat}
        castShadow
        receiveShadow
      >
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
      <MoveInBoxes characterId={boxOf} cues={cues} />
      <MoveInMeter cues={cues} />
      <MoveInSign says={sign} />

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
