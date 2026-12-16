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
 * A programme, drawn rather than streamed, that cuts between two shots
 * like a real evening's television: a sitcom set (two raccoons on a studio
 * sofa under a warm lamp, a window behind them, a lower-third bar sliding
 * in) and a nature film (a sky that drifts from day to dusk, hills rolling
 * past). Nothing on it is a word or a mark, so nothing on it is anybody's
 * channel.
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

  float raccoon(vec2 uv, vec2 at, float size, float bob) {
    vec2 p = (uv - at - vec2(0.0, bob)) / size;
    float head = step(length(p * vec2(1.0, 1.15)), 0.5);
    float ears = step(length(vec2(abs(p.x) - 0.34, p.y - 0.42)), 0.16);
    float body = step(abs(p.x), 0.62 - p.y * 0.2) * step(p.y, -0.35) * step(-1.6, p.y);
    return max(max(head, ears), body);
  }

  vec3 sitcom(vec2 uv, float t) {
    vec3 wall = mix(vec3(0.86, 0.66, 0.46), vec3(0.95, 0.8, 0.6), uv.y);
    float window = step(abs(uv.x - 0.5), 0.16) * step(abs(uv.y - 0.68), 0.16);
    float bars = step(abs(uv.x - 0.5), 0.006) + step(abs(uv.y - 0.68), 0.006);
    vec3 colour = mix(wall, vec3(0.42, 0.56, 0.86), window * (1.0 - min(bars, 1.0)));
    float lamp = smoothstep(0.2, 0.0, distance(uv, vec2(0.86, 0.62)));
    colour += vec3(0.25, 0.18, 0.08) * lamp;
    float floorLine = step(uv.y, 0.22);
    colour = mix(colour, vec3(0.42, 0.28, 0.2), floorLine);
    float sofa = step(abs(uv.x - 0.5), 0.36) * step(0.18, uv.y) * step(uv.y, 0.4);
    colour = mix(colour, vec3(0.74, 0.24, 0.18), sofa);
    float talk = sin(t * 7.0);
    float left = raccoon(uv, vec2(0.36, 0.5), 0.14, 0.008 * max(talk, 0.0));
    float right = raccoon(uv, vec2(0.64, 0.5), 0.15, 0.008 * max(-talk, 0.0));
    colour = mix(colour, vec3(0.46, 0.43, 0.42), max(left, right));
    vec2 maskL = (uv - vec2(0.36, 0.505)) / 0.14;
    vec2 maskR = (uv - vec2(0.64, 0.505)) / 0.15;
    float masks = step(abs(maskL.y), 0.08) * step(abs(maskL.x), 0.36) + step(abs(maskR.y), 0.08) * step(abs(maskR.x), 0.36);
    colour = mix(colour, vec3(0.12, 0.12, 0.13), min(masks, 1.0));
    float third = smoothstep(0.0, 0.6, fract(t / 9.0) * 9.0 - 2.0);
    float bar = step(uv.y, 0.17) * step(0.07, uv.y) * step(uv.x, 0.08 + 0.5 * third);
    colour = mix(colour, vec3(0.14, 0.15, 0.22), bar);
    colour = mix(colour, vec3(0.95, 0.74, 0.25), bar * step(uv.x, 0.1));
    float lines = bar * step(0.14, uv.x) * step(0.5, fract(uv.y * 20.0)) * step(uv.x, 0.06 + 0.46 * third);
    colour = mix(colour, vec3(0.9), lines * 0.8);
    return colour;
  }

  vec3 nature(vec2 uv, float t) {
    float dusk = 0.5 + 0.5 * sin(t * 0.03);
    vec3 skyTop = mix(vec3(0.33, 0.58, 0.86), vec3(0.42, 0.28, 0.55), dusk);
    vec3 skyLow = mix(vec3(0.78, 0.88, 0.95), vec3(0.98, 0.62, 0.42), dusk);
    vec3 colour = mix(skyLow, skyTop, smoothstep(0.35, 1.0, uv.y));
    vec2 sun = vec2(0.72, mix(0.78, 0.48, dusk));
    float glow = smoothstep(0.11, 0.06, distance(uv * vec2(1.6, 1.0), sun * vec2(1.6, 1.0)));
    colour = mix(colour, vec3(1.0, 0.92, 0.7), glow);
    float far = 0.42 + 0.06 * sin(uv.x * 7.0 + t * 0.1) + 0.03 * sin(uv.x * 17.0 - t * 0.05);
    colour = mix(colour, vec3(0.36, 0.52, 0.48), step(uv.y, far));
    float near = 0.3 + 0.07 * sin(uv.x * 4.0 + t * 0.25 + 1.3);
    colour = mix(colour, vec3(0.24, 0.42, 0.3), step(uv.y, near));
    return colour;
  }

  void main() {
    float shot = floor(uTime / 12.0);
    vec3 colour = mod(shot, 3.0) < 2.0 ? sitcom(vUv, uTime) : nature(vUv, uTime);
    /* A soft vignette and scan of light, so it reads as a lit panel, not a sticker. */
    colour *= 0.82 + 0.18 * smoothstep(0.75, 0.2, distance(vUv, vec2(0.5)));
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
