/**
 * The backdrop the character test stands against.
 *
 * Before this the raccoon floated on a flat indigo panel: no centre of
 * light, no falloff, nothing behind him that said where he was. A real
 * product shot is taken against a sweep — a lit patch of background behind
 * the subject's head that fades off into the corners — and that is all this
 * is, painted in one clip-space quad with the same machinery the sky behind
 * the flat uses. No texture, no render target, one draw call.
 *
 * The quad fades out at the canvas edges rather than ending in a rectangle,
 * so it melts into the panel the canvas sits in.
 */

import { useEffect, useMemo } from 'react';
import { Color, ShaderMaterial } from 'three';
import { STAGE_BACKDROP, STAGE_PLACE, STAGE_SETS, type StageSet } from '@roomate/content';
import { SCREEN_QUAD_VERTEX, SRGB_OUT, glsl as n } from '../lighting/screenQuad.ts';

const FRAGMENT = /* glsl */ `
  uniform vec3 uCore;
  uniform vec3 uMid;
  uniform vec3 uEdge;
  uniform vec3 uWarm;
  uniform vec3 uPanel;
  uniform vec3 uDoor;
  uniform vec3 uFloor;
  uniform float uPlace;
  uniform float uAspect;
  varying vec2 vScreen;
  ${SRGB_OUT}

  void main() {
    // Distance from the centre of light, measured in canvas heights so the
    // sweep stays round on a phone and on a desktop alike.
    vec2 offset = vec2((vScreen.x - 0.5) * uAspect, vScreen.y - ${n(STAGE_BACKDROP.centreY)});
    float radius = length(offset);

    float core = 1.0 - smoothstep(0.0, ${n(STAGE_BACKDROP.coreRadius)}, radius);
    float wide = 1.0 - smoothstep(${n(STAGE_BACKDROP.coreRadius)}, ${n(STAGE_BACKDROP.falloff)}, radius);

    vec3 colour = mix(uEdge, uMid, wide);
    colour = mix(colour, uCore, core * core);
    // A little of the brand's gold in the very middle of the light, so the
    // sweep shares a pigment with the chain instead of reading as cold.
    colour = mix(colour, uWarm, core * core * core * ${n(STAGE_BACKDROP.warmth)});

    // A sense of place, on a set only: a doorway of light behind him and the
    // line where the wall meets the floor.
    vec2 room = vec2((vScreen.x - 0.5) * uAspect, vScreen.y);
    float outsideDoor = max(
      abs(room.x) - ${n(STAGE_PLACE.doorHalfWidth)},
      max(room.y - ${n(STAGE_PLACE.doorTop)}, ${n(STAGE_PLACE.floorLine)} - room.y)
    );
    float door = 1.0 - smoothstep(0.0, ${n(STAGE_PLACE.softness)}, outsideDoor);
    colour = mix(colour, uDoor, door * ${n(STAGE_PLACE.doorStrength)} * uPlace);
    float floorHere = 1.0 - smoothstep(
      ${n(STAGE_PLACE.floorLine)} - ${n(STAGE_PLACE.softness)} * 0.5,
      ${n(STAGE_PLACE.floorLine)},
      room.y
    );
    colour = mix(colour, uFloor, floorHere * uPlace);

    // Melt into the panel: the quad never shows its own corners.
    float feather = ${n(STAGE_BACKDROP.feather)};
    float fade = smoothstep(0.0, feather, vScreen.x) * smoothstep(0.0, feather, 1.0 - vScreen.x) *
                 smoothstep(0.0, feather, vScreen.y) * smoothstep(0.0, feather, 1.0 - vScreen.y);
    colour = mix(uPanel, colour, fade);

    gl_FragColor = vec4(roomateToSrgb(colour), 1.0);
  }
`;

export interface StudioSweepProps {
  /** Canvas width over height, so the centre of light stays round. */
  readonly aspect: number;
  /** One of the interface's two sets; left out, the character test's own. */
  readonly set?: StageSet | undefined;
}

export function StudioSweep({ aspect, set }: StudioSweepProps): React.JSX.Element {
  const { material, uniforms } = useMemo(() => {
    const look = set === undefined ? undefined : STAGE_SETS[set].sweep;
    const values = {
      uCore: { value: new Color(look?.core ?? STAGE_BACKDROP.core) },
      uMid: { value: new Color(look?.mid ?? STAGE_BACKDROP.mid) },
      uEdge: { value: new Color(look?.edge ?? STAGE_BACKDROP.edge) },
      uWarm: { value: new Color(look?.warm ?? STAGE_BACKDROP.warmColour) },
      uPanel: { value: new Color(look?.panel ?? STAGE_BACKDROP.panel) },
      uDoor: { value: new Color(set === undefined ? 0x000000 : STAGE_SETS[set].place.door) },
      uFloor: { value: new Color(set === undefined ? 0x000000 : STAGE_SETS[set].place.floor) },
      uPlace: { value: set === undefined ? 0 : 1 },
      uAspect: { value: 1 },
    };
    return {
      uniforms: values,
      material: new ShaderMaterial({
        vertexShader: SCREEN_QUAD_VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: values,
        // Opaque on purpose: three draws every transparent surface after
        // every opaque one, so a see-through backdrop would be painted over
        // the raccoon it is meant to stand behind.
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    };
  }, [set]);

  useEffect(() => {
    uniforms.uAspect.value = aspect;
  }, [uniforms, aspect]);

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh material={material} renderOrder={-2} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}
