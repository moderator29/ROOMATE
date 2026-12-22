/**
 * The floor the raccoon stands on.
 *
 * He used to float: there was a drei `ContactShadows` under him, but it
 * painted a dark green smudge that vanished against the dark panel, and it
 * cost a depth pass over the whole model every frame. This replaces it with
 * one disc and no second render target: the pool of light, the contact
 * shadow and the falloff into the backdrop are all painted by the same
 * fragment shader, so the ground is one draw call and nothing is rendered
 * twice.
 *
 * The shadow is two lobes — a tight dark core under the toes and a wide weak
 * spread around it — which is what a soft key throws and what makes a
 * character read as placed rather than pasted.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, DoubleSide, ShaderMaterial, Vector3 } from 'three';
import { STAGE_GROUND, STAGE_HOME, STAGE_SETS, type StageSet } from '@roomate/content';
import type { HallCues } from './hallCues.ts';
import { SRGB_OUT, glsl as n } from '../lighting/screenQuad.ts';

const { shadow } = STAGE_GROUND;
const { contact } = STAGE_HOME;

const VERTEX = /* glsl */ `
  varying vec2 vPlane;
  void main() {
    vPlane = (uv - 0.5) * 2.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uPool;
  uniform vec3 uRim;
  uniform vec3 uShadow;
  uniform float uSettle;
  uniform float uPoolShown;
  uniform float uStrength;
  uniform float uFooted;
  uniform vec3 uFeet[4];
  varying vec2 vPlane;
  ${SRGB_OUT}

  float toLine(vec2 at, vec2 from, vec2 to) {
    vec2 along = to - from;
    float share = clamp(dot(at - from, along) / max(dot(along, along), 0.0001), 0.0, 1.0);
    return length(at - from - along * share);
  }
  /*
   * Each foot's own dark: tight where the paw meets the boards, soft round
   * it, and drawn out along the lamp's light so his long shadow starts at his
   * feet. A foot that leaves the floor takes its dark with it.
   */
  float feet(vec2 at) {
    float light = 1.0;
    for (int foot = 0; foot < 2; foot ++) {
      vec3 heel = uFeet[foot * 2];
      vec3 toe = uFeet[foot * 2 + 1];
      float down = exp(-max(0.0, min(heel.y, toe.y) - 0.06) * 14.0);
      vec2 tip = heel.xz + (toe.xz - heel.xz) * ${n(1 + contact.toes)};
      float far = toLine(at, heel.xz, tip);
      float trail = toLine(at, tip, tip + vec2(${n(contact.trail.x)}, ${n(contact.trail.z)}));
      light *= 1.0 - down * ${n(contact.tight.strength)} * exp(-pow(far / ${n(contact.tight.radius)}, 3.0));
      light *= 1.0 - down * ${n(contact.soft.strength)} * exp(-pow(far / ${n(contact.soft.radius)}, 2.0));
      light *= 1.0 - down * ${n(contact.trail.strength)} * exp(-pow(trail / ${n(contact.trail.radius)}, 2.0));
    }
    return 1.0 - light;
  }

  void main() {
    float radius = length(vPlane);

    // The lit pool under the feet, settling to the rim colour on the way out.
    vec3 colour = mix(uPool, uRim, smoothstep(0.0, ${n(STAGE_GROUND.poolRadius)}, radius));

    // The contact shadow, in metres rather than in disc fractions, so the
    // tuning reads as what it is.
    vec2 metres = vPlane * ${n(STAGE_GROUND.radius)};
    metres.y = (metres.y - ${n(shadow.offsetZ)}) / ${n(shadow.stretchZ)};
    float distance = length(metres);
    float core = exp(-pow(distance / ${n(shadow.coreRadius)}, 2.0)) * ${n(shadow.coreStrength)};
    float spread = exp(-pow(distance / ${n(shadow.spreadRadius)}, 2.0)) * ${n(shadow.spreadStrength)};
    float dark = clamp((core + spread) * uStrength, 0.0, 1.0);
    if (uFooted > 0.5) dark = feet(vPlane * vec2(1.0, -1.0) * ${n(STAGE_GROUND.radius)});
    colour = mix(colour, uShadow, dark);

    // No edge: the disc runs out of alpha before it runs out of geometry.
    float ground = 1.0 - smoothstep(${n(STAGE_GROUND.fadeFrom)}, ${n(STAGE_GROUND.fadeTo)}, radius);
    gl_FragColor = vec4(roomateToSrgb(colour), max(ground * uPoolShown, dark) * uSettle);
  }
`;

export interface StudioGroundProps {
  /** How far into the stage's settle we are: the ground fades up with him. */
  readonly settle: { readonly current: number };
  /**
   * Whether to paint the lit floor as well as the shadow. The pool belongs
   * to the studio: on the title, where the flat itself is the backdrop, a
   * disc of violet light under him would be a puddle of paint on the rug.
   */
  readonly pool: boolean;
  /** One of the interface's two sets; left out, the character test's own. */
  readonly set?: StageSet | undefined;
  /** In a built place, where his feet are: each has a shadow of its own there. */
  readonly cues?: HallCues | undefined;
}

export function StudioGround({ settle, pool, set, cues }: StudioGroundProps): React.JSX.Element {
  const material = useMemo(() => {
    const look = set === undefined ? undefined : STAGE_SETS[set].ground;
    return new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uPool: { value: new Color(look?.pool ?? STAGE_GROUND.pool) },
        uRim: { value: new Color(look?.rim ?? STAGE_GROUND.rim) },
        uShadow: {
          value: new Color(cues === undefined ? (look?.shadow ?? shadow.colour) : contact.colour),
        },
        uStrength: { value: look?.strength ?? 1 },
        uFooted: { value: cues === undefined ? 0 : 1 },
        uFeet: { value: cues?.feet ?? [0, 1, 2, 3].map(() => new Vector3()) },
        uSettle: { value: 0 },
        uPoolShown: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      toneMapped: false,
    });
  }, [set, cues]);

  useFrame((state) => {
    const shown = material.uniforms['uSettle'];
    if (shown) shown.value = settle.current;
    const lit = material.uniforms['uPoolShown'];
    if (lit) lit.value = pool ? 1 : 0;
    /* His shadow goes with him: down with the lamp as he leaves, and none while nobody stands here. */
    if (shown && cues !== undefined && cues.landedAt === null) {
      const gone =
        cues.leavingAt === null
          ? 1
          : (state.clock.elapsedTime - cues.leavingAt) / STAGE_HOME.alive.dip.out;
      shown.value = cues.standing ? Math.max(0, 1 - gone) : 0;
    }
  });

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh material={material} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
      <circleGeometry args={[STAGE_GROUND.radius, 48]} />
    </mesh>
  );
}
