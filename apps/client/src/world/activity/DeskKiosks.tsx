/**
 * The activity desks standing in a place: a counter with its sign and a
 * staffer behind it, so a booking is made with somebody, at something.
 *
 * The drop zone's desk in the airport's landside hall is the first. Its mark
 * is ours: a canopy arc over a dot, drawn in the jump's own colours, never a
 * logo. Built from the hall's kit finishes, merged into a few draws.
 */

import { useMemo, useRef } from 'react';
import { ModelBoundary } from '../../scene/ModelBoundary.tsx';
import { Color, MeshStandardMaterial } from 'three';
import { desksIn, type ActivityDeskDef } from '@roomate/content';
import { CharacterRig, type Motion } from '../../scene/CharacterRig.tsx';
import { finishMaterial } from './materials.ts';
import { JUMP_COLOURS } from './JumpScene.tsx';

const DEG = Math.PI / 180;

function Kiosk({ desk }: { readonly desk: ActivityDeskDef }): React.JSX.Element {
  const canopy = useMemo(
    () => new MeshStandardMaterial({ color: new Color(JUMP_COLOURS.canopy[0]), roughness: 0.6 }),
    [],
  );
  const teal = finishMaterial('accent');
  const timber = finishMaterial('timber');
  const top = finishMaterial('plastic');
  const frame = finishMaterial('frame');
  const screen = finishMaterial('screen');
  /* The staffer stands behind the counter, facing out across it. */
  const staff = useRef<Motion>({
    x: desk.at.x - Math.sin(desk.at.facing * DEG) * 0.7,
    z: desk.at.z - Math.cos(desk.at.facing * DEG) * 0.7,
    facing: desk.at.facing * DEG,
    speed: 0,
    action: 'stand-use',
  });
  return (
    <group>
      <group position={[desk.at.x, 0, desk.at.z]} rotation={[0, desk.at.facing * DEG, 0]}>
        {/* Counter: timber front, pale top, a teal kick band. */}
        <mesh position={[0, 0.48, 0]} material={timber} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.96, 0.6]} />
        </mesh>
        <mesh position={[0, 0.98, 0]} material={top} castShadow>
          <boxGeometry args={[2.3, 0.05, 0.7]} />
        </mesh>
        <mesh position={[0, 0.08, 0.31]} material={teal}>
          <boxGeometry args={[2.2, 0.16, 0.02]} />
        </mesh>
        <mesh position={[0.6, 1.16, -0.1]} material={screen}>
          <boxGeometry args={[0.4, 0.26, 0.03]} />
        </mesh>
        {/* The sign behind: a panel on two posts with the canopy mark. */}
        <mesh position={[-1.0, 1.25, -0.9]} material={frame}>
          <boxGeometry args={[0.06, 2.5, 0.06]} />
        </mesh>
        <mesh position={[1.0, 1.25, -0.9]} material={frame}>
          <boxGeometry args={[0.06, 2.5, 0.06]} />
        </mesh>
        <mesh position={[0, 2.1, -0.9]} material={frame}>
          <boxGeometry args={[2.1, 0.8, 0.05]} />
        </mesh>
        <mesh position={[0, 2.16, -0.86]} rotation={[0, 0, Math.PI]} material={canopy}>
          <torusGeometry args={[0.28, 0.07, 8, 20, Math.PI]} />
        </mesh>
        <mesh position={[0, 1.88, -0.86]} material={teal}>
          <sphereGeometry args={[0.07, 12, 8]} />
        </mesh>
      </group>
      <ModelBoundary name="desk staff">
        <CharacterRig unseen characterId="rider" motion={staff} />
      </ModelBoundary>
    </group>
  );
}

export function DeskKiosks({ place }: { readonly place: string }): React.JSX.Element | null {
  const desks = desksIn(place);
  if (desks.length === 0) return null;
  return (
    <>
      {desks.map((desk) => (
        <Kiosk key={desk.id} desk={desk} />
      ))}
    </>
  );
}
