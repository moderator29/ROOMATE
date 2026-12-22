/**
 * The one material of the moving-in set.
 *
 * Every surface of the set shares one lighting function, written for the set:
 * the landing's lamp through the doorway (with the real shadow of him, the
 * boxes and the wall itself), the hall's own evening blue, and a soft fill
 * from beside the lens. It is kept apart from the scene's lights on purpose:
 * those are measured against the cast's approved sheets, and the set must
 * neither change them nor be washed out by them.
 *
 * What a surface is made of is a define, so boards, card and plaster are one
 * shader with a different first paragraph.
 */

import { Color, ShaderMaterial, UniformsLib, UniformsUtils, type Texture } from 'three';
import { STAGE_HOME } from '@roomate/content';
import { SRGB_OUT, glsl as n } from '../lighting/screenQuad.ts';

const { door, floor, hall, landing, light, wall } = STAGE_HOME;

const vec = (v: readonly number[]): string => `vec3(${v.map(n).join(', ')})`;
/** A hex colour as the linear light the shader works in. */
const lit = (hex: string, by = 1): string => {
  const colour = new Color(hex);
  return vec([colour.r * by, colour.g * by, colour.b * by]);
};

const VERTEX = /* glsl */ `
  #include <common>
  #include <shadowmap_pars_vertex>
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vOwnFacing;
  varying vec2 vPaper;
  void main() {
    #include <beginnormal_vertex>
    #include <defaultnormal_vertex>
    #include <begin_vertex>
    #include <project_vertex>
    #include <worldpos_vertex>
    #include <shadowmap_vertex>
    vAt = (modelMatrix * vec4(position, 1.0)).xyz;
    vFacing = normalize(mat3(modelMatrix) * normal);
    vOwnFacing = normal;
    vPaper = uv;
  }
`;

const LIGHT = /* glsl */ `
  // How much of the lamp the open doorway lets through to here.
  vec3 roomLight(vec3 facing, out float direct) {
    if (vAt.z < ${n(wall.z - wall.thick)}) {
      // The landing: its own globe, close and warm, going to brown in the corners.
      vec3 to = ${vec(landing.lamp)} - vAt;
      float far = length(to);
      float on = max(0.0, (dot(facing, to / far) + 0.35) / 1.35) / (0.45 + far * far * 0.42);
      direct = 0.0;
      return ${lit(landing.glow)} * (${n(landing.ambient)} + ${n(landing.strength)} * on);
    }
    vec3 to = ${vec(light.from)} - vAt;
    float far = length(to);
    direct = max(0.0, dot(facing, to / far)) * getShadowMask() * smoothstep(9.5, 3.2, far);
    vec3 own = mix(${lit(hall.ground)}, ${lit(hall.sky)}, facing.y * 0.5 + 0.5) * ${n(hall.ambient)};
    float fill = max(0.0, dot(facing, normalize(${vec(hall.fillFrom)})));
    // The evening closes in away from him.
    float round = 1.0 - smoothstep(1.7, 5.0, length(vAt.xz - vec2(0.2, -0.2))) * 0.72;
    // Light off the lit boards, onto whatever stands by the door.
    vec3 off = vAt - ${vec([door.x - 0.35, 0.1, -0.75])};
    float bounce = exp(-dot(off, off) * 0.75);
    return (own + ${lit(hall.fill)} * fill * ${n(hall.fillStrength)}) * round
      + ${lit(light.colour)} * (direct * ${n(light.onSet)} + bounce * 0.34);
  }
`;

/** What each surface is made of. Each sets `colour`, and may bend `facing`. */
const MADE_OF = /* glsl */ `
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
`;

