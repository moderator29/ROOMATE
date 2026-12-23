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
import {
  BoxGeometry,
  type Group,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  ShaderMaterial,
  type Texture,
  TextureLoader,
} from 'three';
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
 * What is on: the game's own footage, cut like an evening's television.
 *
 * Four stills of ROOMATE (the Row from the air, the kitchen row, the table,
 * the corner at night) share one small picture. The set shows one at a time
 * with a slow push in, dissolves to the next, and slides a plain lower-third
 * bar in over each. Nothing on it is a word or a mark, so nothing on it is
 * anybody's channel. Until the picture has arrived the set is on standby.
 */
const PROGRAMME_URL = '/assets/backdrops/tv-programme.webp';
/** Seconds a shot holds, and how long the dissolve into the next one takes. */
const SHOT_SECONDS = 9;
const DISSOLVE_SECONDS = 0.7;

const PROGRAMME_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PROGRAMME_FRAGMENT = `
  uniform float uTime;
  uniform float uReady;
  uniform sampler2D uPicture;
  varying vec2 vUv;

  /* One of the four stills, pushed in a little further the longer it holds. */
  vec3 still(float shot, float held) {
    float index = mod(shot, 4.0);
    vec2 tile = vec2(mod(index, 2.0), 1.0 - floor(index / 2.0));
    float zoom = 1.0 - 0.07 * held;
    vec2 drift = vec2(0.012, 0.006) * held * (mod(index, 2.0) < 1.0 ? 1.0 : -1.0);
    vec2 uv = clamp((vUv - 0.5) * zoom + 0.5 + drift, 0.004, 0.996);
    return texture2D(uPicture, (tile + uv) * 0.5).rgb;
  }

  void main() {
    float shot = floor(uTime / ${SHOT_SECONDS.toFixed(1)});
    float into = uTime - shot * ${SHOT_SECONDS.toFixed(1)};
    float held = into / ${SHOT_SECONDS.toFixed(1)};
    vec3 colour = still(shot, held);
    float dissolve = smoothstep(${DISSOLVE_SECONDS.toFixed(2)}, 0.0, into);
    colour = mix(colour, still(shot - 1.0, 1.0), dissolve);
    /* The lower third: a soft dark bar with a gold tab, in for the middle of the shot. */
    float shown = smoothstep(1.2, 1.8, into) * smoothstep(6.6, 6.0, into);
    float bar = smoothstep(0.065, 0.075, vUv.y) * smoothstep(0.165, 0.155, vUv.y);
    bar *= smoothstep(0.05, 0.06, vUv.x) * smoothstep(0.06 + 0.5 * shown, 0.05 + 0.5 * shown, vUv.x);
    colour = mix(colour, vec3(0.05, 0.07, 0.13), bar * 0.82);
    colour = mix(colour, vec3(0.96, 0.74, 0.24), bar * step(vUv.x, 0.072));
    /* A lit panel: brighter than the room, a little darker at its corners. */
    colour *= 1.12 * (0.84 + 0.16 * smoothstep(0.78, 0.2, distance(vUv, vec2(0.5))));
    vec3 standby = vec3(0.02, 0.022, 0.03);
    gl_FragColor = vec4(mix(standby, colour, uReady), 1.0);
    #include <colorspace_fragment>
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
        uniforms: { uTime: clock, uReady: { value: 0 }, uPicture: { value: null } },
        vertexShader: PROGRAMME_VERTEX,
        fragmentShader: PROGRAMME_FRAGMENT,
        toneMapped: false,
      }),
    [clock],
  );
  /* The footage is fetched only where a set is on, after the room is up. */
  const watching = sets.length > 0;
  useEffect(() => {
    if (!watching) return undefined;
    let live = true;
    const picture = new TextureLoader().load(PROGRAMME_URL, (loaded) => {
      if (!live) return;
      loaded.colorSpace = SRGBColorSpace;
      const uniforms = programme.uniforms as {
        uPicture: { value: Texture | null };
        uReady: { value: number };
      };
      uniforms.uPicture.value = loaded;
      uniforms.uReady.value = 1;
    });
    return () => {
      live = false;
      picture.dispose();
    };
  }, [watching, programme]);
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
