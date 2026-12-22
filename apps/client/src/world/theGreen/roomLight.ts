/**
 * Daylight, kept in its room. The sky's fill lights everything under it
 * alike, so an indoor wall would be as bright as the snow outside. A
 * surface that wears this knows the cafe's box: the sky reaches it less the
 * further it is from the glass, corners and the foot of a wall are darker,
 * and the roof is dim over the lamps. The sun and the lamps are untouched.
 */

import { Matrix4, type MeshStandardMaterial } from 'three';
import { GREEN_PLAN } from '@roomate/content';
import { house } from './greenPlan.ts';

const B = GREEN_PLAN.boathouse;

export function keepRoomLight<T extends MeshStandardMaterial>(material: T, name: string): T {
  const h = house();
  const into = new Matrix4().makeRotationY(h.turn).setPosition(h.at.x, B.floor, h.at.z).invert();
  const before = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    shader.uniforms['uRoomFrom'] = { value: into };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform mat4 uRoomFrom;\nvarying vec3 vRoomAt;',
      )
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvRoomAt = (uRoomFrom * modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRoomAt;')
      .replace(
        '#include <lights_fragment_end>',
        /* glsl */ `
        #include <lights_fragment_end>
        {
          float aside = ${(B.width / 2).toFixed(2)} - 0.2 - abs(vRoomAt.x);
          float along = min(-vRoomAt.z - 0.2, vRoomAt.z + ${B.depth.toFixed(2)} - 0.2);
          float wall = max(0.0, min(aside, along));
          float sky = mix(0.42, 0.72, exp(-wall * 0.55)) * mix(1.0, 0.45, smoothstep(2.4, 5.2, vRoomAt.y));
          float corner = 1.0 - 0.42 * exp(-max(0.0, max(aside, along) - wall) * 4.0) * exp(-wall * 4.0);
          float foot = 1.0 - 0.38 * exp(-max(0.0, vRoomAt.y) * 5.0) * exp(-wall * 4.5);
          float reaches = sky * corner * foot;
          reflectedLight.indirectDiffuse *= reaches;
          reflectedLight.indirectSpecular *= reaches;
        }`,
      );
  };
  material.customProgramCacheKey = () => `green-room-${name}`;
  return material;
}
