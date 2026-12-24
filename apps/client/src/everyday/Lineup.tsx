/**
 * Several raccoons side by side on the everyday bench, all doing one thing
 * (`/everyday.html?line=walk`): where a change to every body's skin or paws
 * is looked at on fat, slim, tall and short at once. Dev only.
 */

import { Suspense, useMemo, useRef } from 'react';
import { Matrix4, Quaternion, Vector3, type Group } from 'three';
import { HELD_TOOLS, MOVEMENT, type CharacterId } from '@roomate/content';
import { CharacterRig } from '../scene/CharacterRig.tsx';
import type { LedPaw } from '../scene/handheld/ledPaws.ts';
import { buildTool } from '../scene/handheld/toolShapes.ts';
import type { Motion } from '../scene/motion.ts';
import { LapBelt } from '../world/airport/cabin/CabinPeople.tsx';

const BODIES: readonly CharacterId[] = [
  'boss',
  'freeloader',
  'landlord',
  'nurse',
  'bosslady',
  'student',
];
const APART = 0.95;

export const LINES = ['walk', 'run', 'dance', 'belted', 'chop', 'stir'] as const;
export type Line = (typeof LINES)[number];

/** Three builds at a worktop: how high each reaches with ease, and how far ahead his belly comes, metres. */
const COOKS = [
  { who: 'boss', top: 0.481, belly: 0.36, panDegrees: 30, near: 0.05 },
  { who: 'nurse', top: 0.599, belly: 0.082, panDegrees: 30, near: 0 },
  { who: 'freeloader', top: 0.53, belly: 0.44, panDegrees: 5, near: 0 },
] as const;

/** The turn that points a tool along `ahead`, the side that goes down as low as it will go. */
function pointing(x: number, y: number, z: number): Quaternion {
  const ahead = new Vector3(x, y, z).normalize();
  const down = new Vector3(0, -1, 0).addScaledVector(ahead, ahead.y).normalize();
  const side = new Vector3().crossVectors(ahead, down);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(side, ahead, down));
}

function motionFor(line: Line, x: number): Motion {
  const still: Motion = { x, z: 0, facing: 0, speed: 0, action: null, clip: null };
  if (line === 'walk') return { ...still, facing: 0.6, speed: MOVEMENT.walkSpeed, onTheSpot: true };
  if (line === 'run') return { ...still, facing: 0.6, speed: MOVEMENT.runSpeed, onTheSpot: true };
  if (line === 'dance') return { ...still, clip: 'dance' };
  if (line === 'belted') return { ...still, clip: 'seated' };
  return still;
}

function Body({ who, x, line }: { who: CharacterId; x: number; line: Line }): React.JSX.Element {
  const motion = useMemo(() => ({ current: motionFor(line, x) }), [line, x]);
  const him = useRef<Group | null>(null);
  return (
    <group ref={him}>
      <CharacterRig characterId={who} motion={motion} framed />
      {line === 'belted' && (
        <>
          <LapBelt on={him} who={who} />
          <mesh position={[x, 0.14, -0.1]} receiveShadow castShadow>
            <boxGeometry args={[0.7, 0.28, 0.4]} />
            <meshStandardMaterial color="#7f9aa6" roughness={0.9} />
          </mesh>
        </>
      )}
    </group>
  );
}

function Cook({
  cook,
  x,
  line,
}: {
  cook: (typeof COOKS)[number];
  x: number;
  line: 'chop' | 'stir';
}): React.JSX.Element {
  const motion = useMemo<{ current: Motion }>(() => {
    const { top, belly, near } = cook;
    const at = (side: number, up: number, on: number): Vector3 =>
      new Vector3(x + side, top + up, belly + on);
    const tool = (id: keyof typeof HELD_TOOLS, to: Vector3, turn: Quaternion): LedPaw => ({
      thing: HELD_TOOLS[id],
      at: to,
      turn,
      shape: buildTool(id),
    });
    const pan = (cook.panDegrees * Math.PI) / 180;
    const led =
      line === 'chop'
        ? {
            right: tool('chef-knife', at(-0.06, 0, 0.07 - near), pointing(0.95, 0, 0.3)),
            left: { thing: null, at: at(0.03, 0.03, 0.08), turn: pointing(-0.7, 0, 1) },
          }
        : {
            right: tool(
              'wooden-spoon',
              at(-0.07 + near, 0.02, 0.15 - near),
              pointing(0.3, -1, 0.35),
            ),
            left: tool(
              'fry-pan',
              at(-0.05 + 2 * near, 0, 0.17 - near),
              pointing(-Math.cos(pan), 0, Math.sin(pan)),
            ),
          };
    return { current: { ...motionFor(line, x), led } };
  }, [cook, x, line]);
  return (
    <>
      <CharacterRig characterId={cook.who} motion={motion} framed />
      <mesh position={[x, cook.top - 0.02, cook.belly + 0.23]} receiveShadow castShadow>
        <boxGeometry args={[0.8, 0.04, 0.44]} />
        <meshStandardMaterial color="#c9a06c" roughness={0.6} />
      </mesh>
      {line === 'chop' && (
        <mesh position={[x + 0.03, cook.top + 0.015, cook.belly + 0.085]} castShadow>
          <boxGeometry args={[0.12, 0.03, 0.05]} />
          <meshStandardMaterial color="#e07b34" roughness={0.5} />
        </mesh>
      )}
    </>
  );
}

export function Lineup({ line }: { readonly line: Line }): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      {line === 'chop' || line === 'stir'
        ? COOKS.map((cook, i) => <Cook key={cook.who} cook={cook} x={(i - 1) * 1.1} line={line} />)
        : BODIES.map((who, i) => <Body key={who} who={who} x={(i - 2.5) * APART} line={line} />)}
    </Suspense>
  );
}
