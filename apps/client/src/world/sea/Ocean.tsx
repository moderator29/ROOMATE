/**
 * The sea. Two draw calls: a detailed patch round the camera and a flat
 * plane out to the horizon, one shader between them.
 *
 * Matching `frames/video1-07.jpg`: deep blue water with long wave bands,
 * turquoise over the shallows, a narrow glitter column under the low sun,
 * white foam bands rolling up the beach and a swash that runs up the sand
 * and drains back. Every number is `SEA_*` in `packages/content`.
 *
 * - Near patch: Gerstner waves in the vertex shader, damped over the
 *   shallows and to nothing at the patch's rim, where the far plane takes
 *   over. It sits ahead of the camera, snapped to its own grid so the
 *   vertices never swim.
 * - Both: two scrolling layers of a CPU-made ripple normal texture, Fresnel
 *   with the shared sky, glitter and sheen from the key light (the sun, or
 *   the moon at night), lamp reflections, foam bands and the swash lip, and
 *   haze into the sky's own horizon colour.
 * - The weather and the harbour (16 December): rain rings over the near
 *   water (`SEA_RAIN`), the Kelvin wake and bow wash of up to four moving
 *   boats (`SEA_WAKE`, fed by `wakesRef`), a calm rectangle where the
 *   harbour wall keeps the surf out, and the nearest dozen of any number
 *   of lamps drawn out as streaks at night.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Color,
  DoubleSide,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  type Mesh,
} from 'three';
import {
  SEA_HARBOUR_WATER,
  SEA_RAIN,
  SEA_SHORE,
  SEA_SKY_DOME,
  SEA_SURFACE,
  SEA_TIERS,
  SEA_WAKE,
  SEA_WAVES,
  type DeviceTier,
} from '@roomate/content';
import { makeDetailNormals } from './detailNormals.ts';
import { seaSkyAt } from './seaSkyState.ts';
import {
  SHORE_FUNCTIONS_GLSL,
  SHORE_UNIFORMS_GLSL,
  shoreUniforms,
  type Shore,
} from './shoreGlsl.ts';
import {
  NOISE_GLSL,
  SKY_FUNCTIONS_GLSL,
  SKY_UNIFORMS_GLSL,
  applySky,
  f,
  makeSkyUniforms,
} from './skyGlsl.ts';

const MAX_LAMPS = 12;
/** Rock lines (a breakwater) the water foams against, at most. */
const ROCK_LINES = 8;
/** Seconds between picks of the lamps nearest the camera. */
const LAMP_PICK_S = 0.5;

/** A moving boat's wake as the water reads it. */
export interface Wake {
  readonly x: number;
  readonly z: number;
  /** Radians about y, 0 = +z, the way the bow points. */
  readonly heading: number;
  readonly length: number;
  readonly beam: number;
  /** 0 to 1: how hard it is driving (a boat at rest leaves none). */
  readonly strength: number;
}

/** The harbour's still water: min x, min z, max x, max z, and the soft edge. */
export interface CalmWater {
  readonly minX: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxZ: number;
  readonly edge: number;
}

const CALM_GLSL = /* glsl */ `
  uniform vec4 uCalm;
  uniform float uCalmEdge;
  float roomateCalm(vec2 p) {
    if (uCalmEdge <= 0.0) return 0.0;
    vec2 a = p - uCalm.xy;
    vec2 b = uCalm.zw - p;
    return smoothstep(0.0, uCalmEdge, min(min(a.x, a.y), min(b.x, b.y)));
  }
`;
const NO_LAMPS: readonly (readonly [number, number, number])[] = [];
const NO_ROCKS: readonly (readonly [number, number, number, number])[] = [];
const DEG = Math.PI / 180;
const GRAVITY = 9.81;

