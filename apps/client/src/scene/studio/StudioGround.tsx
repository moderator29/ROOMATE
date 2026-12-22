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
import { Color, DoubleSide, ShaderMaterial } from 'three';
import { STAGE_GROUND, STAGE_SETS, type StageSet } from '@roomate/content';
import { SRGB_OUT, glsl as n } from '../lighting/screenQuad.ts';

const { shadow } = STAGE_GROUND;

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
  varying vec2 vPlane;
  ${SRGB_OUT}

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
  /** A built place's own shadow under him: its colour and how dark it goes. */
  readonly shadow?: { readonly colour: string; readonly strength: number } | undefined;
}

export function StudioGround({
  settle,
  pool,
  set,
  shadow: under,
}: StudioGroundProps): React.JSX.Element {
  const material = useMemo(() => {
    const look = set === undefined ? undefined : STAGE_SETS[set].ground;
    return new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uPool: { value: new Color(look?.pool ?? STAGE_GROUND.pool) },
        uRim: { value: new Color(look?.rim ?? STAGE_GROUND.rim) },
        uShadow: { value: new Color(under?.colour ?? look?.shadow ?? shadow.colour) },
        uStrength: { value: under?.strength ?? look?.strength ?? 1 },
        uSettle: { value: 0 },
        uPoolShown: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      toneMapped: false,
    });
  }, [set, under]);

  useFrame(() => {
    const shown = material.uniforms['uSettle'];
    if (shown) shown.value = settle.current;
    const lit = material.uniforms['uPoolShown'];
    if (lit) lit.value = pool ? 1 : 0;
  });

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh material={material} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
      <circleGeometry args={[STAGE_GROUND.radius, 48]} />
    </mesh>
  );
}