const SURFACE = {
  plain: '',
  /** Oak boards running from the door towards the player. */
  boards: /* glsl */ `
    float row = floor(vAt.x / ${n(floor.plank)});
    float along = vAt.z / ${n(floor.board)} + hash(vec2(row, 3.0));
    float board = floor(along);
    float grain = noise(vec2(vAt.x * 95.0 + hash(vec2(board, row)) * 40.0, vAt.z * 3.2));
    float figure = noise(vec2(vAt.x * 22.0 + board * 7.0, vAt.z * 1.1 + row));
    colour = mix(${lit(floor.dark)}, ${lit(floor.light)}, 0.2 + 0.6 * hash(vec2(row, board)) + 0.3 * (figure - 0.5));
    colour *= 0.82 + 0.3 * grain;
    float across = abs(fract(vAt.x / ${n(floor.plank)}) - 0.5);
    float end = abs(fract(along) - 0.5);
    float seam = max(smoothstep(0.465, 0.5, across), smoothstep(0.4965, 0.5, end));
    colour *= 1.0 - seam * 0.62;
    shine = ${n(floor.shine)} * (0.55 + 0.45 * grain) * (1.0 - seam);
  `,
  /** The hall's wall: panelled to the dado rail, plain above it. */
  panelled: /* glsl */ `
    if (vFacing.z > 0.5) {
      float below = 1.0 - step(${n(wall.dado)}, vAt.y);
      vec2 cell = vec2(fract(vAt.x / ${n(wall.panel)} + 0.1), (vAt.y - 0.24) / ${n(wall.dado - 0.4)});
      vec2 edge = vec2(0.5) - abs(cell - vec2(0.5));
      edge *= vec2(${n(wall.panel)}, ${n(wall.dado - 0.4)});
      float inset = min(edge.x, edge.y) - 0.055;
      // The moulding round each panel catches the light on one side and loses it on the other.
      float ridge = below * (1.0 - smoothstep(0.006, 0.02, abs(inset)));
      vec2 way = edge.x < edge.y ? vec2(cell.x < 0.5 ? -1.0 : 1.0, 0.0) : vec2(0.0, cell.y < 0.5 ? -1.0 : 1.0);
      colour *= 1.0 + ridge * (way.x * 0.55 + way.y * 0.4 + 0.25);
      colour *= mix(1.0, 0.86, below * step(0.0, inset));
      float rail = 1.0 - smoothstep(0.014, 0.024, abs(vAt.y - ${n(wall.dado)}));
      colour *= 1.0 + rail * 0.8;
      colour *= 1.0 - 0.4 * smoothstep(0.05, 0.0, ${n(wall.dado - 0.02)} - vAt.y) * below * (1.0 - rail);
      colour *= 0.96 + 0.08 * noise(vAt.xy * 60.0);
      // The room goes up into the dark.
      colour *= 1.0 - 0.5 * smoothstep(1.0, 2.7, vAt.y);
    }
  `,
  /** A moving box: board, a taped seam over the top and down each end. */
  card: /* glsl */ `
    colour *= 0.93 + 0.1 * noise(vPaper * vec2(9.0, 160.0));
    bool ends = abs(vOwnFacing.z) > 0.5;
    bool top = vOwnFacing.y > 0.5;
    float mid = abs((ends ? vPaper.x : vPaper.y) - 0.5);
    float seam = top ? 1.0 - smoothstep(0.0, 0.008, mid) : 0.0;
    colour *= 1.0 - seam * 0.6;
    float tape = (1.0 - step(0.075, mid)) * (top ? 1.0 : ends ? step(0.72 + 0.012 * sin(vPaper.x * 260.0), vPaper.y) : 0.0);
    colour = mix(colour, uSecond, tape * 0.82);
    shine = tape * 0.12;
    // Handled corners, and the dark where it meets what it stands on.
    vec2 rub = vec2(0.5) - abs(vPaper - vec2(0.5));
    colour *= 0.86 + 0.14 * smoothstep(0.0, 0.05, min(rub.x, rub.y));
    colour *= top ? 1.0 : 0.72 + 0.28 * smoothstep(0.0, 0.3, vPaper.y);
    #ifdef HAS_WORDS
      if (vOwnFacing.z > 0.5) colour = mix(colour, uThird, texture2D(uWords, vPaper).r * 0.86);
    #endif
  `,
  /** Heavy cloth: a weave, and the light dying in the folds. */
  cloth: /* glsl */ `
    colour *= 0.9 + 0.2 * noise(vAt.xy * 420.0);
    colour *= 0.5 + 0.5 * smoothstep(0.15, 0.9, abs(facing.z));
  `,
  /** The doormat: coir, a dark border, and the house rule. */
  coir: /* glsl */ `
    colour *= 0.62 + 0.7 * noise(vPaper * vec2(230.0, 130.0));
    vec2 rub = (vec2(0.5) - abs(vPaper - vec2(0.5))) * vec2(${n(STAGE_HOME.mat.size[0])}, ${n(STAGE_HOME.mat.size[1])});
    float border = step(min(rub.x, rub.y), 0.034);
    colour = mix(colour, uSecond, border * 0.85);
    #ifdef HAS_WORDS
      colour = mix(colour, uSecond, texture2D(uWords, vPaper).r * 0.9);
    #endif
  `,
  /** One of our models, with the texture it was made with. */
  mapped: /* glsl */ `
    vec4 baked = texture2D(uMap, vPaper);
    if (baked.a < 0.5) discard;
    colour *= baked.rgb;
  `,
} as const;

export type SetSurface = keyof typeof SURFACE;

const fragment = (surface: SetSurface): string => /* glsl */ `
  #include <common>
  #include <packing>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  uniform vec3 uBase;
  uniform vec3 uSecond;
  uniform vec3 uThird;
  uniform sampler2D uWords;
  uniform sampler2D uMap;
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vOwnFacing;
  varying vec2 vPaper;
  ${SRGB_OUT}
  ${MADE_OF}
  ${LIGHT}

  void main() {
    vec3 facing = normalize(vFacing) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 colour = uBase;
    float shine = 0.0;
    ${SURFACE[surface]}
    float direct;
    colour *= roomLight(facing, direct);
    // The lamp in a polished surface, seen from the lens.
    vec3 half_ = normalize(normalize(${vec(light.from)} - vAt) + normalize(cameraPosition - vAt));
    colour += ${lit(light.colour)} * pow(max(0.0, dot(facing, half_)), 26.0) * step(0.001, direct) * getShadowMask() * shine;
    // Bright light rolls off to white gold; it never clips to a flat patch.
    colour = 1.0 - exp(-colour * 1.35);
    gl_FragColor = vec4(roomateToSrgb(colour), 1.0);
  }
`;

export interface SetMaterialOptions {
  readonly surface?: SetSurface;
  readonly colour?: string | Color;
  /** Tape, a mat's border. */
  readonly second?: string;
  /** The marker pen. */
  readonly third?: string;
  /** White words on black, laid over the front. */
  readonly words?: Texture | null;
  readonly map?: Texture | null;
}

export function setMaterial({
  surface = 'plain',
  colour = '#ffffff',
  second = '#000000',
  third = '#000000',
  words = null,
  map = null,
}: SetMaterialOptions): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: fragment(surface),
    defines: words === null ? {} : { HAS_WORDS: '' },
    lights: true,
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.lights),
      uBase: { value: new Color(colour) },
      uSecond: { value: new Color(second) },
      uThird: { value: new Color(third) },
      uWords: { value: words },
      uMap: { value: map },
    },
  });
}
