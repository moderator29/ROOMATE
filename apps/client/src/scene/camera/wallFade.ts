/**
 * Near walls fade, they are never cut to stubs (VISUAL-REBOOT §2.1).
 *
 * The indoor camera stands inside the room, low, looking across it. The
 * walls it stands beside, and any wall between it and the raccoon, would
 * fill the frame. Rather than drop every near wall to a lip (the old cut),
 * the part of a wall that is nearer the camera than the raccoon is screened
 * away with an ordered dither, harder the nearer it is. The walls behind
 * him and either side of the room stay whole, with their tops and the
 * ceiling over them.
 *
 * One set of uniforms is shared by every wall material, so a wall that
 * fades costs no draw call of its own. The test is spatial, so walls need
 * no ids. `wallFadeAt` is the same test in TypeScript, for the tests.
 */

import { Vector3, Vector4, type Material, type WebGLProgramParametersWithUniforms } from 'three';
import { CAMERA_INDOOR } from '@roomate/content';

type Vec3 = readonly [number, number, number];
/** The room he is in, on the plan: `[west, east, north, south]` lines of its walls. */
export type FadeRoom = readonly [number, number, number, number];

/** Nobody has said which room: no wall is spared. */
export const NO_ROOM: FadeRoom = [-1e6, 1e6, -1e6, 1e6];
/** How far into the room from a wall's own line its face, its trim and what hangs on it reach. */
const WALL_REACH = 0.3;
/** Where two walls meet, how much of the corner goes with a wall that is taken away: its own thickness. */
export const WALL_CORNER = 0.16;

/** The shared uniforms, written each frame by `WallFade`. */
export const wallFadeUniforms = {
  uFadeEye: { value: new Vector3() },
  uFadeFocus: { value: new Vector3() },
  /** 0 is off (every wall whole), 1 is the full fade; eased by `WallFade`. */
  uFadeStrength: { value: 0 },
  uFadeMargin: { value: CAMERA_INDOOR.fadeMargin },
  uFadeSoft: { value: CAMERA_INDOOR.fadeSoftness },
  uFadeMost: { value: CAMERA_INDOOR.fadeMost },
  /** `FadeRoom`, set by a home that knows its rooms. */
  uFadeRoom: { value: new Vector4(...NO_ROOM) },
};

/**
 * Whether a point is on a wall of his own room that the lens stands inside
 * of. Such a wall can be nearer the lens than he is, along his side, and is
 * never between the two of them: taken away it left the street showing past
 * a ragged edge wherever he stood against an outside wall.
 */
export function wallSpared(point: Vec3, eye: Vec3, room: FadeRoom): boolean {
  const [west, east, north, south] = room;
  /* The corner of a wall the lens is outside of goes with the rest of that wall. */
  const taken =
    (point[0] < west + WALL_CORNER && eye[0] < west) ||
    (point[0] > east - WALL_CORNER && eye[0] > east) ||
    (point[2] < north + WALL_CORNER && eye[2] < north) ||
    (point[2] > south - WALL_CORNER && eye[2] > south);
  if (taken) return false;
  return (
    (point[0] < west + WALL_REACH && eye[0] > west + WALL_REACH) ||
    (point[0] > east - WALL_REACH && eye[0] < east - WALL_REACH) ||
    (point[2] < north + WALL_REACH && eye[2] > north + WALL_REACH) ||
    (point[2] > south - WALL_REACH && eye[2] < south - WALL_REACH)
  );
}

/**
 * How faded a point on a wall is, 0 (whole) to `fadeMost`: how far it sits
 * on the camera's side of the raccoon, measured flat along the camera's
 * line of sight, starting a margin in front of him.
 */
export function wallFadeAt(
  point: Vec3,
  eye: Vec3,
  focus: Vec3,
  strength = 1,
  { fadeMargin, fadeSoftness, fadeMost } = CAMERA_INDOOR,
  room: FadeRoom = NO_ROOM,
): number {
  if (wallSpared(point, eye, room)) return 0;
  const dx = focus[0] - eye[0];
  const dz = focus[2] - eye[2];
  const span = Math.hypot(dx, dz);
  if (span < 1e-3) return 0;
  /* How far in front of the raccoon, toward the camera, the point is. */
  const before = ((focus[0] - point[0]) * dx + (focus[2] - point[2]) * dz) / span;
  const t = Math.min(1, Math.max(0, (before - fadeMargin) / Math.max(fadeSoftness, 1e-3)));
  return t * t * (3 - 2 * t) * fadeMost * strength;
}

