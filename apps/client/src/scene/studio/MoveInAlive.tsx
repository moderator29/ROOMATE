/**
 * What moves in the hall besides him: dust turning over in the door's light,
 * and the globe on the landing breathing in its own glow. The third thing is
 * a box that is not as empty as it says (`MoveInSet`).
 *
 * All of it runs on the stage's clock, so a stage that is held still, a tab
 * that is hidden and a player who asked for less motion all get a still hall.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Color, ShaderMaterial, type Mesh } from 'three';
import { STAGE_HOME } from '@roomate/content';
import { SRGB_OUT, glsl as n } from '../lighting/screenQuad.ts';
import { useCalm } from './calm.ts';

const { alive, landing, light } = STAGE_HOME;

/** A scatter that is the same on every device: the set is not a dice roll. */
function scatter(index: number, salt: number): number {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function DustInTheLight(): React.JSX.Element {
  const [positions, seeds] = useMemo(() => {
    const at = new Float32Array(alive.dust.count * 3);
    const seed = new Float32Array(alive.dust.count);
    const { from, to } = alive.dust;
    for (let i = 0; i < alive.dust.count; i += 1) {
      for (const axis of [0, 1, 2] as const) {
        at[i * 3 + axis] = from[axis] + (to[axis] - from[axis]) * scatter(i, axis + 1);
      }
      seed[i] = scatter(i, 9);
    }
    return [at, seed];
  }, []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uClock: { value: 0 }, uColour: { value: new Color(light.colour) } },
        vertexShader: /* glsl */ `
          uniform float uClock;
          attribute float seed;
          varying float vShown;
          void main() {
            vec3 at = position;
            float slow = uClock * (0.05 + seed * 0.05);
            at.x += sin(slow * 5.0 + seed * 40.0) * 0.09;
            at.y = ${n(alive.dust.from[1])} + mod(at.y - ${n(alive.dust.from[1])} - slow * 0.35, ${n(alive.dust.to[1] - alive.dust.from[1])});
            at.z += cos(slow * 4.0 + seed * 23.0) * 0.08;
            vec4 view = modelViewMatrix * vec4(at, 1.0);
            // Each mote turns: bright edge-on to the lamp, gone the next moment.
            vShown = pow(0.5 + 0.5 * sin(uClock * (0.7 + seed) + seed * 60.0), 3.0);
            gl_PointSize = (${n(alive.dust.size)} + seed * ${n(alive.dust.size)}) * projectionMatrix[1][1] / -view.z;
            gl_Position = projectionMatrix * view;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColour;
          varying float vShown;
          ${SRGB_OUT}
          void main() {
            float soft = 1.0 - smoothstep(0.1, 0.5, length(gl_PointCoord - 0.5));
            gl_FragColor = vec4(roomateToSrgb(uColour), soft * vShown * ${n(alive.dust.strength)});
          }
        `,
      }),
    [],
  );
  const calm = useCalm();
  useFrame((state) => {
    const clock = material.uniforms['uClock'];
    if (clock !== undefined && !calm) clock.value = state.clock.elapsedTime;
  });
  return (
    <points material={material} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-seed" args={[seeds, 1]} />
      </bufferGeometry>
    </points>
  );
}

/** The glow round the landing's globe: the reason the hall is this colour. */
export function LampGlow(): React.JSX.Element {
  const glow = useRef<Mesh>(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uColour: { value: new Color(landing.glow) } },
        vertexShader: /* glsl */ `
          varying vec2 vAt;
          void main() {
            vAt = uv * 2.0 - 1.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColour;
          varying vec2 vAt;
          ${SRGB_OUT}
          void main() {
            float out_ = 1.0 - clamp(length(vAt), 0.0, 1.0);
            gl_FragColor = vec4(roomateToSrgb(uColour), out_ * out_ * ${n(alive.glow.strength)});
          }
        `,
      }),
    [],
  );
  const calm = useCalm();
  useFrame((state) => {
    if (calm) return;
    const swell = 1 + Math.sin(state.clock.elapsedTime * alive.glow.rate) * alive.glow.swell;
    glow.current?.scale.setScalar(swell);
  });
  return (
    <mesh
      ref={glow}
      material={material}
      position={[landing.lamp[0], landing.lamp[1], landing.lamp[2] + 0.12]}
    >
      <planeGeometry args={[alive.glow.size, alive.glow.size]} />
    </mesh>
  );
}
