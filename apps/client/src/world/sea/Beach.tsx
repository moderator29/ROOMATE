/**
 * The beach: sand that slopes under the water and flattens at the berm,
 * with grain and wind ripples, a dark wet band where the swash reaches and a
 * glossy film just behind the draining water, plus a few rocks.
 *
 * Matching `frames/video1-07.jpg`: pale warm sand up top, dark brown sand
 * where the water has been, a mirror-bright film as it drains. It is a lit,
 * shadowed `MeshStandardMaterial` with the shore's code patched in, so it
 * takes the scene's sun, shadows and fog like every other surface; the swash
 * clock is the ocean's own (`shoreGlsl.ts`), so the edges line up.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  IcosahedronGeometry,
  MeshStandardMaterial,
  Vector2,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { SEA_BEACH, SEA_SHORE } from '@roomate/content';
import { seaSkyAt } from './seaSkyState.ts';
import {
  SHORE_FUNCTIONS_GLSL,
  SHORE_UNIFORMS_GLSL,
  sandHeight,
  shoreDistance,
  shoreUniforms,
  type Shore,
} from './shoreGlsl.ts';
import { NOISE_GLSL, f } from './skyGlsl.ts';

export interface BeachProps {
  readonly hours: number;
  readonly shore: Shore;
  /** Metres of beach along the shore, centred on `shore.origin`. */
  readonly length?: number;
  /** Metres of sand landward of the waterline (defaults to `SEA_BEACH.landward`). */
  readonly landward?: number;
  /** World height of the still water. */
  readonly level?: number;
  /** A few rocks at the water's edge. */
  readonly rocks?: boolean;
  /** A coarser sand grid, for a phone's tier: about a quarter of the triangles. */
  readonly coarse?: boolean;
}

