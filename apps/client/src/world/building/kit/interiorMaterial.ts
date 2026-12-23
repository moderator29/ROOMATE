/**
 * The rooms behind the glass, by interior mapping.
 *
 * A window is one flat quad, but what is drawn on it is a ray cast into a
 * box behind it: the back wall, the side walls, the floor and the ceiling,
 * and a piece of furniture standing in the room, each at its true depth. So
 * walking past a window the room behind it moves the way a real room does,
 * and no window in the city is painted on. Blinds and curtains hang at the
 * glass. At night each room is lit or not by its own hours, and the lit ones
 * are what a street of windows looks like after dark.
 *
 * Cost: one draw call for every window in view, a handful of ALU per pixel,
 * no textures at all.
 */

import { ShaderMaterial, UniformsLib, UniformsUtils } from 'three';

const vertex = /* glsl */ `
attribute vec2 aRoomUv;
attribute vec4 aRoomBox;
attribute float aRoomStyle;
attribute vec2 aQuadUv;
varying vec3 vWorld;
varying vec3 vNormalW;
varying vec2 vRoomUv;
varying vec4 vRoomBox;
varying float vStyle;
varying vec2 vQuadUv;
#include <common>
#include <fog_pars_vertex>
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vRoomUv = aRoomUv;
  vRoomBox = aRoomBox;
  vStyle = aRoomStyle;
  vQuadUv = aQuadUv;
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const fragment = /* glsl */ `
uniform float uNight;
uniform float uHour;
uniform float uDaylight;
varying vec3 vWorld;
varying vec3 vNormalW;
varying vec2 vRoomUv;
varying vec4 vRoomBox;
varying float vStyle;
varying vec2 vQuadUv;
#include <common>
#include <fog_pars_fragment>

/* Kept to small arguments: a large one makes sin() lose the low bits and the hash turns to per-pixel noise. */
float h1(float n) { return fract(sin(mod(n, 1009.0) * 12.9898) * 43758.5453); }

vec3 pick(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
  return t < 0.25 ? a : t < 0.5 ? b : t < 0.75 ? c : d;
}

/* Ray against an axis-aligned box from outside: entry distance, or -1. */
float boxHit(vec3 ro, vec3 rd, vec3 lo, vec3 hi, out vec3 n) {
  vec3 inv = 1.0 / rd;
  vec3 t0 = (lo - ro) * inv;
  vec3 t1 = (hi - ro) * inv;
  vec3 tmin = min(t0, t1);
  vec3 tmax = max(t0, t1);
  float enter = max(max(tmin.x, tmin.y), tmin.z);
  float leave = min(min(tmax.x, tmax.y), tmax.z);
  if (leave < max(enter, 0.0)) return -1.0;
  n = enter == tmin.x ? vec3(-sign(rd.x), 0.0, 0.0) : enter == tmin.y ? vec3(0.0, -sign(rd.y), 0.0) : vec3(0.0, 0.0, -sign(rd.z));
  return enter;
}

/* What a shop keeps down its back wall: stock on shelves, clothes on a rail, or pots and lamps set out. */
vec3 shopBack(vec2 q, float seed, float kind, vec3 wall) {
  if (kind < 0.5) {
    if (q.y < 0.3 || q.y > 2.4) return wall;
    float shelf = fract(q.y / 0.45);
    float item = h1(floor(q.x / 0.22) + floor(q.y / 0.45) * 31.0 + seed);
    return shelf < 0.08 ? vec3(0.95) : mix(vec3(0.85), vec3(item, h1(item * 7.0), h1(item * 13.0)) * 0.8 + 0.1, step(0.25, item));
  }
  if (kind < 1.5) {
    vec3 back = vec3(0.62, 0.60, 0.55);
    if (abs(q.y - 1.86) < 0.025) return vec3(0.16);
    float hang = floor(q.x / 0.17);
    float own = h1(hang + seed * 0.5);
    float side = abs(fract(q.x / 0.17) - 0.5);
    float hem = 0.72 + own * 0.5;
    if (own < 0.14 || q.y > 1.82 || q.y < hem || side > 0.3 + 0.16 * smoothstep(1.82, 1.6, q.y)) return q.y < 0.32 ? vec3(0.42, 0.31, 0.22) : back;
    return pick(h1(hang * 3.0 + seed), vec3(0.20, 0.26, 0.38), vec3(0.72, 0.62, 0.48), vec3(0.52, 0.22, 0.20), vec3(0.34, 0.42, 0.33)) * (0.75 + 0.5 * (0.5 - side));
  }
  vec3 back = vec3(0.24, 0.33, 0.32);
  if (q.y < 0.4) return back * 0.8;
  float row = floor((q.y - 0.4) / 0.7);
  float up = (q.y - 0.4) - row * 0.7;
  if (row > 2.5) return back;
  if (up < 0.04) return vec3(0.66, 0.48, 0.30);
  float place = floor(q.x / 0.6);
  float own = h1(place + row * 19.0 + seed);
  vec2 at = vec2((fract(q.x / 0.6) - 0.5) * 0.6, up - 0.04);
  float tall = 0.2 + own * 0.26;
  float wide = (0.09 + 0.07 * h1(own * 97.0)) * (0.65 + 0.35 * sin(clamp(at.y / tall, 0.0, 1.0) * 3.1416));
  if (own < 0.12 || at.y > tall || abs(at.x) > wide) return back;
  return pick(h1(own * 53.0), vec3(0.88, 0.80, 0.66), vec3(0.72, 0.38, 0.24), vec3(0.44, 0.56, 0.50), vec3(0.90, 0.72, 0.36)) * (1.0 - 1.6 * abs(at.x));
}

