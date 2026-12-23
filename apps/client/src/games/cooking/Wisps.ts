/**
 * Smoke off food that is catching: a thin thread from each piece that
 * wavers, curls over and is gone a hand's breadth up. One draw for all.
 */

import {
  DoubleSide,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type Vector3Like,
} from 'three';

const MOST = 6;
const TALL = 0.26;

const VERTEX = `
uniform float time;
varying vec2 vAt;
void main() {
  vAt = uv;
  float own = instanceMatrix[3].x * 41.0 + instanceMatrix[3].z * 67.0;
  float t = uv.y;
  /* It leaves straight and wanders more the higher it is, and curls over at the end. */
  float bend = sin(t * 6.0 - time * 1.7 + own) * 0.016 * t
    + sin(t * 15.0 - time * 2.9 + own) * 0.007 * t
    + sin(own + time * 0.4) * 0.03 * t * t;
  float wide = mix(0.004, 0.017, t);
  vec3 spot = vec3(position.x * wide + bend, t * ${TALL.toFixed(2)}, 0.0);
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(spot, 1.0);
}`;

const FRAGMENT = `
uniform float time;
uniform float left;
varying vec2 vAt;
void main() {
  float across = 1.0 - abs(vAt.x * 2.0 - 1.0);
  float t = vAt.y;
  /* Thicker and thinner along it, moving up. */
  float strands = 0.65 + 0.35 * sin(t * 19.0 - time * 5.0);
  float alpha = smoothstep(0.0, 0.7, across) * smoothstep(0.0, 0.08, t) * pow(max(1.0 - t, 0.0), 1.3);
  gl_FragColor = vec4(vec3(0.72, 0.7, 0.72), alpha * strands * 0.62 * left);
}`;

export class Wisps {
  readonly #time = { value: 0 };
  readonly #left = { value: 1 };
  readonly mesh: InstancedMesh<PlaneGeometry, ShaderMaterial>;

  constructor() {
    const material = new ShaderMaterial({
      uniforms: { time: this.#time, left: this.#left },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
    this.mesh = new InstancedMesh(new PlaneGeometry(2, 1, 2, 22), material, MOST);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }

  /** `from` holds x, y, z of each smoking piece; `left` is how much of it is left, 1 to nothing. */
  draw(from: readonly number[], left: number, time: number, camera: Vector3Like): void {
    this.#time.value = time;
    this.#left.value = left;
    this.mesh.count = left <= 0 ? 0 : Math.min(MOST, from.length / 3);
    for (let i = 0; i < this.mesh.count; i += 1) {
      const [x = 0, y = 0, z = 0] = from.slice(i * 3, i * 3 + 3);
      place.makeRotationY(Math.atan2(camera.x - x, camera.z - z));
      place.setPosition(spot.set(x, y + 0.02, z));
      this.mesh.setMatrixAt(i, place);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}

const place = new Matrix4();
const spot = new Vector3();
