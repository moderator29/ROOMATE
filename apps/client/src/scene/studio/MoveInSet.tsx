/**
 * The moving-in set: where a new raccoon is first seen.
 *
 * Creation's gold key says "Move in", so the stage behind him is the hall of
 * the flat on the evening he arrives: an ink wall, oak boards, the front door
 * open on the lit landing, and his boxes still taped shut. A wide screen sees
 * more of the hall (more boxes, a lamp); a phone sees the door's edge of
 * light and the first stack.
 *
 * The wall and floor are drawn by their own small shaders and take no light,
 * so the set looks the same on every device and never changes how the cast
 * is lit. The boxes take the stage's lights, as he does.
 */

import { useMemo } from 'react';
import { Color, DoubleSide, ShaderMaterial } from 'three';
import { STAGE_HOME } from '@roomate/content';
import { SRGB_OUT, glsl as n } from '../lighting/screenQuad.ts';

const { wall, skirting, door, floor, boxes, lamp } = STAGE_HOME;

const VERTEX = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const WALL_FRAGMENT = /* glsl */ `
  uniform vec3 uColour;
  uniform vec3 uHigh;
  uniform vec3 uGlow;
  varying vec3 vWorld;
  ${SRGB_OUT}

  void main() {
    // Darker towards the ceiling, as a room lit from one doorway is.
    vec3 colour = mix(uColour, uHigh, smoothstep(0.9, ${n(wall.height)}, vWorld.y));
    // Panelled to the dado rail, plain above it: a hall, not a painted box.
    float below = 1.0 - step(${n(wall.dado)}, vWorld.y);
    float stile = smoothstep(0.47, 0.5, abs(fract(vWorld.x / ${n(wall.panel)}) - 0.5));
    float rails = max(
      1.0 - smoothstep(0.0, 0.02, abs(vWorld.y - ${n(wall.dado)})),
      below * (1.0 - smoothstep(0.0, 0.012, abs(vWorld.y - (${n(wall.dado)} - 0.1))))
    );
    colour = mix(colour, uColour * 1.22, below * 0.55);
    colour = mix(colour, uColour * 1.75, max(rails, stile * below) * 0.6);
    // The landing's light spills round the door frame onto the wall.
    vec2 fromDoor = vec2(abs(vWorld.x - ${n(door.x)}) - ${n(door.width / 2)}, vWorld.y - ${n(door.height)});
    float spill = 1.0 - smoothstep(0.0, 1.1, length(max(fromDoor, 0.0)));
    colour = mix(colour, uGlow, spill * spill * 0.34);
    // And the hall falls away into ink to either side.
    colour = mix(colour, uHigh, smoothstep(2.2, 5.5, abs(vWorld.x - 0.3)) * 0.8);
    gl_FragColor = vec4(roomateToSrgb(colour), 1.0);
  }
`;

const FLOOR_FRAGMENT = /* glsl */ `
  uniform vec3 uLight;
  uniform vec3 uDark;
  uniform vec3 uSeam;
  uniform vec3 uSpill;
  uniform vec3 uShade;
  varying vec3 vWorld;
  ${SRGB_OUT}

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    // Boards run from the door towards the player; each row starts its joints somewhere else.
    float row = floor(vWorld.x / ${n(floor.plank)});
    float along = vWorld.z / ${n(floor.board)} + hash(vec2(row, 3.0));
    float board = floor(along);
    vec3 colour = mix(uDark, uLight, 0.35 + 0.65 * hash(vec2(row, board)));
    // A little grain along each board, so it is wood and not paint.
    colour *= 0.94 + 0.06 * sin(vWorld.x * 190.0 + hash(vec2(board, row)) * 6.0);
    float seamX = abs(fract(vWorld.x / ${n(floor.plank)}) - 0.5);
    float seamZ = abs(fract(along) - 0.5);
    float seam = max(smoothstep(0.47, 0.5, seamX), smoothstep(0.492, 0.5, seamZ));
    colour = mix(colour, uSeam, seam * 0.7);

    // The door's light lies across the boards: a long warm shape leaning away from the door.
    float reach = (vWorld.z - ${n(wall.z)}) / ${n(floor.spill)};
    float middle = ${n(door.x)} - reach * 0.55;
    float spread = ${n(door.width / 2)} + reach * 0.3;
    float inLight = (1.0 - smoothstep(spread - 0.05, spread + 0.22, abs(vWorld.x - middle)))
      * (1.0 - smoothstep(0.55, 1.0, reach)) * step(0.0, reach);
    colour = mix(colour, colour * 1.5 + uSpill * 0.42, inLight * 0.9);

    // Away from him the room goes to ink.
    float far = smoothstep(0.75, ${n(floor.falloff)}, length(vWorld.xz - vec2(0.25, -0.1)));
    colour = mix(colour, uShade, far * 0.94 * (1.0 - inLight * 0.5));
    gl_FragColor = vec4(roomateToSrgb(colour), 1.0);
  }
`;

