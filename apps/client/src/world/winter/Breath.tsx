/**
 * Breath in the cold (`WINTER.breath`): every raccoon near the lens breathes
 * out a small soft cloud now and then, which drifts forward, rises, swells
 * and fades. One draw call for the whole street.
 *
 * Whose breath is drawn comes from `heads`, read every frame: the player,
 * the crowd, a staged scene's cast. Each raccoon keeps its own beat, set by
 * its id, so a crowd never breathes in step. Everything runs off the frame's
 * own clock, so a frame-stepped recording draws the same clouds twice.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, ShaderMaterial } from 'three';
import { WINTER } from '@roomate/content';

/** A raccoon who breathes: where it stands and which way it faces (radians, 0 is +Z). */
export interface Breather {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  /** Feet height, when not on the ground. */
  readonly y?: number;
  /** Height against an adult, 1 for an adult. */
  readonly scale?: number;
}

const B = WINTER.breath;
/** Each cloud is three soft puffs, a little apart, so it reads as vapour. */
const PUFFS = 3;

/** A stable beat offset in [0, 1) from an id. */
function beatOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

const VERTEX = `
attribute float aAge;
attribute float aSeed;
uniform float uPx;
uniform float uStart;
uniform float uEnd;
varying float vFade;
void main() {
  float k = clamp(aAge, 0.0, 1.0);
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * view;
  float size = mix(uStart, uEnd, sqrt(k)) * (0.8 + 0.4 * aSeed);
  gl_PointSize = uPx * size / max(0.2, -view.z);
  vFade = aAge < 0.0 || aAge > 1.0 ? 0.0 : smoothstep(0.0, 0.12, k) * (1.0 - k) * (1.0 - k);
}`;

const FRAGMENT = `
uniform float uOpacity;
varying float vFade;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = (1.0 - smoothstep(0.2, 1.0, d)) * vFade * uOpacity;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vec3(0.94, 0.96, 1.0), a);
}`;

interface Cloud {
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  born: number;
}

export function Breath({
  heads,
  viewerRef,
}: {
  /** Who is breathing this frame. */
  readonly heads: () => Iterable<Breather>;
  /** Where the lens is: only raccoons near it breathe. */
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
}): React.JSX.Element {
  const { geometry, material, clouds } = useMemo(() => {
    const g = new BufferGeometry();
    const count = B.pool * PUFFS;
    g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('aAge', new BufferAttribute(new Float32Array(count).fill(-1), 1));
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) seeds[i] = ((i * 37) % 17) / 17;
    g.setAttribute('aSeed', new BufferAttribute(seeds, 1));
    const m = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uPx: { value: 900 },
        uStart: { value: B.startM },
        uEnd: { value: B.endM },
        uOpacity: { value: B.opacity },
      },
    });
    return { geometry: g, material: m, clouds: [] as Cloud[] };
  }, []);
  /** When each raccoon last breathed out, by id. */
  const last = useRef(new Map<string, number>());

  useFrame(({ clock, size, viewport }) => {
    const t = clock.elapsedTime;
    const uPx = material.uniforms.uPx;
    if (uPx !== undefined) uPx.value = size.height * viewport.dpr * 0.9;
    const view = viewerRef.current;
    const near = B.nearM * B.nearM;
    for (const head of heads()) {
      const dx = head.x - view.x;
      const dz = head.z - view.z;
      if (dx * dx + dz * dz > near) continue;
      /* Breathe out on this raccoon's own beat. */
      const beat = Math.floor(t / B.everyS + beatOf(head.id));
      if (last.current.get(head.id) === beat) continue;
      last.current.set(head.id, beat);
      const scale = head.scale ?? 1;
      const ahead = B.aheadM * scale;
      clouds.push({
        x: head.x + Math.sin(head.facing) * ahead,
        y: (head.y ?? 0) + B.mouthM * scale,
        z: head.z + Math.cos(head.facing) * ahead,
        dx: Math.sin(head.facing),
        dz: Math.cos(head.facing),
        born: t,
      });
    }
    while (clouds.length > B.pool || (clouds[0] !== undefined && t - clouds[0].born > B.lifeS)) {
      clouds.shift();
    }
    const position = geometry.getAttribute('position');
    const age = geometry.getAttribute('aAge');
    for (let c = 0; c < B.pool; c += 1) {
      const cloud = clouds[c];
      for (let p = 0; p < PUFFS; p += 1) {
        const i = c * PUFFS + p;
        if (cloud === undefined) {
          age.setX(i, -1);
          continue;
        }
        const k = (t - cloud.born) / B.lifeS;
        const spread = 0.04 * p;
        const out = B.driftM * Math.sqrt(Math.max(0, k)) + spread;
        position.setXYZ(
          i,
          cloud.x + cloud.dx * out + cloud.dz * spread * (p - 1),
          cloud.y + B.riseM * k + spread * 0.5,
          cloud.z + cloud.dz * out - cloud.dx * spread * (p - 1),
        );
        age.setX(i, k - p * 0.06);
      }
    }
    position.needsUpdate = true;
    age.needsUpdate = true;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />;
}