const VARYING = 'vWallFadeWorld';

/* 4x4 Bayer threshold: an even screen of dots that reads as a deliberate see-through. */
const FRAGMENT_HEAD = /* glsl */ `
varying vec3 ${VARYING};
uniform vec3 uFadeEye;
uniform vec3 uFadeFocus;
uniform float uFadeStrength;
uniform float uFadeMargin;
uniform float uFadeSoft;
uniform float uFadeMost;
uniform vec4 uFadeRoom;
float wallFadeBayer(vec2 p) {
  ivec2 q = ivec2(mod(p, 4.0));
  int i = q.x + q.y * 4;
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[i]) + 0.5) / 16.0;
}
`;

const FRAGMENT_BODY = /* glsl */ `
if (uFadeStrength > 0.0) {
  vec2 fadeLine = uFadeFocus.xz - uFadeEye.xz;
  float fadeSpan = length(fadeLine);
  vec2 fadeAt = ${VARYING}.xz;
  const float fadeReach = ${WALL_REACH.toFixed(3)};
  bool fadeSpared =
    (fadeAt.x < uFadeRoom.x + fadeReach && uFadeEye.x > uFadeRoom.x + fadeReach) ||
    (fadeAt.x > uFadeRoom.y - fadeReach && uFadeEye.x < uFadeRoom.y - fadeReach) ||
    (fadeAt.y < uFadeRoom.z + fadeReach && uFadeEye.z > uFadeRoom.z + fadeReach) ||
    (fadeAt.y > uFadeRoom.w - fadeReach && uFadeEye.z < uFadeRoom.w - fadeReach);
  const float fadeCorner = ${WALL_CORNER.toFixed(3)};
  bool fadeTaken =
    (fadeAt.x < uFadeRoom.x + fadeCorner && uFadeEye.x < uFadeRoom.x) ||
    (fadeAt.x > uFadeRoom.y - fadeCorner && uFadeEye.x > uFadeRoom.y) ||
    (fadeAt.y < uFadeRoom.z + fadeCorner && uFadeEye.z < uFadeRoom.z) ||
    (fadeAt.y > uFadeRoom.w - fadeCorner && uFadeEye.z > uFadeRoom.w);
  if (fadeSpan > 0.001 && (fadeTaken || !fadeSpared)) {
    float before = dot(uFadeFocus.xz - ${VARYING}.xz, fadeLine) / fadeSpan;
    float fade = smoothstep(0.0, 1.0, clamp((before - uFadeMargin) / max(uFadeSoft, 0.001), 0.0, 1.0));
    if (fade * uFadeMost * uFadeStrength > wallFadeBayer(gl_FragCoord.xy)) discard;
  }
}
`;

function patch(shader: WebGLProgramParametersWithUniforms): void {
  for (const [name, uniform] of Object.entries(wallFadeUniforms)) shader.uniforms[name] = uniform;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\nvarying vec3 ${VARYING};`)
    .replace(
      '#include <project_vertex>',
      `#include <project_vertex>
       vec4 wallFadePos = vec4(transformed, 1.0);
       #ifdef USE_INSTANCING
         wallFadePos = instanceMatrix * wallFadePos;
       #endif
       ${VARYING} = (modelMatrix * wallFadePos).xyz;`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`)
    .replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>\n${FRAGMENT_BODY}`,
    );
}

/**
 * Makes a wall material fade near the indoor camera. It chains onto any
 * patch the material already has (the cutaway tube), and keys its program
 * apart so a wall and a prop that share a material type never share a
 * shader. Call it once per material, after the material's other patches.
 */
export function fadeNearCamera(material: Material): void {
  const before = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    patch(shader);
  };
  material.customProgramCacheKey = () => `${key()}+wall-fade`;
}