const DOOR_FRAGMENT = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uLow;
  uniform vec3 uDeep;
  varying vec3 vWorld;
  ${SRGB_OUT}

  void main() {
    // Through the door: the landing, drawn with its own depth. A lit far wall,
    // the boards running away to it, and the stair rail going down.
    vec2 at = vec2((vWorld.x - ${n(door.x)}) / ${n(door.width)} + 0.5, vWorld.y / ${n(door.height)});
    // The far wall, brightest under its lamp.
    float lamp = 1.0 - smoothstep(0.0, 0.62, length((at - vec2(0.56, 0.84)) * vec2(1.0, 1.6)));
    vec3 colour = mix(uLow, uTop, 0.35 + 0.65 * lamp);
    // Its skirting, and the landing's boards coming towards the door.
    float boards = 1.0 - step(0.2, at.y);
    float line = smoothstep(0.42, 0.5, abs(fract((at.x - 0.5) / (0.1 + at.y * 0.5) * 0.6) - 0.5));
    vec3 landing = mix(uLow * 0.78, uDeep, line * 0.5 + (0.2 - at.y) * 1.2);
    colour = mix(colour, landing, boards);
    colour = mix(colour, uTop, (1.0 - smoothstep(0.0, 0.012, abs(at.y - 0.215))) * 0.8);
    // The stair rail: balusters under a hand rail, falling away to the left.
    float railY = 0.52 - (0.62 - at.x) * 0.42;
    float inRail = step(at.x, 0.62) * step(0.2, at.y);
    float hand = 1.0 - smoothstep(0.0, 0.022, abs(at.y - railY));
    float baluster = smoothstep(0.36, 0.5, abs(fract(at.x * 9.0) - 0.5)) * step(at.y, railY);
    float newel = (1.0 - smoothstep(0.0, 0.03, abs(at.x - 0.62))) * step(at.y, 0.58) * step(0.2, at.y);
    colour = mix(colour, uDeep, max(max(hand, baluster * 0.85) * inRail, newel));
    gl_FragColor = vec4(roomateToSrgb(colour), 1.0);
  }