void main() {
  vec3 N = normalize(vNormalW);
  vec3 T = normalize(vec3(N.z, 0.0, -N.x));
  vec3 V = normalize(vWorld - cameraPosition);
  float W = vRoomBox.x;
  float H = vRoomBox.y;
  float D = vRoomBox.z;
  float style = vStyle;
  float cell = floor(vRoomUv.x / W);
  /* Snapped: the seed is constant over a quad, but interpolation can wobble its last bits. */
  float seed = floor(vRoomBox.w + 0.5) + cell * 17.0;
  float r0 = h1(seed);
  float r1 = h1(seed + 3.7);
  float r2 = h1(seed + 9.1);
  float r3 = h1(seed + 21.3);

  /* Room space, metres: x across, y up from the floor, z into the room. */
  vec3 p = vec3(vRoomUv.x - cell * W, vRoomUv.y, 0.0);
  vec3 d = vec3(dot(V, T), V.y, -dot(V, N));
  d.x = abs(d.x) < 1e-4 ? 1e-4 : d.x;
  d.y = abs(d.y) < 1e-4 ? 1e-4 : d.y;
  d.z = max(d.z, 1e-3);
  float tx = (d.x > 0.0 ? W - p.x : -p.x) / d.x;
  float ty = (d.y > 0.0 ? H - p.y : -p.y) / d.y;
  float tz = D / d.z;
  float t = min(tx, min(ty, tz));
  vec3 hit = p + d * t;

  /* What the room is made of. */
  vec3 wallCol;
  vec3 floorCol;
  vec3 ceilCol = vec3(0.86, 0.85, 0.82);
  vec3 furnCol;
  vec3 lo;
  vec3 hi;
  if (style < 0.5) {
    wallCol = pick(r0, vec3(0.80, 0.76, 0.69), vec3(0.72, 0.74, 0.72), vec3(0.62, 0.66, 0.60), vec3(0.78, 0.72, 0.66));
    floorCol = pick(r1, vec3(0.42, 0.29, 0.18), vec3(0.55, 0.42, 0.29), vec3(0.33, 0.25, 0.19), vec3(0.62, 0.55, 0.46));
    furnCol = pick(r2, vec3(0.22, 0.25, 0.30), vec3(0.45, 0.40, 0.33), vec3(0.30, 0.34, 0.26), vec3(0.52, 0.30, 0.22));
    lo = vec3(W * 0.22, 0.0, D - 1.0);
    hi = vec3(W * 0.78, 0.82, D - 0.05);
  } else if (style < 1.5) {
    wallCol = vec3(0.78, 0.79, 0.80);
    floorCol = vec3(0.30, 0.32, 0.36);
    furnCol = vec3(0.86, 0.86, 0.84);
    lo = vec3(0.3, 0.0, 1.4);
    hi = vec3(W - 0.3, 0.74, 2.2);
  } else if (style < 2.5) {
    wallCol = vec3(0.90, 0.89, 0.87);
    floorCol = vec3(0.74, 0.73, 0.70);
    furnCol = pick(r2, vec3(0.35, 0.28, 0.22), vec3(0.85, 0.85, 0.83), vec3(0.18, 0.18, 0.2), vec3(0.6, 0.5, 0.38));
    lo = vec3(W * 0.3, 0.0, D * 0.55);
    hi = vec3(W * 0.7, 1.0, D * 0.55 + 0.9);
  } else if (style < 3.5) {
    wallCol = vec3(0.45, 0.36, 0.28);
    floorCol = vec3(0.80, 0.78, 0.74);
    furnCol = vec3(0.88, 0.86, 0.82);
    lo = vec3(W * 0.3, 0.0, D * 0.6);
    hi = vec3(W * 0.7, 1.1, D * 0.6 + 1.0);
  } else {
    wallCol = vec3(0.66, 0.66, 0.64);
    floorCol = vec3(0.55, 0.55, 0.53);
    furnCol = vec3(0.30, 0.31, 0.33);
    lo = vec3(0.2, 0.0, 0.6);
    hi = vec3(W - 0.2, 0.05, 1.0);
  }

  vec3 col;
  float lightReach;
  if (t == tz) {
    col = wallCol;
    /* Something on the back wall: a picture, a shelf of stock, a lit panel. */
    vec2 q = hit.xy;
    if (style < 0.5 && abs(q.x - W * (0.35 + r3 * 0.3)) < 0.45 && abs(q.y - 1.55) < 0.32) {
      col = abs(q.x - W * (0.35 + r3 * 0.3)) < 0.4 && abs(q.y - 1.55) < 0.27 ? pick(r1, vec3(0.7, 0.55, 0.35), vec3(0.3, 0.45, 0.55), vec3(0.75, 0.72, 0.65), vec3(0.4, 0.5, 0.35)) : vec3(0.08);
    }
    if (style > 1.5 && style < 2.5) col = shopBack(q, seed, floor(h1(floor(vRoomBox.w + 0.5) + 57.3) * 3.0), col);
    lightReach = 1.0 - 0.45 * (hit.z / D);
  } else if (t == tx) {
    col = wallCol * 0.82;
    lightReach = 1.0 - 0.45 * (hit.z / D);
  } else if (d.y > 0.0) {
    col = ceilCol;
    if (style > 0.5 && style < 1.5) {
      vec2 g = fract(vec2(hit.x, hit.z) / vec2(1.2, 1.8));
      col = (g.x > 0.15 && g.x < 0.85 && g.y > 0.3 && g.y < 0.7) ? vec3(1.6, 1.58, 1.5) : col;
    }
    lightReach = 1.0;
  } else {
    col = floorCol;
    if (style < 0.5) col *= 0.88 + 0.12 * h1(floor(hit.x / 0.19) + floor(hit.z / 1.4) * 7.0);
    if (style < 0.5 && abs(hit.x - W * 0.5) < W * 0.3 && hit.z > D * 0.25 && hit.z < D * 0.7) col = pick(r3, vec3(0.62, 0.58, 0.52), vec3(0.35, 0.36, 0.42), vec3(0.55, 0.45, 0.4), vec3(0.7, 0.68, 0.62));
    lightReach = 1.0 - 0.4 * (hit.z / D);
  }

  vec3 fn;
  float tf = boxHit(p, d, lo, hi, fn);
  if (tf > 0.0 && tf < t) {
    col = furnCol * (fn.y > 0.5 ? 1.1 : fn.z < -0.5 ? 0.85 : 0.7);
    lightReach = 0.9;
  }

  /* Light: a little daylight reaches in; a lit room glows warm by its own hours. */
  float chance = style < 0.5 ? (uHour > 23.5 || uHour < 6.0 ? 0.12 : 0.6)
    : style < 1.5 ? (uHour > 20.0 || uHour < 7.0 ? 0.18 : 0.85)
    : style < 2.5 ? (uHour > 22.0 || uHour < 7.0 ? 0.0 : 1.0)
    : style < 3.5 ? 1.0 : 0.9;
  float lit = step(h1(seed + 41.7), chance);
  vec3 lamp = style < 0.5 ? vec3(1.0, 0.78, 0.52) : style < 1.5 ? vec3(0.92, 0.95, 1.0) : vec3(1.0, 0.92, 0.80);
  vec3 outCol = col * lightReach * (vec3(uDaylight * 0.2) + lit * lamp * mix(0.08, 1.35, uNight));

  /* At the glass: blinds or curtains, lit from behind at night. */
  float blindDown = style < 1.5 ? r1 * 0.7 * step(0.35, r2) : 0.0;
  float blindEdge = 1.0 - blindDown;
  float atGlassY = style < 0.5 ? vQuadUv.y : p.y / H;
  if (atGlassY > blindEdge) {
    /* Slats fade to their average where they would shimmer. */
    float slatFade = clamp(fwidth(p.y * 16.0) * 1.5, 0.0, 1.0);
    float slat = mix(0.82 + 0.18 * step(0.5, fract(p.y * 16.0)), 0.91, slatFade);
    vec3 blind = pick(r3, vec3(0.86, 0.84, 0.78), vec3(0.70, 0.70, 0.68), vec3(0.55, 0.50, 0.44), vec3(0.88, 0.88, 0.86));
    outCol = blind * slat * (uDaylight * 0.3 + lit * lamp * mix(0.04, 0.9, uNight));
  }
  if (style < 0.5 && r0 > 0.45) {
    float side = min(vQuadUv.x, 1.0 - vQuadUv.x);
    if (side < 0.1 + r2 * 0.06) {
      float foldFade = clamp(fwidth(vQuadUv.x * 140.0) * 0.5, 0.0, 1.0);
      float fold = mix(0.8 + 0.2 * sin(vQuadUv.x * 140.0), 0.8, foldFade);
      vec3 fabric = pick(r2, vec3(0.80, 0.76, 0.68), vec3(0.45, 0.48, 0.52), vec3(0.62, 0.52, 0.42), vec3(0.85, 0.83, 0.80));
      outCol = fabric * fold * (uDaylight * 0.3 + lit * lamp * mix(0.04, 1.0, uNight));
    }
  }
  gl_FragColor = vec4(outCol, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

interface Clock {
  readonly value: number;
}

/**
 * The time uniforms are the caller's own objects, not copies, so a material
 * built after the hour was set still reads the hour (a merge would clone them).
 */
export function interiorMaterial(night: Clock, hour: Clock, daylight: Clock): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      ...UniformsUtils.merge([UniformsLib.fog]),
      uNight: night,
      uHour: hour,
      uDaylight: daylight,
    },
    vertexShader: vertex,
    fragmentShader: fragment,
    fog: true,
  });
}
