/**
 * The wet seen from inside a home (the founder, 16 December: rain and snow
 * "outside the flat windows"): water on the glass, drops running down it
 * and beads that cling, and the rain (and in sleet the snow) falling past
 * outside.
 *
 * The glass is one merged sheet over every window, drawn by one shader, so
 * however many windows a home has the water on them is one draw call. The
 * fall outside is the street's own (`Rainfall`, `Snowfall`) in a box round
 * the home with the home's plan cut out of it, so nothing falls indoors.
 * Mounted only on a wet day (`isWetWeather`); on a dry one it is nothing.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  DoubleSide,
  Matrix4,
  PlaneGeometry,
  ShaderMaterial,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SLEET, isWetWeather, type InteriorObjectDef } from '@roomate/content';
import { useGameStore } from '../game/store.ts';
import { weatherToday } from '../world/weatherNow.ts';
import { Rainfall } from '../world/winter/Rainfall.tsx';
import { Snowfall } from '../world/winter/Snowfall.tsx';
import type { FallRegion } from '../world/winter/fallRegion.ts';

const DEG = Math.PI / 180;
/** How far outside the plan the weather falls, metres, and how high it reaches. */
const AROUND_M = 6;
const HIGH_M = 9;

const VERTEX = /* glsl */ `
attribute vec3 aGlass;
varying vec3 vGlass;
void main() {
  vGlass = aGlass;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}
`;

const W = SLEET.window;

const FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
varying vec3 vGlass;
float glassHash( vec2 p ) {
  p = fract( p * vec2( 233.34, 851.73 ) );
  p += dot( p, p + 23.45 );
  return fract( p.x * p.y );
}
void main() {
  vec2 cells = vec2( ${W.cellsPerM[0].toFixed(1)}, ${W.cellsPerM[1].toFixed(1)} );
  /* x across the glass, y up it, in metres; z is the window's own seed. */
  vec2 g = vGlass.xy * cells + vGlass.z * 17.0;
  float column = floor( g.x );
  float seed = glassHash( vec2( column, vGlass.z ) );
  /* Running drops: each column slides at its own pace, down the glass. */
  float pace = 1.0 / mix( ${W.runS[1].toFixed(2)}, ${W.runS[0].toFixed(2)}, seed );
  float y = g.y + uTime * pace + seed * 9.0;
  float row = floor( y );
  vec2 inCell = vec2( fract( g.x ) - 0.5, fract( y ) );
  /* A running drop wanders a little as it finds its way down. */
  inCell.x += sin( y * 3.1 + seed * 6.0 ) * 0.12;
  float live = step( glassHash( vec2( column, row ) + 0.37 ), ${W.running.toFixed(2)} );
  vec2 toDrop = vec2( inCell.x * cells.y / cells.x, inCell.y - 0.25 ) * vec2( 1.0, 0.8 );
  float drop = smoothstep( 0.1, 0.06, length( toDrop ) ) * live;
  /* The wet trail it leaves above itself, thinning out. */
  float trail = smoothstep( 0.05, 0.015, abs( inCell.x ) ) * smoothstep( 0.25, 0.4, inCell.y ) * ( 1.0 - inCell.y ) * live;
  /* Beads that cling where they landed, on a finer grid, never moving. */
  vec2 fine = vGlass.xy * cells * 2.7 + vGlass.z * 5.0;
  vec2 fineCell = floor( fine );
  vec2 at = vec2( glassHash( fineCell ), glassHash( fineCell + 4.1 ) ) * 0.6 + 0.2;
  float size = 0.06 + glassHash( fineCell + 9.7 ) * 0.1;
  float bead = smoothstep( size, size * 0.55, length( fract( fine ) - at ) ) * step( glassHash( fineCell + 2.3 ), 0.55 );
  float water = max( max( drop, bead * 0.8 ), trail * 0.45 );
  /* Light caught on the top of a drop, the glass behind it a shade darker. */
  vec3 colour = mix( vec3( 0.62, 0.68, 0.76 ), vec3( 0.97, 0.98, 1.0 ), smoothstep( 0.0, -0.08, toDrop.y ) * drop + bead * 0.4 );
  gl_FragColor = vec4( colour, water * uOpacity );
}
`;

/** One sheet of water on the outer face of each window's glass. */
function glassSheet(windows: readonly InteriorObjectDef[]): BufferGeometry | null {
  const sheets: BufferGeometry[] = [];
  const place = new Matrix4();
  const turn = new Matrix4();
  windows.forEach((o, index) => {
    const w = o.width;
    const h = o.height;
    const plane = new PlaneGeometry(w, h, 1, 1);
    /* `glazing` holds its glass in the middle of the wall; `window` a little in. */
    const glassZ = o.kind === 'glazing' ? -0.012 : o.depth * 0.1 - 0.016;
    plane.translate(0, h / 2, glassZ);
    const count = plane.getAttribute('position').count;
    const glass = new Float32Array(count * 3);
    const uv = plane.getAttribute('uv');
    for (let i = 0; i < count; i += 1) {
      glass[i * 3] = uv.getX(i) * w;
      glass[i * 3 + 1] = uv.getY(i) * h;
      glass[i * 3 + 2] = index * 0.37 + 0.11;
    }
    plane.setAttribute('aGlass', new BufferAttribute(glass, 3));
    turn.makeRotationY(o.rotation * DEG);
    place.makeTranslation(o.x, o.elevation ?? 0, o.z).multiply(turn);
    plane.applyMatrix4(place);
    sheets.push(plane);
  });
  if (sheets.length === 0) return null;
  const merged = mergeGeometries(sheets);
  for (const sheet of sheets) sheet.dispose();
  return merged;
}

export interface WindowRainProps {
  readonly windows: readonly InteriorObjectDef[];
  /** The home's plan: nothing falls over it. */
  readonly bounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
}

export function WindowRain({ windows, bounds }: WindowRainProps): React.JSX.Element | null {
  const day = useGameStore((state) => state.clock.day);
  const weather = useMemo(() => weatherToday(day).id, [day]);
  if (!isWetWeather(weather)) return null;
  return <WetWindows windows={windows} bounds={bounds} sleet={weather === 'sleet'} />;
}

function WetWindows({
  windows,
  bounds,
  sleet,
}: WindowRainProps & { readonly sleet: boolean }): React.JSX.Element {
  const geometry = useMemo(() => glassSheet(windows), [windows]);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: { uTime: { value: 0 }, uOpacity: { value: W.opacity } },
      }),
    [],
  );
  const region = useMemo<FallRegion>(() => {
    const { minX, maxX, minZ, maxZ } = bounds;
    return {
      centre: [(minX + maxX) / 2, HIGH_M / 2 - 2, (minZ + maxZ) / 2],
      size: [maxX - minX + AROUND_M * 2, HIGH_M, maxZ - minZ + AROUND_M * 2],
      hole: [minX - 0.05, minZ - 0.05, maxX + 0.05, maxZ + 0.05],
    };
  }, [bounds]);

  useEffect(
    () => () => {
      geometry?.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((_, delta) => {
    const time = material.uniforms.uTime;
    if (time !== undefined) time.value += Math.min(delta, 0.1);
  });

  return (
    <group>
      {geometry === null ? null : <mesh geometry={geometry} material={material} renderOrder={9} />}
      <Rainfall region={region} />
      {sleet ? (
        <Snowfall amount={SLEET.flakeShare} fallScale={SLEET.flakeFallScale} region={region} />
      ) : null}
    </group>
  );
}