`;

function Box({
  at,
  size,
  turn,
  on = 0,
}: {
  readonly at: readonly [number, number];
  readonly size: readonly [number, number, number];
  readonly turn: number;
  readonly on?: number;
}): React.JSX.Element {
  const [width, height, depth] = size;
  return (
    <group position={[at[0], on + height / 2, at[1]]} rotation={[0, turn, 0]}>
      <mesh>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={STAGE_HOME.card} roughness={0.92} />
      </mesh>
      {/* The flaps' seam, taped across the top and a hand's width down each end. */}
      <mesh position={[0, height / 2 + 0.002, 0]}>
        <boxGeometry args={[width * 1.002, 0.004, depth * 0.16]} />
        <meshStandardMaterial color={STAGE_HOME.tape} roughness={0.6} />
      </mesh>
      <mesh position={[0, height / 2 - 0.05, 0]}>
        <boxGeometry args={[width * 1.004, 0.1, depth * 0.16]} />
        <meshStandardMaterial color={STAGE_HOME.tape} roughness={0.6} />
      </mesh>
      {/* The shaded side of the card, a touch inside the face so it reads as a panel. */}
      <mesh position={[0, -height * 0.02, depth / 2 + 0.001]}>
        <planeGeometry args={[width * 0.86, height * 0.8]} />
        <meshStandardMaterial color={STAGE_HOME.cardShade} roughness={0.95} />
      </mesh>
    </group>
  );
}

export function MoveInSet(): React.JSX.Element {
  const materials = useMemo(
    () => ({
      wall: new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: WALL_FRAGMENT,
        uniforms: {
          uColour: { value: new Color(wall.colour) },
          uHigh: { value: new Color(wall.high) },
          uGlow: { value: new Color(wall.glow) },
        },
      }),
      floor: new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FLOOR_FRAGMENT,
        uniforms: {
          uLight: { value: new Color(floor.light) },
          uDark: { value: new Color(floor.dark) },
          uSeam: { value: new Color(floor.seam) },
          uSpill: { value: new Color(floor.spillColour) },
          uShade: { value: new Color(floor.shade) },
        },
      }),
      door: new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: DOOR_FRAGMENT,
        uniforms: {
          uTop: { value: new Color(door.light) },
          uLow: { value: new Color(door.lightLow) },
          uDeep: { value: new Color(door.deep) },
        },
      }),
    }),
    [],
  );

  const post = door.width / 2 + door.frame / 2;
  return (
    <group>
      <mesh position={[0, wall.height / 2, wall.z]} material={materials.wall}>
        <planeGeometry args={[wall.width, wall.height]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]} material={materials.floor}>
        <planeGeometry args={[floor.size, floor.size]} />
      </mesh>
      <mesh position={[0, skirting.height / 2, wall.z + skirting.depth / 2]}>
        <boxGeometry args={[wall.width, skirting.height, skirting.depth]} />
        <meshStandardMaterial color={skirting.colour} roughness={0.7} />
      </mesh>

      {/* The front door, open on the landing. */}
      <mesh position={[door.x, door.height / 2, wall.z + 0.012]} material={materials.door}>
        <planeGeometry args={[door.width, door.height]} />
      </mesh>
      {[-post, post].map((x) => (
        <mesh key={x} position={[door.x + x, door.height / 2, wall.z + 0.04]}>
          <boxGeometry args={[door.frame, door.height + door.frame, 0.08]} />
          <meshStandardMaterial color={door.frameColour} roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[door.x, door.height + door.frame / 2, wall.z + 0.04]}>
        <boxGeometry args={[door.width + door.frame * 2, door.frame, 0.08]} />
        <meshStandardMaterial color={door.frameColour} roughness={0.6} />
      </mesh>
      {/* The leaf, swung in against the wall, with its handle catching the light. */}
      <group position={[door.x + door.width / 2, 0, wall.z + 0.05]} rotation={[0, -1.25, 0]}>
        <mesh position={[door.width / 2, door.height / 2, 0]}>
          <boxGeometry args={[door.width, door.height, 0.045]} />
          <meshStandardMaterial color={door.leaf} roughness={0.55} side={DoubleSide} />
        </mesh>
        <mesh position={[door.width * 0.86, door.height * 0.48, 0.04]}>
          <sphereGeometry args={[0.035, 16, 12]} />
          <meshStandardMaterial color={door.handle} roughness={0.3} metalness={0.6} />
        </mesh>
      </group>

      {boxes.map((box) => (
        <Box key={`${String(box.at[0])},${String(box.at[1])}`} {...box} />
      ))}

      {/* A lamp he plugged in first, for a screen wide enough to see it. */}
      <group position={[lamp.x, 0, lamp.z]}>
        <mesh position={[0, lamp.height / 2, 0]}>
          <cylinderGeometry args={[0.018, 0.018, lamp.height, 10]} />
          <meshStandardMaterial color={lamp.pole} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.16, 0.18, 0.04, 20]} />
          <meshStandardMaterial color={lamp.pole} roughness={0.5} />
        </mesh>
        <mesh position={[0, lamp.height + 0.12, 0]}>
          <cylinderGeometry args={[0.15, 0.24, 0.3, 24, 1, true]} />
          <meshBasicMaterial color={lamp.shade} side={DoubleSide} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
