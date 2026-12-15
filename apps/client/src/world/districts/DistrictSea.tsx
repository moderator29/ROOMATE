/**
 * Open water for a district: the sea off the tram town, a still lake at the
 * resort. One plane, one draw call, and a physically based material, so it
 * reflects the same sky environment as every pane of glass in the place and
 * the low sun lays its own glitter path across it from the key light.
 *
 * Two layers of the CPU-made ripple normals (`../sea/detailNormals.ts`)
 * scroll against each other at different scales, so the surface never
 * shows one repeating tile. The colour deepens with distance from the shore
 * (turquoise near the wall, deep blue offshore, as in the founder's
 * coastal frames), and a lake sets `calm` to flatten the ripples into a
 * near-mirror.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Color,
  MeshStandardMaterial,
  PlaneGeometry,
  Vector2,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { makeDetailNormals } from '../sea/detailNormals.ts';

export interface DistrictSeaProps {
  /** The water's edge: a line along x at this z. */
  readonly shoreZ: number;
  /** Which way along z the open water lies. */
  readonly seaward: -1 | 1;
  readonly level: number;
  /** Metres along x the water spans, centred on `centreX`. */
  readonly length?: number;
  readonly centreX?: number;
  /** Metres out from the shore. */
  readonly reach?: number;
  readonly shallow?: string;
  readonly deep?: string;
  /** 0 choppy sea, 1 a still lake. */
  readonly calm?: number;
}

const PARS = /* glsl */ `
uniform vec2 uSeaDrift;
uniform float uSeaShoreZ;
uniform float uSeaSeaward;
uniform vec3 uSeaShallow;
uniform vec3 uSeaDeep;
varying vec3 vSeaWorld;
`;

export function DistrictSea({
  shoreZ,
  seaward,
  level,
  length = 6000,
  centreX = 0,
  reach = 4000,
  shallow = '#2f8f9c',
  deep = '#123f63',
  calm = 0,
}: DistrictSeaProps): React.JSX.Element {
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(length, reach, 1, 1);
    plane.rotateX(-Math.PI / 2);
    plane.translate(centreX, level, shoreZ + (seaward * reach) / 2);
    return plane;
  }, [length, reach, centreX, level, shoreZ, seaward]);

  const drift = useMemo(() => ({ value: new Vector2() }), []);
  const material = useMemo(() => {
    const normals = makeDetailNormals(256);
    const m = new MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.11,
      metalness: 0,
      normalMap: normals,
      normalScale: new Vector2(0.55 * (1 - calm * 0.8), 0.55 * (1 - calm * 0.8)),
      envMapIntensity: 1.15,
    });
    const shoreZU = { value: shoreZ };
    const seawardU = { value: seaward };
    const shallowU = { value: new Color(shallow) };
    const deepU = { value: new Color(deep) };
    m.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
      shader.uniforms['uSeaDrift'] = drift;
      shader.uniforms['uSeaShoreZ'] = shoreZU;
      shader.uniforms['uSeaSeaward'] = seawardU;
      shader.uniforms['uSeaShallow'] = shallowU;
      shader.uniforms['uSeaDeep'] = deepU;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${PARS}`)
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvSeaWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${PARS}`)
        .replace(
          '#include <map_fragment>',
          /* glsl */ `
          {
            float out_ = max(0.0, (vSeaWorld.z - uSeaShoreZ) * uSeaSeaward);
            float t = 1.0 - exp(-out_ / 70.0);
            diffuseColor.rgb = mix(uSeaShallow, uSeaDeep, t);
          }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
          {
            vec2 p = vSeaWorld.xz;
            vec3 a = texture2D(normalMap, p * 0.055 + uSeaDrift).xyz * 2.0 - 1.0;
            vec3 b = texture2D(normalMap, p * 0.013 - uSeaDrift * 0.6 + 0.37).xyz * 2.0 - 1.0;
            vec3 c = texture2D(normalMap, p * 0.21 + uSeaDrift * 1.7).xyz * 2.0 - 1.0;
            vec3 d = texture2D(normalMap, p * 0.0031 + uSeaDrift * 0.2 + 0.71).xyz * 2.0 - 1.0;
            vec3 n = normalize(vec3((a.xy * 0.8 + b.xy * 1.2 + c.xy * 0.3 + d.xy * 0.35) * normalScale, 1.0));
            float far_ = length(vSeaWorld.xz - cameraPosition.xz);
            n.xy *= 1.0 / (1.0 + far_ / 500.0);
            normal = normalize(tbn * n);
          }`,
        );
    };
    m.customProgramCacheKey = () => 'district-sea';
    return m;
  }, [calm, deep, drift, seaward, shallow, shoreZ]);

  useEffect(
    () => () => {
      material.normalMap?.dispose();
      material.dispose();
      geometry.dispose();
    },
    [material, geometry],
  );

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.1) * (1 - calm * 0.85);
    drift.value.x += step * 0.011;
    drift.value.y += step * 0.007;
  });

  return <mesh geometry={geometry} material={material} receiveShadow />;
}
