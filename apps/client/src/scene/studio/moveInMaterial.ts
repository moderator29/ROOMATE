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

import {
  Color,
  DoubleSide,
  FrontSide,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
  type Texture,
} from 'three';
import { STAGE_HOME } from '@roomate/content';
import { SRGB_OUT, glsl as n } from '../lighting/screenQuad.ts';

const { door, floor, hall, landing, light, skirting, wall } = STAGE_HOME;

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

/** How far up the landing's lamp is, 0 to 1: one number, shared by every surface of the set. */
export const lampLevel = { value: 1 };
/** The stage's clock, for whoever goes up the stairs. */
export const setClock = { value: 0 };

const { passer } = STAGE_HOME.alive;

const LIGHT = /* glsl */ `
  uniform float uLamp;
  uniform float uClock;

  /*
   * How much of the lamp gets here past the wall, the boxes and him. An edge
   * is crisp at the thing that throws it and opens out with distance: from
   * the doorway for the shape of the light, from his feet for his shadow.
   * Fourteen soft taps, so the open edge is smooth and not speckled.
   */
  float lampThrough() {
    #if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_SPOT_LIGHT_SHADOWS > 0
      vec3 at = vSpotLightCoord[0].xyz / vSpotLightCoord[0].w;
      at.z += spotLightShadows[0].shadowBias;
      if (at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0 || at.z > 1.0) return 1.0;
      float away = clamp(min(vAt.z - (${n(wall.z)}), length(vAt.xz) - 0.2), 0.0, 1.6);
      float reach = (${n(light.edge)} + away * ${n(light.edgePerMetre)}) / ${n(light.shadowMap)};
      float turn = interleavedGradientNoise(gl_FragCoord.xy) * PI2;
      float open = 0.0;
      for (int i = 0; i < 14; i ++) {
        float out_ = sqrt((float(i) + 0.5) / 14.0) * reach;
        float round = float(i) * 2.399963 + turn;
        open += texture(spotShadowMap[0], vec3(at.xy + vec2(cos(round), sin(round)) * out_, at.z));
      }
      return open / 14.0;
    #else
      return getShadowMask();
    #endif
  }

  /** Somebody on the stairs: a round head, two ears and a back, gone in a few seconds. */
  float passing() {
    float into = mod(uClock - ${n(passer.first)}, ${n(passer.every)}) / ${n(passer.for)};
    if (uClock < ${n(passer.first)} || into > 1.0 || vAt.z > -3.0) return 0.0;
    vec2 at = vec2(vAt.x + vAt.z * 0.12, vAt.y) - vec2(mix(0.9, 2.1, into), mix(1.0, 2.5, into) + 0.02 * sin(into * 40.0));
    float head = length(at * vec2(1.0, 1.12)) - 0.2;
    float ears = min(length(at - vec2(-0.14, 0.19)), length(at - vec2(0.14, 0.19))) - 0.07;
    float back = length((at - vec2(0.0, -0.5)) * vec2(1.0, 0.62)) - 0.24;
    return (1.0 - smoothstep(-0.02, 0.09, min(min(head, ears), back))) * smoothstep(0.0, 0.15, into) * smoothstep(1.0, 0.8, into);
  }

  // The light that falls on a surface facing this way, here.
  vec3 roomLight(vec3 facing, out float direct) {
    if (vAt.z < ${n(wall.z - wall.thick)}) {
      // The landing: its own globe, close and warm, going to brown in the corners.
      vec3 to = ${vec(landing.lamp)} - vAt;
      float far = length(to);
      float on = max(0.0, (dot(facing, to / far) + 0.35) / 1.35) / (0.45 + far * far * 0.42);
      direct = 0.0;
      return ${lit(landing.glow)} * (${n(landing.ambient)} + ${n(landing.strength)} * on) * uLamp * (1.0 - 0.5 * passing());
    }
    vec3 to = ${vec(light.from)} - vAt;
    float far = length(to);
    direct = max(0.0, dot(facing, to / far)) * lampThrough() * smoothstep(9.5, 3.2, far) * uLamp;
    vec3 own = mix(${lit(hall.ground)}, ${lit(hall.sky)}, facing.y * 0.5 + 0.5) * ${n(hall.ambient)};
    float fill = max(0.0, dot(facing, normalize(${vec(hall.fillFrom)})));
    // The evening closes in away from him.
    float round = 1.0 - smoothstep(1.7, 5.0, length(vAt.xz - vec2(0.2, -0.2))) * 0.72;
    // Light off the lit boards, onto whatever stands by the door.
    vec3 off = vAt - ${vec([door.x - 0.35, 0.1, -0.75])};
    float bounce = exp(-dot(off, off) * 0.75) * uLamp;
    return (own + ${lit(hall.fill)} * fill * ${n(hall.fillStrength)}) * round * mix(0.45, 1.0, uLamp)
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
  /** The hall's wall: deep panelling to the rail, softer plaster over it, lived beside for years. */
  panelled: /* glsl */ `
    if (vFacing.z > 0.5) {
      float below = 1.0 - step(${n(wall.dado)}, vAt.y);
      colour = mix(colour, uSecond, below);
      vec2 size = vec2(${n(wall.panel)}, ${n(wall.dado - 0.34)});
      vec2 cell = vec2(fract(vAt.x / size.x + 0.32), (vAt.y - 0.25) / size.y);
      vec2 edge = (vec2(0.5) - abs(cell - vec2(0.5))) * size;
      float inset = min(edge.x, edge.y) - 0.05;
      // The moulding round each panel: lit on the side towards the lens light, dark on the other.
      vec2 way = edge.x < edge.y ? vec2(cell.x < 0.5 ? 1.0 : -1.0, 0.0) : vec2(0.0, cell.y < 0.5 ? 1.0 : -1.0);
      float outer = 1.0 - smoothstep(0.0, 0.011, abs(inset + 0.004));
      float inner = 1.0 - smoothstep(0.0, 0.009, abs(inset - 0.013));
      float slope = way.x * 0.7 + way.y * 0.6;
      colour *= 1.0 + below * (outer * (0.75 - slope * 0.7) + inner * (slope * 0.8 - 0.1));
      colour *= mix(1.0, 0.88, below * step(0.0, inset));
      // The rail: a lit top edge, a face, and its shadow on the panels under it.
      float up = vAt.y - ${n(wall.dado)};
      float rail = step(-0.045, up) * step(up, 0.0);
      colour = mix(colour, uSecond * 1.25, rail);
      colour *= 1.0 + 1.1 * (1.0 - smoothstep(0.0, 0.008, abs(up + 0.005)));
      colour *= 1.0 - 0.45 * step(up, -0.045) * smoothstep(-0.12, -0.045, up);
      // Plaster has a tooth, and the hall has had bags swung along it.
      float worn = noise(vec2(vAt.x * 7.0, vAt.y * 26.0)) * noise(vec2(vAt.x * 31.0, vAt.y * 5.0));
      colour *= 0.95 + 0.1 * noise(vAt.xy * 60.0) + 0.16 * smoothstep(0.42, 0.75, worn) * smoothstep(1.7, 0.7, vAt.y);
      // Where the last tenant's picture hung: a cleaner square, a rim of dust, and the nail.
      vec2 hung = abs(vAt.xy - ${`vec2(${n(wall.patch.at[0])}, ${n(wall.patch.at[1])})`}) - ${`vec2(${n(wall.patch.size[0] / 2)}, ${n(wall.patch.size[1] / 2)})`};
      float out_ = max(hung.x, hung.y);
      colour *= 1.0 + 0.42 * (1.0 - smoothstep(-0.006, 0.006, out_));
      colour *= 1.0 - 0.28 * (1.0 - smoothstep(0.0, 0.016, abs(out_ - 0.008)));
      vec2 nail = vAt.xy - ${`vec2(${n(wall.patch.at[0])}, ${n(wall.patch.at[1] + wall.patch.size[1] / 2 - 0.05)})`};
      colour *= 1.0 - 0.7 * (1.0 - smoothstep(0.006, 0.012, length((nail - vec2(-0.008, -0.022)) * vec2(1.0, 0.4))));
      colour = mix(colour, vec3(0.75, 0.62, 0.42), 1.0 - smoothstep(0.007, 0.01, length(nail)));
      // The room goes up into the dark.
      colour *= 1.0 - 0.5 * smoothstep(1.2, 2.9, vAt.y);
    }
  `,
  /** The landing's walls: sage panels under a pale rail, as on the other side of the front door. */
  landing: /* glsl */ `
    float below = 1.0 - step(${n(landing.dado)}, vAt.y);
    float along = abs(vFacing.x) > 0.5 ? vAt.z : vAt.x;
    vec2 size = vec2(0.62, ${n(landing.dado - 0.3)});
    vec2 cell = vec2(fract(along / size.x), (vAt.y - 0.2) / size.y);
    vec2 edge = (vec2(0.5) - abs(cell - vec2(0.5))) * size;
    float inset = min(edge.x, edge.y) - 0.06;
    colour = mix(colour, uSecond, below);
    colour *= 1.0 - below * 0.35 * (1.0 - smoothstep(0.0, 0.014, abs(inset)));
    colour *= mix(1.0, 0.92, below * step(0.0, inset));
    colour = mix(colour, uThird, step(abs(vAt.y - ${n(landing.dado)}), 0.028) + step(vAt.y, 0.13));
  `,
  /** Painted timber at boot height: every heel in the building has met it. */
  scuffed: /* glsl */ `
    float scuff = smoothstep(0.56, 0.8, noise(vec2(vAt.x * 9.0, vAt.y * 60.0)) * 0.7 + noise(vec2(vAt.x * 44.0, vAt.y * 130.0)) * 0.42);
    colour = mix(colour, colour * 0.34, scuff * 0.75);
    float top = vAt.y - ${n(skirting.height)};
    colour *= 1.0 + 0.8 * (1.0 - smoothstep(0.0, 0.008, abs(top + 0.01)));
    colour *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.007, abs(top + 0.03)));
    colour *= 0.7 + 0.3 * smoothstep(0.0, 0.05, vAt.y);
  `,
  /** The door's joinery: paint, warm where the lamp gets round the edge of it. */
  joinery: /* glsl */ `
    float in_ = abs(vAt.x - ${n(door.x)}) - ${n(door.width / 2)};
    float toLamp = max(0.0, -facing.x * sign(vAt.x - ${n(door.x)}));
    extra += ${lit(light.colour)} * (toLamp * 1.5 + exp(-max(in_, 0.0) * 38.0) * 0.32) * uLamp;
    colour *= 0.94 + 0.08 * noise(vec2(vAt.x * 50.0, vAt.y * 6.0));
    // Paint knocked off at hand height and by the boots.
    float chip = noise(vec2(vAt.x * 120.0, vAt.y * 40.0)) * (exp(-pow((vAt.y - 0.95) * 5.0, 2.0)) + exp(-vAt.y * 9.0));
    colour = mix(colour, vec3(0.32, 0.2, 0.1), smoothstep(0.62, 0.72, chip) * 0.7);
  `,
  /**
   * A moving box. Plain board, the flutes only just showing through; the two
   * flaps meet in a seam under the tape, and the tape is thin, a little
   * shiny, and torn off by hand.
   */
  card: /* glsl */ `
    colour *= 0.95 + 0.07 * noise(vPaper * vec2(7.0, 6.0)) + 0.025 * noise(vPaper * 210.0);
    bool ends = abs(vOwnFacing.z) > 0.5;
    bool top = vOwnFacing.y > 0.5;
    if (!top) colour *= 1.0 + 0.018 * sin((ends ? vPaper.x * uFace.x : vPaper.x * uFace.z) * 520.0);
    float mid = vPaper.x - 0.5;
    float across = abs(mid) * uFace.x;
    float down = (1.0 - vPaper.y) * uFace.y;
    // The seam runs under the tape, over the top and out below it on the ends.
    if (top) colour *= 1.0 - 0.6 * (1.0 - smoothstep(0.0, 0.004, across));
    float torn = 0.085 + 0.006 * sin(mid * 900.0) + 0.008 * noise(vec2(mid * 260.0, 2.0));
    float tape = (1.0 - step(0.026, across)) * (top ? 1.0 : ends ? 1.0 - step(torn, down) : 0.0);
    float rim = tape * smoothstep(0.022, 0.026, across);
    vec3 taped = mix(colour * 1.16, uSecond, 0.52) * (0.97 + 0.06 * noise(vPaper * vec2(30.0, 90.0)));
    colour = mix(colour, taped, tape);
    colour *= 1.0 - rim * 0.3;
    // Its shadow on the card just past its edge.
    colour *= 1.0 - 0.16 * (1.0 - tape) * (1.0 - smoothstep(0.026, 0.032, across)) * (top ? 1.0 : ends ? 1.0 - step(torn + 0.004, down) : 0.0);
    // A strip of light along the tape, from the lens side: it is the one shiny thing on the box.
    extra += tape * vec3(1.0, 0.93, 0.82) * 0.1 * pow(0.5 + 0.5 * sin(vPaper.y * 5.0 + mid * 30.0 + 0.6), 6.0) * uLamp;
    shine = tape * 0.5;
    // Rubbed pale along the folds, crushed dark in the corners.
    vec2 fold = (vec2(0.5) - abs(vPaper - vec2(0.5))) * (top ? uFace.xz : ends ? uFace.xy : uFace.zy);
    float near = min(fold.x, fold.y);
    colour = mix(colour, uFourth, (1.0 - smoothstep(0.002, 0.009, near)) * (0.35 + 0.5 * noise(vPaper * 40.0)));
    float corner = length(max(vec2(0.05) - fold, 0.0));
    colour *= 1.0 - 0.3 * smoothstep(0.045, 0.068, corner);
    float crease = abs(dot(fold, vec2(0.7071)) - 0.042 - 0.008 * noise(vPaper * 60.0));
    colour *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.004, crease));
    colour *= top ? 1.0 : 0.66 + 0.34 * smoothstep(0.0, 0.12, vPaper.y * uFace.y);
    #ifdef HAS_WORDS
      if (vOwnFacing.z > 0.5) {
        float pen = texture2D(uWords, vPaper).r;
        colour = mix(colour, uThird, pen * (0.8 + 0.14 * noise(vPaper * 90.0)));
      }
    #endif
  `,
  /** Heavy cloth: a weave, and the light dying in the folds. */
  cloth: /* glsl */ `
    colour *= 0.92 + 0.16 * noise(vAt.xy * 420.0);
    // The mesh carries how deep in a fold it is; the light from the door rakes the rest.
    colour *= mix(0.34, 1.12, vPaper.x);
    extra += ${lit(light.colour)} * max(0.0, facing.x) * vPaper.x * 0.5 * uLamp;
  `,
  /** The doormat: coir, a dark border, and the house rule. */
  coir: /* glsl */ `
    colour *= 0.62 + 0.7 * noise(vPaper * vec2(230.0, 190.0));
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
  uniform vec3 uFourth;
  uniform vec3 uFace;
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
    vec3 extra = vec3(0.0);
    ${SURFACE[surface]}
    float direct;
    colour *= roomLight(facing, direct) + extra;
    // The lamp in a polished surface, seen from the lens.
    vec3 half_ = normalize(normalize(${vec(light.from)} - vAt) + normalize(cameraPosition - vAt));
    colour += ${lit(light.colour)} * pow(max(0.0, dot(facing, half_)), 26.0) * smoothstep(0.0, 0.05, direct) * shine;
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
  /** Worn edges. */
  readonly fourth?: string;
  /** How big the thing is, for a surface that is drawn in metres. */
  readonly size?: readonly [number, number, number];
  /** White words on black, laid over the front. */
  readonly words?: Texture | null;
  /** Cloth: seen from both sides. */
  readonly twoSided?: boolean;
  readonly map?: Texture | null;
}

export function setMaterial({
  surface = 'plain',
  colour = '#ffffff',
  second = '#000000',
  third = '#000000',
  fourth = '#ffffff',
  size = [1, 1, 1],
  words = null,
  twoSided = false,
  map = null,
}: SetMaterialOptions): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: fragment(surface),
    defines: words === null ? {} : { HAS_WORDS: '' },
    lights: true,
    side: twoSided ? DoubleSide : FrontSide,
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.lights),
      uBase: { value: new Color(colour) },
      uSecond: { value: new Color(second) },
      uThird: { value: new Color(third) },
      uFourth: { value: new Color(fourth) },
      uFace: { value: new Vector3(...size) },
      uLamp: lampLevel,
      uClock: setClock,
      uWords: { value: words },
      uMap: { value: map },
    },
  });
}