/** The sand as a grid laid along the shore and lifted to the beach's profile. */
function sandGeometry(
  shore: Shore,
  length: number,
  landward: number,
  coarse: boolean,
): BufferGeometry {
  const sea = new Vector2(shore.seaward[0], shore.seaward[1]).normalize();
  const along = new Vector2(-sea.y, sea.x);
  const across = Math.max(8, Math.round((landward + SEA_BEACH.seaward) / (coarse ? 2 : 1.2)));
  const lengthwise = Math.max(8, Math.round(length / (coarse ? 6 : 3)));
  const positions: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= across; j += 1) {
    const out = -landward + ((landward + SEA_BEACH.seaward) * j) / across;
    for (let i = 0; i <= lengthwise; i += 1) {
      const a = -length / 2 + (length * i) / lengthwise;
      const x = shore.origin[0] + along.x * a + sea.x * out;
      const z = shore.origin[1] + along.y * a + sea.y * out;
      // Soft low dunes up on the dry sand, none where the water works.
      const dune =
        Math.max(0, -out - 10) *
        0.012 *
        (Math.sin(a * 0.11) * 0.6 + Math.sin(a * 0.043 + 1.3) * 0.4);
      positions.push(x, sandHeight(shoreDistance(shore, x, z)) + dune, z);
    }
  }
  const row = lengthwise + 1;
  for (let j = 0; j < across; j += 1) {
    for (let i = 0; i < lengthwise; i += 1) {
      const a = j * row + i;
      /* Wound so the faces look up: rows run seaward, columns along the shore. */
      index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const SAND_VERTEX_HEAD = /* glsl */ `
  varying vec3 vSandWorld;
`;

const SAND_FRAGMENT_HEAD = /* glsl */ `
  ${SHORE_UNIFORMS_GLSL}
  uniform vec3 uDry;
  uniform vec3 uWet;
  uniform vec3 uFilm;
  varying vec3 vSandWorld;
  ${NOISE_GLSL}
  ${SHORE_FUNCTIONS_GLSL}
`;

const SAND_COLOUR = /* glsl */ `
  float sandS = roomateShoreS(vSandWorld.xz);
  float sandPhase = roomateSwashPhase();
  float sandEdge = -roomateSwashReach(sandPhase);
  float grain = roomateNoise(vSandWorld.xz * 9.0) * 0.6 + roomateNoise(vSandWorld.xz * 31.0) * 0.4;
  float patches = roomateNoise(vSandWorld.xz * 0.35);
  // Wet where the swash reaches at its highest, darker the nearer the sea.
  float reach = ${f(SEA_SHORE.swashReach)};
  float wet = smoothstep(-reach * 1.15, -reach * 0.7, sandS + (patches - 0.5) * 1.2);
  wet = max(wet, smoothstep(-0.2, 0.6, sandS));
  // The glossy film the backwash leaves just behind the draining edge.
  float behind = sandEdge - sandS;
  float draining = step(${f(SEA_SHORE.runUpShare)}, sandPhase);
  float film = behind > 0.0 ? exp(-behind / ${f(SEA_SHORE.filmLength)}) * draining : 0.0;
  film = max(film, smoothstep(0.0, 1.0, sandS - sandEdge) * 0.9);
  vec3 sand = mix(uDry, uWet, wet);
  sand = mix(sand, uFilm, film * 0.7);
  sand *= 0.9 + grain * ${f(SEA_BEACH.grainStrength)} * (1.0 - wet * 0.5);
  diffuseColor.rgb = sand;
`;

const SAND_ROUGHNESS = /* glsl */ `
  roughnessFactor = mix(roughnessFactor, 0.62, wet * 0.6);
  roughnessFactor = mix(roughnessFactor, 0.16, film);
`;

const SAND_NORMAL = /* glsl */ `
  {
    // Wind ripples across the dry sand, washed flat where the water works.
    float along = roomateAlong(vSandWorld.xz);
    float warp = roomateNoise(vSandWorld.xz * 0.25) * 6.0;
    float phaseR = (sandS + warp) / ${f(SEA_BEACH.rippleWavelength)} + sin(along * 0.07) * 2.0;
    // Faded out with distance: past a few tens of metres the ripples are
    // finer than a pixel and only alias into stripes.
    float rippleNear = 1.0 - smoothstep(12.0, 45.0, length(cameraPosition - vSandWorld));
    float slope = cos(phaseR * 6.2831853) * ${f(SEA_BEACH.rippleStrength)} * (1.0 - wet * 0.85) * rippleNear;
    vec2 g = vec2(roomateNoise(vSandWorld.xz * 23.0) - 0.5, roomateNoise(vSandWorld.zx * 23.0) - 0.5);
    vec3 bump = vec3(uSeaward.x * slope + g.x * 0.25, 0.0, uSeaward.y * slope + g.y * 0.25);
    normal = normalize(normal + (viewMatrix * vec4(bump, 0.0)).xyz * (1.0 - film * 0.8));
  }
`;

function sandMaterial(shore: Shore): {
  material: MeshStandardMaterial;
  time: { value: number };
} {
  const time = { value: 0 };
  const material = new MeshStandardMaterial({ roughness: 0.94, metalness: 0 });
  const uniforms = {
    ...shoreUniforms(shore),
    uTime: time,
    uDry: { value: new Color(SEA_BEACH.dry) },
    uWet: { value: new Color(SEA_BEACH.wet) },
    uFilm: { value: new Color(SEA_BEACH.film) },
  };
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${SAND_VERTEX_HEAD}`)
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvSandWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SAND_FRAGMENT_HEAD}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${SAND_COLOUR}`)
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>\n${SAND_ROUGHNESS}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>\n${SAND_NORMAL}`,
      );
  };
  material.customProgramCacheKey = () => 'roomate-sand';
  return { material, time };
}

/** Rocks: a few lumpy stones, the same every time. */
function rockGeometry(seed: number): IcosahedronGeometry {
  const geometry = new IcosahedronGeometry(1, 2);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const n =
      1 +
      0.18 * Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 + seed * 1.7) +
      0.1 * Math.sin(y * 5.3 + seed * 0.3);
    position.setXYZ(i, x * n * 1.3, y * n * 0.62, z * n);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const ROCKS: readonly { along: number; out: number; size: number; turn: number }[] = [
  { along: -38, out: -1.5, size: 1.4, turn: 0.4 },
  { along: -34, out: 1.2, size: 0.8, turn: 1.9 },
  { along: -31.5, out: -0.6, size: 0.5, turn: 2.6 },
  { along: 46, out: 3.5, size: 1.9, turn: 0.9 },
  { along: 49.5, out: 2.0, size: 0.7, turn: 2.2 },
];

export function Beach({
  hours,
  shore,
  length = 300,
  landward = SEA_BEACH.landward,
  level = 0,
  rocks = true,
  coarse = false,
}: BeachProps): React.JSX.Element {
  const geometry = useMemo(
    () => sandGeometry(shore, length, landward, coarse),
    [shore, length, landward, coarse],
  );
  const { material, time } = useMemo(() => sandMaterial(shore), [shore]);
  const rockGeometries = useMemo(() => ROCKS.map((_, i) => rockGeometry(i * 3.7 + 1)), []);
  const rockMaterial = useMemo(
    () => new MeshStandardMaterial({ color: '#5e5650', roughness: 0.86, flatShading: false }),
    [],
  );

  // The rocks take the hour's grade a little, so they never glow at night.
  useEffect(() => {
    const sky = seaSkyAt(hours);
    rockMaterial.color.set('#5e5650').lerp(sky.fillGround, 0.25);
  }, [hours, rockMaterial]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(
    () => () => {
      rockGeometries.forEach((g) => g.dispose());
      rockMaterial.dispose();
    },
    [rockGeometries, rockMaterial],
  );

  useFrame(({ clock }) => {
    time.value = clock.elapsedTime;
  });

  const sea = new Vector2(shore.seaward[0], shore.seaward[1]).normalize();
  const along = new Vector2(-sea.y, sea.x);

  return (
    <group position={[0, level, 0]}>
      <mesh geometry={geometry} material={material} receiveShadow />
      {rocks
        ? ROCKS.filter((r) => Math.abs(r.along) < length / 2).map((rock, i) => {
            const x = shore.origin[0] + along.x * rock.along + sea.x * rock.out;
            const z = shore.origin[1] + along.y * rock.along + sea.y * rock.out;
            const y = sandHeight(shoreDistance(shore, x, z)) + rock.size * 0.25;
            const g = rockGeometries[i];
            return g ? (
              <mesh
                key={`${rock.along}`}
                geometry={g}
                material={rockMaterial}
                position={[x, y, z]}
                rotation={[0, rock.turn, 0]}
                scale={rock.size}
                castShadow
                receiveShadow
              />
            ) : null;
          })
        : null}
    </group>
  );
}
