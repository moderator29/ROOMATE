/**
 * The front door's joinery: a moulding with a bead, a flat and a back band,
 * mitred round the opening, the lining through the wall, the leaf swung in on
 * its hinges, and the brass keep the lock goes home in.
 */

import { useMemo } from 'react';
import { ExtrudeGeometry, Shape, type BufferGeometry } from 'three';
import { STAGE_HOME } from '@roomate/content';
import { setMaterial } from './moveInMaterial.ts';

const { door, wall } = STAGE_HOME;

/** A length of the moulding, foot at the floor, the opening on its right (`side` -1) or left. */
function upright(side: 1 | -1, height: number): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(0, 0);
  for (const [across, out] of door.moulding) shape.lineTo(side * across, -out);
  shape.closePath();
  const made = new ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  made.rotateX(-Math.PI / 2);
  return made;
}

export function MoveInDoor(): React.JSX.Element {
  const parts = useMemo(
    () => ({
      left: upright(-1, door.height + door.frame),
      right: upright(1, door.height + door.frame),
      head: upright(1, door.width).rotateZ(Math.PI / 2),
    }),
    [],
  );
  const materials = useMemo(
    () => ({
      frame: setMaterial({ surface: 'joinery', colour: door.frameColour }),
      leaf: setMaterial({ colour: door.leaf }),
      brass: setMaterial({ colour: door.brass }),
    }),
    [],
  );
  const left = door.x - door.width / 2;
  const right = door.x + door.width / 2;
  const deep = wall.thick + 0.004;
  return (
    <group>
      <mesh
        geometry={parts.left}
        material={materials.frame}
        position={[left, 0, wall.z]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={parts.right}
        material={materials.frame}
        position={[right, 0, wall.z]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={parts.head}
        material={materials.frame}
        position={[right, door.height, wall.z]}
        castShadow
        receiveShadow
      />
      {/* The lining through the thickness of the wall. */}
      {[left - 0.008, right + 0.008].map((x) => (
        <mesh
          key={x}
          position={[x, door.height / 2, wall.z - wall.thick / 2]}
          material={materials.frame}
          receiveShadow
        >
          <boxGeometry args={[0.016, door.height, deep]} />
        </mesh>
      ))}
      <mesh
        position={[left - 0.05, door.keep.y, wall.z + 0.034]}
        material={materials.brass}
        receiveShadow
      >
        <boxGeometry args={[...door.keep.size]} />
      </mesh>
      {/* The leaf, swung in against the hall's wall, on two hinges. */}
      <group position={[right + door.frame, 0, wall.z + 0.06]} rotation={[0, -1.1, 0]}>
        <mesh
          position={[door.width / 2, door.height / 2, 0]}
          material={materials.leaf}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[door.width, door.height, 0.045]} />
        </mesh>
        <mesh position={[door.width * 0.88, 0.98, 0.05]} material={materials.brass}>
          <sphereGeometry args={[0.035, 16, 12]} />
        </mesh>
        {[0.3, 1.8].map((y) => (
          <mesh key={y} position={[0, y, 0.02]} material={materials.brass}>
            <cylinderGeometry args={[0.012, 0.012, 0.1, 10]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
