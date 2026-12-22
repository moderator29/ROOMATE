/**
 * A drink that behaves like one: clear, its surface flat to the world
 * however the bottle is tipped, falling as he drinks and rocking when he
 * moves it.
 *
 * The liquid is the whole inside of its vessel, cut off at a plane in the
 * fragment shader. Where the cut opens it, the far wall shows, painted as
 * the surface. The plane is put where it leaves the right share of the
 * inside below it: a spread of points through the vessel, carried into the
 * world, sorted by height. So a half-full bottle lying down is half full
 * along its side and not half as long.
 */

import {
  Color,
  DoubleSide,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Vector2,
  Vector3,
  Vector4,
  type Object3D,
} from 'three';
import { LIQUID } from '@roomate/content';

export interface LiquidLook {
  readonly colour: string;
  /** The surface, seen from above: a little lighter than the body of it. */
  readonly surface: string;
  readonly opacity: number;
}

const at = new Vector3();
const moved = new Vector3();
const place = new Vector3();

export interface Liquid {
  readonly mesh: Object3D;
  /** `level` 0 to 1 of the vessel, at `seconds` on whatever clock drives it. */
  fill(level: number, seconds: number): void;
}

/** `inside` is the vessel's own inner outline: height and radius, from its floor to its brim, metres. */
export function liquid(inside: readonly (readonly [number, number])[], look: LiquidLook): Liquid {
  const plane = { value: new Vector4(0, 1, 0, 0) };
  const top = { value: new Color(look.surface) };
  const material = new MeshStandardMaterial({
    color: look.colour,
    transparent: look.opacity < 1,
    opacity: look.opacity,
    roughness: LIQUID.roughness,
    side: DoubleSide,
    depthWrite: look.opacity >= 1,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms['roomatePlane'] = plane;
    shader.uniforms['roomateTop'] = top;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRoomateAt;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvRoomateAt = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vRoomateAt;\nuniform vec4 roomatePlane;\nuniform vec3 roomateTop;',
      )
      .replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nif (dot(roomatePlane.xyz, vRoomateAt) > roomatePlane.w) discard;',
      )
      .replace(
        '#include <opaque_fragment>',
        'if (!gl_FrontFacing) outgoingLight = roomateTop;\n#include <opaque_fragment>',
      );
  };
  material.customProgramCacheKey = () => 'roomate-liquid';
  const floor = inside[0] ?? [0, 0];
  const brim = inside[inside.length - 1] ?? floor;
  const mesh = new Mesh(
    new LatheGeometry(
      [[floor[0], 0] as const, ...inside, [brim[0], 0] as const].map(([y, r]) => new Vector2(r, y)),
      LIQUID.sides,
    ),
    material,
  );
  mesh.renderOrder = 1;

  /* Points spread evenly through the inside: rings of equal area at even heights, kept by width. */
  const points: number[] = [];
  const widest = Math.max(...inside.map(([, r]) => r));
  for (let i = 0; i < LIQUID.layers; i += 1) {
    const y = floor[0] + ((i + 0.5) / LIQUID.layers) * (brim[0] - floor[0]);
    let radius = widest;
    for (let j = 1; j < inside.length; j += 1) {
      const a = inside[j - 1];
      const b = inside[j];
      if (a !== undefined && b !== undefined && y >= a[0] && y <= b[0])
        radius = a[1] + ((b[1] - a[1]) * (y - a[0])) / Math.max(1e-6, b[0] - a[0]);
    }
    const here = Math.max(1, Math.round(LIQUID.perLayer * (radius / widest) ** 2));
    for (let j = 0; j < here; j += 1) {
      const r = radius * Math.sqrt((j + 0.5) / here);
      const turn = j * LIQUID.goldenAngle + i;
      points.push(r * Math.cos(turn), y, r * Math.sin(turn));
    }
  }
  const heights = new Float32Array(points.length / 3);

  /* How the surface leans (across, ahead), how fast that is changing, and what it last saw. */
  const lean = new Vector2();
  const going = new Vector2();
  const was = new Vector3();
  const speed = new Vector3();
  let clock = Number.NaN;
  return {
    mesh,
    fill: (level, seconds) => {
      mesh.visible = level > 0.01;
      const world = mesh.matrixWorld;
      place.setFromMatrixPosition(world);
      const step = seconds - clock;
      if (!(step > 0) || step > LIQUID.longestStep) {
        /* A clip starting, or a clock that jumped: it is still. */
        if (step !== 0) {
          lean.set(0, 0);
          going.set(0, 0);
          speed.set(0, 0, 0);
        }
      } else {
        moved.subVectors(place, was).divideScalar(step);
        at.subVectors(moved, speed).divideScalar(step).clampLength(0, LIQUID.hardest);
        speed.copy(moved);
        /* Pushed the way it is shoved, pulled back flat, and slowed: a few small steps, for steadiness. */
        const small = step / 4;
        for (let i = 0; i < 4; i += 1) {
          going.x += (at.x * LIQUID.push - lean.x * LIQUID.pull - going.x * LIQUID.slow) * small;
          going.y += (at.z * LIQUID.push - lean.y * LIQUID.pull - going.y * LIQUID.slow) * small;
          lean.addScaledVector(going, small);
        }
        lean.clampLength(0, LIQUID.steepest);
      }
      was.copy(place);
      clock = seconds;
      if (!mesh.visible) return;
      at.set(lean.x, 1, lean.y).normalize();
      const e = world.elements;
      for (let i = 0; i < heights.length; i += 1) {
        const x = points[i * 3] ?? 0;
        const y = points[i * 3 + 1] ?? 0;
        const z = points[i * 3 + 2] ?? 0;
        heights[i] =
          at.x * (e[0] * x + e[4] * y + e[8] * z + e[12]) +
          at.y * (e[1] * x + e[5] * y + e[9] * z + e[13]) +
          at.z * (e[2] * x + e[6] * y + e[10] * z + e[14]);
      }
      heights.sort();
      const share = Math.min(1, level) * (heights.length - 1);
      const under = heights[Math.floor(share)] ?? 0;
      const over = heights[Math.ceil(share)] ?? under;
      plane.value.set(at.x, at.y, at.z, under + (over - under) * (share % 1));
    },
  };
}
