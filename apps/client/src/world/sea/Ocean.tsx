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
  SEA_SHORE,
  SEA_SKY_DOME,
  SEA_SURFACE,
  SEA_TIERS,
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

const MAX_LAMPS = 4;
const NO_LAMPS: readonly (readonly [number, number, number])[] = [];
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
    float damp = smoothstep(0.0, ${f(SEA_SURFACE.waveDampDepth)}, depth) * edge;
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
    float band = roomateFoamBand(s);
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
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vCrest;
  ${NOISE_GLSL}
  ${SKY_FUNCTIONS_GLSL}
  ${SHORE_FUNCTIONS_GLSL}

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
    float depth = max(-roomateSandY(s), 0.0);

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
    vec3 N = normalize(vNormal + vec3(ripple.x, 0.0, ripple.y));

    float NdotV = max(dot(N, V), 0.0);
    float fresnel = 0.02 + 0.9 * pow(1.0 - NdotV, 5.0);
    vec3 R = reflect(-V, N);
    R.y = abs(R.y);
    vec3 reflected = roomateSkyBase(normalize(R));

    // The water's own colour: turquoise over the sand, deep blue beyond.
    vec3 L = normalize(uKeyDir);
    float shallowMix = smoothstep(0.0, ${f(SEA_SURFACE.deepDepth)}, depth);
    vec3 body = mix(uShallow, uDeep, shallowMix);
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
      float streak = pow(max(dot(R, Ld), 0.0), ${f(SEA_SURFACE.lampPower)});
      colour += uLampColour * streak * ${f(SEA_SURFACE.lampStrength)} * lamp.w;
    }

    // Foam: the bands in the surf zone and the lip on the swash's edge,
    // torn into lace by noise so they are never ruled lines.
    float lace = roomateNoise(wp.xz * vec2(0.9, 2.2) + vec2(uTime * 0.15, 0.0));
    float fine = roomateNoise(wp.xz * 4.3 - vec2(0.0, uTime * 0.3));
    float band = roomateFoamBand(s) * smoothstep(0.25, 0.65, lace * 0.7 + fine * 0.5);
    float lip = 1.0 - smoothstep(0.0, 1.4, s - edgeS);
    lip *= smoothstep(0.2, 0.55, fine * 0.6 + lace * 0.6);
    float residue = smoothstep(0.62, 0.82, lace) * smoothstep(${f(SEA_SHORE.breakDistance)}, 2.0, s) * 0.45;
    float foam = clamp(max(max(band, lip), residue), 0.0, 1.0);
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
  /** Lamps whose light the water reflects, world positions; up to four are used. */
  readonly lamps?: readonly (readonly [number, number, number])[] | undefined;
  /** The lamps' colour. */
  readonly lampColour?: string;
  /** World height of the still water, metres. */
  readonly level?: number;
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
  }, [shore, settings, detail, lampColour, level]);

  useEffect(() => {
    const sky = seaSkyAt(hours);
    applySky(uniforms, sky);
    uniforms.uDeep.value.copy(sky.waterDeep);
    uniforms.uShallow.value.copy(sky.waterShallow);
    uniforms.uKeyDir.value.copy(sky.keyDirection);
    uniforms.uKeyColour.value.copy(sky.keyColour);
    uniforms.uKeyIntensity.value = sky.keyIntensity;
    uniforms.uFillSky.value.copy(sky.fillSky);
    uniforms.uFill.value = sky.fill;
    // Lamps only show once the light has gone.
    const lampOn = Math.min(1, Math.max(0, (sky.night - 0.2) / 0.5));
    uniforms.uLamps.value.forEach((slot, i) => {
      const lamp = lamps[i];
      if (lamp) slot.set(lamp[0], lamp[1], lamp[2], lampOn);
      else slot.set(0, 0, 0, 0);
    });
  }, [uniforms, hours, lamps]);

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

  const look = useMemo(() => new Vector3(), []);
  useFrame(({ camera, clock }) => {
    uniforms.uTime.value = clock.elapsedTime;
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
