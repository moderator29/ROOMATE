/**
 * The sea closes round what stands in it: a thin broken ring of foam at the
 * water's own surface round a chair and a pair of shins. The ring is drawn
 * by the sea itself, in the shader it already has, so it rides every wave.
 * The photographer's stage only; the sea is put back when the shot is over.
 */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Mesh, ShaderMaterial, Vector3 } from 'three';

/** Where on the ground, and how wide: metres. */
export interface WaterRing {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

const MOST = 4;
const BRIGHT = '2.4';
/** Where the sea lays its foam on: the ring goes on straight after, brighter, or dusk swallows it. */
const FOAM_LINE = 'colour = mix(colour, uFoam * foamLight, foam * 0.92);';
const RINGS_GLSL = /* glsl */ `
  uniform vec3 uFilmRings[${String(MOST)}];
  float filmRings(vec2 p, float lace) {
    float foam = 0.0;
    for (int i = 0; i < ${String(MOST)}; i += 1) {
      vec3 ring = uFilmRings[i];
      if (ring.z <= 0.0) continue;
      vec2 off = p - ring.xy;
      float turn = atan(off.y, off.x);
      float edge = ring.z * (1.0 + 0.09 * sin(turn * 3.0 + uTime * 1.4) + 0.05 * sin(turn * 7.0 - uTime * 2.1));
      float d = length(off) - edge;
      float lip = smoothstep(-0.1, 0.0, d) * (1.0 - smoothstep(0.0, 0.14, d));
      /* And the ripple it sends out, fainter. */
      float out2 = abs(d - 0.24 - 0.05 * sin(uTime * 1.7));
      lip = max(lip * (0.45 + 0.55 * lace), 0.35 * (1.0 - smoothstep(0.0, 0.05, out2)));
      foam = max(foam, lip);
    }
    return foam;
  }
  void main() {`;

function isSea(material: unknown): material is ShaderMaterial {
  return (
    material instanceof ShaderMaterial &&
    material.uniforms.uFoam !== undefined &&
    material.fragmentShader.includes(FOAM_LINE)
  );
}

export function WaterRings({ rings }: { readonly rings: readonly WaterRing[] }): null {
  const scene = useThree((state) => state.scene);
  const seas = useRef(new Map<ShaderMaterial, string>());
  const at = useRef(Array.from({ length: MOST }, () => new Vector3()));
  /* The sea may load after the stage, so it is looked for until it is there. */
  useFrame(() => {
    at.current.forEach((ring, i) => {
      const one = rings[i];
      ring.set(one?.x ?? 0, one?.z ?? 0, one?.radius ?? 0);
    });
    if (seas.current.size > 0) return;
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const material: unknown = node.material;
      if (!isSea(material) || seas.current.has(material)) return;
      seas.current.set(material, material.fragmentShader);
      material.uniforms.uFilmRings = { value: at.current };
      material.fragmentShader = material.fragmentShader
        .replace('void main() {', RINGS_GLSL)
        .replace(
          FOAM_LINE,
          `${FOAM_LINE}\n    colour = mix(colour, uFoam * foamLight * ${BRIGHT}, filmRings(wp.xz, fine) * 0.9);`,
        );
      material.needsUpdate = true;
    });
  });
  useEffect(() => {
    const changed = seas.current;
    return () => {
      for (const [material, own] of changed) {
        material.fragmentShader = own;
        material.needsUpdate = true;
      }
      changed.clear();
    };
  }, []);
  return null;
}
