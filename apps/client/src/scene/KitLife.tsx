/**
 * The interior kit's moving parts: fan blades that turn and televisions
 * that show a programme.
 *
 * `docs/LANES.md`: TVs that are on with a picture where they are on, the
 * hospital's too; fans that turn. Everything still is merged with the room
 * by `Scenery`; only these few moving pieces are meshes of their own, one
 * per fan and one per set that is switched on.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, type Group, MeshLambertMaterial, PlaneGeometry, ShaderMaterial } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { INTERIOR_KIT, KIT_COLOURS, type InteriorObjectDef } from '@roomate/content';
import { tvPicture } from './props/kinds/living.ts';

const DEG = Math.PI / 180;
const BLADES = 5;

/** Five blades round a hub, as one geometry every fan shares. */
function bladeGeometry(): ReturnType<typeof mergeGeometries> {
  const span = INTERIOR_KIT.fan.span / 2;
  const blades = Array.from({ length: BLADES }, (_, i) => {
    const blade = new BoxGeometry(span * 0.78, 0.012, 0.12);
    blade.translate(span * 0.5, 0, 0);
    blade.rotateX(0.12);
    blade.rotateY((i / BLADES) * Math.PI * 2);
    return blade;
  });
  const merged = mergeGeometries(blades);
  blades.forEach((blade) => blade.dispose());
  return merged;
}

/**
 * A programme, drawn rather than streamed: a sky that drifts from day to
 * dusk, hills rolling past, a sun, and a ticker along the bottom. Nothing
 * on it is a word or a mark, so nothing on it is anybody's channel.
 */
const PROGRAMME_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PROGRAMME_FRAGMENT = `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float t = uTime * 0.05;
    float dusk = 0.5 + 0.5 * sin(t * 0.6);
    vec3 skyTop = mix(vec3(0.33, 0.58, 0.86), vec3(0.42, 0.28, 0.55), dusk);
    vec3 skyLow = mix(vec3(0.78, 0.88, 0.95), vec3(0.98, 0.62, 0.42), dusk);
    vec3 colour = mix(skyLow, skyTop, smoothstep(0.35, 1.0, vUv.y));
    vec2 sun = vec2(0.72, mix(0.78, 0.48, dusk));
    float glow = smoothstep(0.11, 0.06, distance(vUv * vec2(1.6, 1.0), sun * vec2(1.6, 1.0)));
    colour = mix(colour, vec3(1.0, 0.92, 0.7), glow);
    float far = 0.42 + 0.06 * sin(vUv.x * 7.0 + t * 2.0) + 0.03 * sin(vUv.x * 17.0 - t);
    colour = mix(colour, vec3(0.36, 0.52, 0.48), step(vUv.y, far));
    float near = 0.3 + 0.07 * sin(vUv.x * 4.0 + t * 5.0 + 1.3);
    colour = mix(colour, vec3(0.24, 0.42, 0.3), step(vUv.y, near));
    float band = step(vUv.y, 0.12);
    float ticks = step(0.5, fract(vUv.x * 9.0 - uTime * 0.35));
    vec3 ticker = mix(vec3(0.12, 0.13, 0.16), vec3(0.85, 0.86, 0.88), ticks * step(0.04, vUv.y) * step(vUv.y, 0.08) * 0.8);
    colour = mix(colour, ticker, band);
    gl_FragColor = vec4(colour, 1.0);
  }
`;

/** The name a set's picture goes by, so a socket can switch it (`DeviceAnimator`). */
export function tvPictureName(objectId: string): string {
  return `tv-picture:${objectId}`;
}

export interface KitLifeProps {
  readonly objects: readonly InteriorObjectDef[];
}

export function KitLife({ objects }: KitLifeProps): React.JSX.Element | null {
  const fans = useMemo(() => objects.filter((o) => o.kind === 'ceiling-fan'), [objects]);
  const sets = useMemo(
    () => objects.filter((o) => o.kind === 'tv' && o.powered !== false),
    [objects],
  );

  const blades = useMemo(() => (fans.length === 0 ? null : bladeGeometry()), [fans.length]);
  const bladeMaterial = useMemo(() => new MeshLambertMaterial({ color: KIT_COLOURS.timber }), []);
  const clock = useMemo(() => ({ value: 0 }), []);
  const programme = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uTime: clock },
        vertexShader: PROGRAMME_VERTEX,
        fragmentShader: PROGRAMME_FRAGMENT,
        toneMapped: false,
      }),
    [clock],
  );
  const screen = useMemo(() => new PlaneGeometry(1, 1), []);
  useEffect(
    () => () => {
      blades?.dispose();
      bladeMaterial.dispose();
      programme.dispose();
      screen.dispose();
    },
    [blades, bladeMaterial, programme, screen],
  );

  const rotors = useRef<(Group | null)[]>([]);
  const speeds = useRef<number[]>([]);

  useFrame((state, delta) => {
    clock.value = state.clock.elapsedTime;
    fans.forEach((fan, i) => {
      const rotor = rotors.current[i];
      if (!rotor) return;
      // Spin up and run down rather than start and stop dead.
      const wanted = fan.powered === true ? INTERIOR_KIT.fan.turnsPerSecond * Math.PI * 2 : 0;
      const speed = speeds.current[i] ?? 0;
      const next = speed + (wanted - speed) * Math.min(1, delta * 0.8);
      speeds.current[i] = next;
      rotor.rotation.y += next * delta;
    });
  });

  if (fans.length === 0 && sets.length === 0) return null;

  return (
    <group>
      {blades === null
        ? null
        : fans.map((fan, i) => (
            <group
              key={fan.id}
              position={[fan.x, (fan.elevation ?? 0) + 0.07, fan.z]}
              ref={(group) => {
                rotors.current[i] = group;
              }}
            >
              <mesh geometry={blades} material={bladeMaterial} castShadow />
            </group>
          ))}
      {sets.map((set) => {
        const picture = tvPicture(set);
        return (
          <group
            key={set.id}
            name={tvPictureName(set.id)}
            position={[set.x, set.elevation ?? 0, set.z]}
            rotation={[0, set.rotation * DEG, 0]}
          >
            <mesh
              geometry={screen}
              material={programme}
              position={[0, picture.y, picture.face + 0.016]}
              scale={[picture.width, picture.height, 1]}
            />
          </group>
        );
      })}
    </group>
  );
}
