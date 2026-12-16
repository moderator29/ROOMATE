/**
 * Pitch film 2's own props (`Pitch2Prop`): the suitcase that is mostly
 * dumbbells, the scale's red readout, the arch's alarm light, the foil
 * burrito under a hat, the selfie's flash and the bags on the pavement.
 * Each is shown for its stretch of the shot, at its spot or carried in
 * front of whoever holds it.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, PointLight } from 'three';
import { LUGGAGE_SIZE, type Pitch2Prop, type Pitch2Shot } from '@roomate/content';

/** Where each actor stood this frame, written by the cast. */
export type ActorSpots = Map<
  string,
  { readonly x: number; readonly y: number; readonly z: number; readonly facing: number }
>;

/** How far in front of the chest a carried thing is held, and how high. */
const HELD = { aheadM: 0.42, caseY: 0.08, snackY: 0.78, snackAheadM: 0.3 } as const;

const SHELL = { roughness: 0.42, metalness: 0.05 } as const;
const RUBBER = '#26282b';

function Case({
  colour,
  open,
}: {
  readonly colour: string;
  readonly open: boolean;
}): React.JSX.Element {
  const [w, h, d] = LUGGAGE_SIZE.check;
  const wide = w * 1.25;
  if (!open) {
    return (
      <group>
        <mesh position={[0, 0.05 + h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[wide, h, d * 1.2]} />
          <meshStandardMaterial color={colour} {...SHELL} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * wide * 0.22, 0.05 + h + 0.1, -d * 0.35]}>
            <boxGeometry args={[0.025, 0.2, 0.025]} />
            <meshStandardMaterial color={RUBBER} roughness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 0.05 + h + 0.2, -d * 0.35]}>
          <boxGeometry args={[wide * 0.5, 0.03, 0.035]} />
          <meshStandardMaterial color={RUBBER} roughness={0.6} />
        </mesh>
      </group>
    );
  }
  /* Lying open on the scale: the base, its lining, the lid stood up, and what is in it. */
  return (
    <group>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[wide, 0.2, h]} />
        <meshStandardMaterial color={colour} {...SHELL} />
      </mesh>
      <mesh position={[0, 0.201, 0]}>
        <boxGeometry args={[wide - 0.04, 0.002, h - 0.04]} />
        <meshStandardMaterial color="#d9c9a6" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.2 + h / 2, -h / 2]} castShadow>
        <boxGeometry args={[wide, h, 0.06]} />
        <meshStandardMaterial color={colour} {...SHELL} />
      </mesh>
      {[-0.14, 0.14].map((x) => (
        <group key={x} position={[x, 0.24, 0.05]} rotation={[0, 0.3, 0]}>
          <Dumbbell />
        </group>
      ))}
    </group>
  );
}

function Dumbbell(): React.JSX.Element {
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.3, 10]} />
        <meshStandardMaterial color="#b9bec4" metalness={0.8} roughness={0.3} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          rotation={[0, 0, Math.PI / 2]}
          position={[side * 0.13, 0.06, 0]}
          castShadow
        >
          <cylinderGeometry args={[0.06, 0.06, 0.07, 16]} />
          <meshStandardMaterial color="#2a2c30" metalness={0.4} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