function vertexShader(waveCount: number, far: boolean): string {
  return /* glsl */ `
  ${SHORE_UNIFORMS_GLSL}
  uniform vec4 uWaves[${Math.max(1, waveCount)}];
  uniform vec2 uWaveSteep[${Math.max(1, waveCount)}];
  uniform vec2 uPatchCentre;
  uniform float uPatchHalf;
  uniform float uWaterLevel;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vCrest;
  ${SHORE_FUNCTIONS_GLSL}
  ${CALM_GLSL}

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec3 p = world.xyz;
    p.y = 0.0;
    vec3 normal = vec3(0.0, 1.0, 0.0);
    float crest = 0.0;
    ${
      far
        ? ''
        : /* glsl */ `
    float s = roomateShoreS(p.xz);
    float depth = max(-roomateSandY(s), 0.0);
    vec2 rim = abs(p.xz - uPatchCentre) / uPatchHalf;
    float edge = 1.0 - smoothstep(0.6, 0.88, max(rim.x, rim.y));
    float calm = roomateCalm(p.xz);
    float damp = smoothstep(0.0, ${f(SEA_SURFACE.waveDampDepth)}, depth) * edge * (1.0 - calm * 0.82);
    vec3 offset = vec3(0.0);
    vec3 grad = vec3(0.0);
    for (int i = 0; i < ${waveCount}; i += 1) {
      vec4 w = uWaves[i];          // direction xy, wavenumber, amplitude
      vec2 st = uWaveSteep[i];     // steepness, angular speed
      float theta = w.z * dot(w.xy, p.xz) - st.y * uTime;
      float a = w.w * damp;
      float c = cos(theta);
      float sn = sin(theta);
      offset.x += st.x * a * w.x * c;
      offset.z += st.x * a * w.y * c;
      offset.y += a * sn;
      grad.x += w.x * w.z * a * c;
      grad.z += w.y * w.z * a * c;
      grad.y += st.x * w.z * a * sn;
    }
    // A breaking band lifts a little as it rolls in.
    float band = roomateFoamBand(s) * (1.0 - calm);
    crest = band;
    offset.y += band * ${f(SEA_SHORE.crestLift)} * edge;
    p += offset;
    normal = normalize(vec3(-grad.x, 1.0 - grad.y, -grad.z));
    // Up the beach the water is a thin sheet over the sand.
    float drape = roomateSandY(s) + 0.03;
    if (s < 0.8) { p.y = max(p.y, drape); }
    crest = max(crest, offset.y * 0.8);
    `
    }
    p.y += uWaterLevel;
    vWorld = p;
    vNormal = normal;
    vCrest = crest;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
}

function fragmentShader(detailLayers: number, far: boolean): string {
  return /* glsl */ `
  ${SKY_UNIFORMS_GLSL}
  ${SHORE_UNIFORMS_GLSL}
  uniform sampler2D uDetail;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uKeyDir;
  uniform vec3 uKeyColour;
  uniform float uKeyIntensity;
  uniform vec3 uFillSky;
  uniform float uFill;
  uniform vec3 uFoam;
  uniform vec4 uLamps[${MAX_LAMPS}];
  uniform vec3 uLampColour;
  uniform vec2 uPatchCentre;
  uniform float uPatchHalf;
  uniform float uRain;
  uniform vec4 uRocks[${ROCK_LINES}];
  uniform float uRockWidth;
  uniform vec4 uWakes[${SEA_WAKE.max}];
  uniform vec4 uWakeSizes[${SEA_WAKE.max}];
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vCrest;
  ${NOISE_GLSL}
  ${SKY_FUNCTIONS_GLSL}
  ${SHORE_FUNCTIONS_GLSL}
  ${CALM_GLSL}

  // Rain: one ring per cell, each on its own clock, spreading and fading.
  vec2 roomateRainRings(vec2 p) {
    vec2 cell = floor(p);
    vec2 tilt = vec2(0.0);
    for (int i = -1; i <= 1; i += 1) {
      for (int j = -1; j <= 1; j += 1) {
        vec2 c = cell + vec2(float(i), float(j));
        float seed = roomateHash2(c);
        vec2 centre = c + vec2(roomateHash2(c + 3.1), roomateHash2(c + 7.7));
        float life = fract(uTime * ${f(SEA_RAIN.rate)} + seed);
        vec2 d = p - centre;
        float r = length(d);
        float ring = r - life * 0.9;
        float band = 1.0 - smoothstep(0.0, 0.14, abs(ring));
        float amp = band * (1.0 - life) * (1.0 - life);
        tilt += (d / max(r, 0.001)) * amp * sin(ring * 38.0);
      }
    }
    return tilt;
  }

  // White water round rock: the breakwater's lines, foam where the sea meets them.
  float roomateRockFoam(vec2 p, float lace) {
    float foam = 0.0;
    for (int i = 0; i < ${ROCK_LINES}; i += 1) {
      vec4 seg = uRocks[i];
      vec2 ab = seg.zw - seg.xy;
      float len2 = dot(ab, ab);
      if (len2 <= 0.0) continue;
      float h = clamp(dot(p - seg.xy, ab) / len2, 0.0, 1.0);
      float d = length(p - seg.xy - ab * h) - uRockWidth;
      float surge = 0.5 + 0.5 * sin(uTime * 1.3 + dot(p, vec2(0.21, 0.17)));
      foam += (1.0 - smoothstep(0.0, 1.2 + surge * 1.6, d)) * smoothstep(0.3, 0.7, lace + surge * 0.25);
    }
    return min(foam, 1.0);
  }

  // Wakes: the turbulent lane behind the stern, the two arms of the
  // Kelvin wedge spreading at 19.5 degrees, and the wash down the sides.
  float roomateWakes(vec2 p) {
    float foam = 0.0;
    for (int i = 0; i < ${SEA_WAKE.max}; i += 1) {
      vec4 w = uWakes[i];
      vec4 size = uWakeSizes[i];
      if (size.w <= 0.0) continue;
      vec2 dir = vec2(sin(w.z), cos(w.z));
      vec2 d = p - w.xy;
      float along = dot(d, dir);
      float side = abs(dot(d, vec2(dir.y, -dir.x)));
      float halfLen = size.x * 0.5;
      float halfBeam = size.y * 0.5;
      float behind = -along - halfLen * 0.85;
      float trail = size.x * ${f(SEA_WAKE.trailLengths)};
      if (behind > 0.0 && behind < trail) {
        float fade = 1.0 - behind / trail;
        float lane = (1.0 - smoothstep(halfBeam * 0.7, halfBeam * 1.1 + behind * 0.06, side))
                   * (1.0 - smoothstep(0.0, trail * 0.55, behind));
        float arm = 1.0 - smoothstep(0.0, 0.5 + behind * 0.05, abs(side - halfBeam - behind * ${f(SEA_WAKE.wedge)}));
        foam += (lane * ${f(SEA_WAKE.centre)} + arm * ${f(SEA_WAKE.arms)} * fade) * fade * size.w;
      }
      if (abs(along) < halfLen) {
        float bow = smoothstep(-halfLen * 0.2, halfLen, along);
        float wash = 1.0 - smoothstep(0.0, 0.9, abs(side - halfBeam * (1.0 - bow * bow * 0.6)));
        foam += wash * (0.35 + bow * 0.5) * size.w;
      }
    }
    return foam;
  }

  void main() {
    vec3 wp = vWorld;
    ${
      far
        ? /* glsl */ `
    vec2 rim = abs(wp.xz - uPatchCentre) / uPatchHalf;
    if (max(rim.x, rim.y) < 0.9) discard;`
        : ''
    }
    float s = roomateShoreS(wp.xz);
    float phase = roomateSwashPhase();
    float edgeS = -roomateSwashReach(phase);
    ${far ? 'if (s < 0.6) discard;' : 'if (s < edgeS) discard;'}
    float calm = roomateCalm(wp.xz);
    // A harbour basin is dredged: deep, dark, clear water right up to the quay.
    float depth = max(max(-roomateSandY(s), 0.0), calm * ${f(SEA_HARBOUR_WATER.basinDepth)});

    vec3 toEye = cameraPosition - wp;
    float dist = length(toEye);
    vec3 V = toEye / dist;

    // Ripples: two layers scrolling against each other, fading with distance
    // so the far water does not shimmer.
    float detailFade = 1.0 - smoothstep(60.0, 900.0, dist) * 0.75;
    vec2 uvA = wp.xz / ${f(SEA_SURFACE.detailTiles[0])} + vec2(0.6, 0.8) * uTime * ${f(SEA_SURFACE.detailSpeeds[0] / SEA_SURFACE.detailTiles[0])};
    vec2 ripple = texture2D(uDetail, uvA).xy * 2.0 - 1.0;
    ${
      detailLayers > 1
        ? /* glsl */ `
    vec2 uvB = wp.xz / ${f(SEA_SURFACE.detailTiles[1])} + vec2(-0.7, 0.45) * uTime * ${f(SEA_SURFACE.detailSpeeds[1] / SEA_SURFACE.detailTiles[1])};
    ripple += (texture2D(uDetail, uvB).xy * 2.0 - 1.0) * 0.8;`
        : ''
    }
    ripple *= ${f(SEA_SURFACE.detailStrength)} * detailFade;
    ripple *= 1.0 - calm * ${f(SEA_HARBOUR_WATER.basinStill)};
    ${
      far
        ? ''
        : /* glsl */ `
    if (uRain > 0.0) {
      float near = 1.0 - smoothstep(${f(SEA_RAIN.reach * 0.5)}, ${f(SEA_RAIN.reach)}, dist);
      if (near > 0.0) ripple += roomateRainRings(wp.xz * ${f(SEA_RAIN.cellsPerMetre)}) * ${f(SEA_RAIN.strength)} * uRain * near;
      ripple += (texture2D(uDetail, wp.xz / 2.3 + uTime * 0.07).xy * 2.0 - 1.0) * 0.18 * uRain;
    }`
    }
    float wake = ${far ? '0.0' : 'roomateWakes(wp.xz)'};
    ripple *= 1.0 + min(wake, 1.0) * 0.8;
    vec3 N = normalize(vNormal + vec3(ripple.x, 0.0, ripple.y));

    float NdotV = max(dot(N, V), 0.0);
    float fresnel = 0.02 + 0.9 * pow(max(1.0 - NdotV, 0.0), 5.0);
    vec3 R = reflect(-V, N);
    R.y = abs(R.y);
    vec3 reflected = roomateSkyBase(normalize(R));

    // The water's own colour: turquoise over the sand, deep blue beyond.
    vec3 L = normalize(uKeyDir);
    float shallowMix = smoothstep(0.0, ${f(SEA_SURFACE.deepDepth)}, depth);
    vec3 body = mix(uShallow, uDeep, shallowMix);
    body *= 1.0 - calm * ${f(SEA_HARBOUR_WATER.basinDarken)};
    float lit = 0.72 + 0.28 * max(dot(N, L), 0.0) * min(uKeyIntensity, 1.5);
    body *= lit;
    // Light through the back of a wave crest, towards the sun.
    float through = pow(max(dot(V, -L), 0.0), 3.0) * clamp(vCrest * 2.5, 0.0, 1.0);
    body += uShallow * through * min(uKeyIntensity, 2.0) * 0.6;

    vec3 colour = mix(body, reflected, fresnel);

    // Glitter: a very tight lobe on the rippled normal is what makes the
    // broken column of light under a low sun; the sheen is the soft glow round it.
    float keyUp = smoothstep(-0.03, 0.02, L.y);
    float RdotL = max(dot(R, L), 0.0);
    float glitter = pow(RdotL, ${f(SEA_SURFACE.glitterPower)}) * ${f(SEA_SURFACE.glitterStrength)}
                  + pow(RdotL, ${f(SEA_SURFACE.sheenPower)}) * ${f(SEA_SURFACE.sheenStrength)};
    colour += uKeyColour * glitter * uKeyIntensity * keyUp;

    // Lamps on the promenade, drawn out into streaks by the waves.
    for (int i = 0; i < ${MAX_LAMPS}; i += 1) {
      vec4 lamp = uLamps[i];
      if (lamp.w <= 0.0) continue;
      vec3 Ld = normalize(lamp.xyz - wp);
      // Drawn out toward the eye: tight across, long along, broken by the ripples.
      vec2 across = normalize(R.xz + 1e-4) - normalize(Ld.xz + 1e-4);
      float dv = R.y - Ld.y;
      float streak = exp(-dot(across, across) * ${f(SEA_HARBOUR_WATER.streakAcross)} - dv * dv * ${f(SEA_HARBOUR_WATER.streakAlong)});
      streak += pow(max(dot(R, Ld), 0.0), ${f(SEA_SURFACE.lampPower * SEA_HARBOUR_WATER.lobeTighten)});
      float fall = 1.0 / (1.0 + length(lamp.xz - wp.xz) * ${f(SEA_HARBOUR_WATER.streakFalloff)});
      colour += uLampColour * streak * ${f(SEA_SURFACE.lampStrength * SEA_HARBOUR_WATER.streakStrength)} * lamp.w * fall;
    }

    // Foam: the bands in the surf zone and the lip on the swash's edge,
    // torn into lace by noise so they are never ruled lines.
    float lace = roomateNoise(wp.xz * vec2(0.9, 2.2) + vec2(uTime * 0.15, 0.0));
    float fine = roomateNoise(wp.xz * 4.3 - vec2(0.0, uTime * 0.3));
    float band = roomateFoamBand(s) * smoothstep(0.25, 0.65, lace * 0.7 + fine * 0.5) * (1.0 - calm);
    float lip = 1.0 - smoothstep(0.0, 1.4, s - edgeS);
    lip *= smoothstep(0.2, 0.55, fine * 0.6 + lace * 0.6);
    float residue = smoothstep(0.62, 0.82, lace) * smoothstep(${f(SEA_SHORE.breakDistance)}, 2.0, s) * 0.45;
    residue *= 1.0 - calm;
    residue = max(residue, ${far ? '0.0' : 'roomateRockFoam(wp.xz, lace * 0.6 + fine * 0.6)'});
    float wakeLace = wake * smoothstep(0.2, 0.7, fine * 0.7 + lace * 0.5);
    float foam = clamp(max(max(band, lip), max(residue, wakeLace)), 0.0, 1.0);
    vec3 foamLight = uFillSky * uFill * 0.75 + uKeyColour * uKeyIntensity * 0.32 * max(L.y + 0.25, 0.0);
    colour = mix(colour, uFoam * foamLight, foam * 0.92);

    // Haze into the sky's own horizon colour in this direction.
    float haze = 1.0 - exp(-dist * ${f(SEA_SURFACE.hazeDensity)} * uHaze);
    colour = mix(colour, roomateHorizonHaze(-V), haze);

    // The swash sheet is thin: the sand shows through it.
    float thin = smoothstep(edgeS, edgeS + 0.9, s);
    float alpha = mix(0.5, 1.0, smoothstep(-0.5, 1.6, s)) * thin;
    alpha = max(alpha, foam * thin);
    gl_FragColor = vec4(colour, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
}

export interface OceanProps {
  readonly hours: number;
  readonly shore: Shore;
  readonly tier?: DeviceTier;
  /** Lamps whose light the water reflects, world positions; the dozen nearest the camera are drawn. */
  readonly lamps?: readonly (readonly [number, number, number])[] | undefined;
  /** The lamps' colour. */
  readonly lampColour?: string;
  /** World height of the still water, metres. */
  readonly level?: number;
  /** Rain on the water, 0 to 1: rings, a rougher face, a grey sky (`SEA_RAIN`, `SEA_WET`). */
  readonly rain?: number;
  /** The moving boats' wakes this frame; up to `SEA_WAKE.max` are read. */
  readonly wakesRef?: { readonly current: readonly Wake[] };
  /** A harbour's still water, where the surf never breaks. */
  readonly calm?: CalmWater;
  /** Rock lines the sea breaks white against: x0, z0, x1, z1 each; up to eight. */
  readonly rocks?: readonly (readonly [number, number, number, number])[];
  /** Half the rock mound's width at the water, metres. */
  readonly rockWidth?: number;
}

/** The wave table in the shape the shader reads, turned to face the shore. */
function waveUniforms(shore: Shore, count: number): { waves: Vector4[]; steep: Vector2[] } {
  const onshore = new Vector2(-shore.seaward[0], -shore.seaward[1]).normalize();
  const waves: Vector4[] = [];
  const steep: Vector2[] = [];
  for (const wave of SEA_WAVES.slice(0, count)) {
    const dir = onshore.clone().rotateAround(new Vector2(0, 0), wave.direction * DEG);
    const k = (2 * Math.PI) / wave.wavelength;
    waves.push(new Vector4(dir.x, dir.y, k, wave.amplitude));
    steep.push(new Vector2(wave.steepness / (k * wave.amplitude * count), Math.sqrt(GRAVITY * k)));
  }
  return { waves, steep };
}

export function Ocean({
  hours,
  shore,
  tier = 'mid',
  lamps = NO_LAMPS,
  lampColour = '#ffc77a',
  level = 0,
  rain = 0,
  wakesRef,
  calm,
  rocks = NO_ROCKS,
  rockWidth = 0,
}: OceanProps): React.JSX.Element {
  const settings = SEA_TIERS[tier];
  const near = useRef<Mesh>(null);
  const farMesh = useRef<Mesh>(null);
  const detail = useMemo(() => makeDetailNormals(256), []);

  const { nearMaterial, farMaterial, uniforms } = useMemo(() => {
    const { waves, steep } = waveUniforms(shore, settings.waves);
    const values = {
      ...makeSkyUniforms(),
      ...shoreUniforms(shore),
      uTime: { value: 0 },
      uWaves: { value: waves },
      uWaveSteep: { value: steep },
      uPatchCentre: { value: new Vector2() },
      uPatchHalf: { value: settings.patchSize / 2 },
      uWaterLevel: { value: level },
      uDetail: { value: detail },
      uDeep: { value: new Color() },
      uShallow: { value: new Color() },
      uKeyDir: { value: new Vector3(0, 1, 0) },
      uKeyColour: { value: new Color() },
      uKeyIntensity: { value: 1 },
      uFillSky: { value: new Color() },
      uFill: { value: 1 },
      uFoam: { value: new Color(SEA_SHORE.foam) },
      uLamps: { value: Array.from({ length: MAX_LAMPS }, () => new Vector4(0, 0, 0, 0)) },
      uLampColour: { value: new Color(lampColour) },
      uRain: { value: 0 },
      uWakes: { value: Array.from({ length: SEA_WAKE.max }, () => new Vector4()) },
      uWakeSizes: { value: Array.from({ length: SEA_WAKE.max }, () => new Vector4()) },
      uCalm: {
        value: new Vector4(calm?.minX ?? 0, calm?.minZ ?? 0, calm?.maxX ?? 0, calm?.maxZ ?? 0),
      },
      uCalmEdge: { value: calm?.edge ?? 0 },
      uRocks: {
        value: Array.from({ length: ROCK_LINES }, (_, i) => {
          const line = rocks[i];
          return line === undefined ? new Vector4() : new Vector4(...line);
        }),
      },
      uRockWidth: { value: rockWidth },
    };
    const make = (far: boolean): ShaderMaterial =>
      new ShaderMaterial({
        vertexShader: vertexShader(settings.waves, far),
        fragmentShader: fragmentShader(settings.detailLayers, far),
        uniforms: values,
        transparent: true,
        side: DoubleSide,
        fog: false,
      });
    return { uniforms: values, nearMaterial: make(false), farMaterial: make(true) };
  }, [shore, settings, detail, lampColour, level, calm, rocks, rockWidth]);

  useEffect(() => {
    const sky = seaSkyAt(hours, rain);
    applySky(uniforms, sky);
    uniforms.uRain.value = rain;
    uniforms.uDeep.value.copy(sky.waterDeep);
    uniforms.uShallow.value.copy(sky.waterShallow);
    uniforms.uKeyDir.value.copy(sky.keyDirection);
    uniforms.uKeyColour.value.copy(sky.keyColour);
    uniforms.uKeyIntensity.value = sky.keyIntensity * SEA_SURFACE.sunShare;
    uniforms.uFillSky.value.copy(sky.horizon);
    uniforms.uFill.value = sky.daylight;
    // Lamps only show once the light has gone; rain brings them on sooner.
    lampOn.current = Math.min(1, Math.max(0, (sky.night + rain * 0.35 - 0.2) / 0.5));
    lampPick.current = LAMP_PICK_S;
  }, [uniforms, hours, lamps, rain]);

  useEffect(
    () => () => {
      nearMaterial.dispose();
      farMaterial.dispose();
    },
    [nearMaterial, farMaterial],
  );
  useEffect(() => () => detail.dispose(), [detail]);

  /* Laid flat once here: an `onUpdate` on the geometry element is not
     called for a geometry, which left both planes standing upright and,
     with the shader flattening y, drawn as a line: no sea at all. */
  const planes = useMemo(() => {
    const flat = (size: number, segments: number): PlaneGeometry => {
      const g = new PlaneGeometry(size, size, segments, segments);
      g.rotateX(-Math.PI / 2);
      return g;
    };
    return {
      near: flat(settings.patchSize, settings.patchSegments),
      far: flat(SEA_SKY_DOME.radius * 2, 1),
    };
  }, [settings]);
  useEffect(
    () => () => {
      planes.near.dispose();
      planes.far.dispose();
    },
    [planes],
  );

  const lampOn = useRef(0);
  const lampPick = useRef(LAMP_PICK_S);
  const order = useMemo(() => lamps.map((_, i) => i), [lamps]);
  const look = useMemo(() => new Vector3(), []);
  useFrame(({ camera, clock }, delta) => {
    uniforms.uTime.value = clock.elapsedTime;
    lampPick.current += delta;
    if (lampPick.current >= LAMP_PICK_S) {
      lampPick.current = 0;
      const { x, z } = camera.position;
      const away = (i: number): number => {
        const lamp = lamps[i];
        return lamp === undefined ? Infinity : (lamp[0] - x) ** 2 + (lamp[2] - z) ** 2;
      };
      order.sort((a, b) => away(a) - away(b));
      uniforms.uLamps.value.forEach((slot, i) => {
        const index = order[i];
        const lamp = index === undefined ? undefined : lamps[index];
        if (lamp === undefined || lampOn.current <= 0) slot.set(0, 0, 0, 0);
        else slot.set(lamp[0], lamp[1], lamp[2], lampOn.current);
      });
    }
    const wakes = wakesRef?.current ?? [];
    for (let i = 0; i < SEA_WAKE.max; i += 1) {
      const wake = wakes[i];
      const at = uniforms.uWakes.value[i];
      const size = uniforms.uWakeSizes.value[i];
      if (at === undefined || size === undefined) continue;
      if (wake === undefined) {
        size.set(0, 0, 0, 0);
        continue;
      }
      at.set(wake.x, wake.z, wake.heading, 0);
      size.set(wake.length, wake.beam, 0, wake.strength);
    }
    // The detailed patch sits ahead of the camera, where the water is seen.
    camera.getWorldDirection(look);
    look.y = 0;
    if (look.lengthSq() > 1e-6) look.normalize();
    const ahead = settings.patchSize * 0.3;
    const cell = settings.patchSize / settings.patchSegments;
    const cx = Math.round((camera.position.x + look.x * ahead) / cell) * cell;
    const cz = Math.round((camera.position.z + look.z * ahead) / cell) * cell;
    near.current?.position.set(cx, level, cz);
    uniforms.uPatchCentre.value.set(cx, cz);
    const farCell = 64;
    farMesh.current?.position.set(
      Math.round(camera.position.x / farCell) * farCell,
      level,
      Math.round(camera.position.z / farCell) * farCell,
    );
  });

  return (
    <group>
      <mesh
        ref={near}
        geometry={planes.near}
        material={nearMaterial}
        frustumCulled={false}
        renderOrder={1}
      />
      <mesh
        ref={farMesh}
        geometry={planes.far}
        material={farMaterial}
        frustumCulled={false}
        renderOrder={0}
      />
    </group>
  );
}