/** A foil burrito: a crinkled, shining log. */
function Burrito(): React.JSX.Element {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.14, 10]} />
        <meshStandardMaterial color="#dfe3e8" metalness={1} roughness={0.28} flatShading />
      </mesh>
      {[-1, 1].map((end) => (
        <mesh key={end} position={[0, end * 0.07, 0]} castShadow>
          <sphereGeometry args={[0.05, 10, 6]} />
          <meshStandardMaterial color="#dfe3e8" metalness={1} roughness={0.28} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function Bag({ colour }: { readonly colour: string }): React.JSX.Element {
  const [w, h, d] = LUGGAGE_SIZE.cabin;
  return (
    <mesh position={[0, 0.04 + h / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={colour} {...SHELL} />
    </mesh>
  );
}

function Glow({
  colour,
  size,
}: {
  readonly colour: string;
  readonly size: number;
}): React.JSX.Element {
  return (
    <mesh>
      <sphereGeometry args={[size, 16, 10]} />
      <meshBasicMaterial color={colour} toneMapped={false} />
    </mesh>
  );
}

function Look({ prop }: { readonly prop: Pitch2Prop }): React.JSX.Element {
  const colour = prop.colour ?? '#8c3b32';
  switch (prop.kind) {
    case 'check-case':
      return <Case colour={colour} open={false} />;
    case 'case-open':
      return <Case colour={colour} open />;
    case 'dumbbell':
      return <Dumbbell />;
    case 'burrito':
      return <Burrito />;
    case 'bag':
      return <Bag colour={colour} />;
    case 'scale-red':
      return (
        <mesh>
          <boxGeometry args={[0.15, 0.06, 0.012]} />
          <meshBasicMaterial color="#ff3b30" toneMapped={false} />
        </mesh>
      );
    case 'arch-alarm':
      return <Glow colour="#ff3b30" size={0.09} />;
    case 'flash':
      return <Glow colour="#ffffff" size={0.05} />;
  }
}

/** The light a prop casts while it is on: the arch's red pulse, the flash. */
function lightOf(prop: Pitch2Prop): { colour: string; intensity: number; reach: number } | null {
  if (prop.kind === 'arch-alarm') return { colour: '#ff3b30', intensity: 6, reach: 4 };
  if (prop.kind === 'flash') return { colour: '#ffffff', intensity: 60, reach: 8 };
  return null;
}

export function FilmProps({
  shot,
  spots,
  clock,
}: {
  readonly shot: Pitch2Shot;
  readonly spots: ActorSpots;
  readonly clock: { readonly current: number };
}): React.JSX.Element {
  const props = useMemo(() => shot.props ?? [], [shot]);
  const groups = useRef<(Group | null)[]>([]);
  const lights = useRef<(PointLight | null)[]>([]);
  useFrame(() => {
    const s = clock.current / 1000;
    props.forEach((prop, i) => {
      const g = groups.current[i];
      if (g === null || g === undefined) return;
      const on = s >= prop.fromS && s < prop.toS;
      /* The arch's alarm pulses, three times a second. */
      const pulse = prop.kind === 'arch-alarm' ? Math.floor((s - prop.fromS) * 6) % 2 === 0 : true;
      g.visible = on && pulse;
      const light = lights.current[i];
      if (light !== null && light !== undefined) light.visible = g.visible;
      if (!on || prop.heldBy === undefined) return;
      const spot = spots.get(prop.heldBy);
      if (spot === undefined) return;
      const snack = prop.kind === 'burrito';
      const ahead = snack ? HELD.snackAheadM : HELD.aheadM;
      g.position.set(
        spot.x + Math.sin(spot.facing) * ahead,
        spot.y + (snack ? HELD.snackY : HELD.caseY),
        spot.z + Math.cos(spot.facing) * ahead,
      );
      g.rotation.y = spot.facing;
    });
  });
  return (
    <group name="film-props">
      {props.map((prop, i) => {
        const light = lightOf(prop);
        return (
          <group
            key={`${prop.kind}-${String(i)}`}
            ref={(g) => {
              groups.current[i] = g;
            }}
            position={[prop.x, prop.y, prop.z]}
            rotation={[0, prop.yaw ?? 0, 0]}
            visible={false}
          >
            <Look prop={prop} />
            {light === null ? null : (
              <pointLight
                ref={(l) => {
                  lights.current[i] = l;
                }}
                color={light.colour}
                intensity={light.intensity}
                distance={light.reach}
                decay={2}
              />
            )}
          </group>
        );
      })}
    </group>
  );
}
