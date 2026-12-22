/**
 * The photographer's face light: a large, soft light on the raccoons he
 * names and on nothing else. A lamp hung in the scene would light the wall
 * and the snow too; this one is worked out in the raccoon's own material, so
 * the picture behind him does not change by one pixel.
 *
 * It comes from a source the picture already has: the place given, or the
 * scene's own lamp that does the most for his face, in that lamp's colour.
 * It wraps round the head and is gone by the hips.
 */

import {
  Bone,
  type Camera,
  Color,
  type Light,
  type Material,
  MeshStandardMaterial,
  Mesh,
  type Object3D,
  PointLight,
  type Scene,
  SpotLight,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from 'three';

export interface FaceLight {
  /** Where the light we see comes from, metres. Left out: the scene's nearest strong lamp. */
  readonly from?: readonly [number, number, number];
  /** That source's colour. Left out: the lamp's own, or warm white. */
  readonly color?: string;
  /** 1 is a face lit by a table lamp a metre away. */
  readonly strength?: number;
  /** Whose faces, by id. Left out: everybody in the cast. */
  readonly who?: readonly string[];
}

/** What strength 1 puts on a face turned straight to the light. */
const LEVEL = 3.2;
/** Metres from the middle of the head: full to the first, none past the second. */
const REACH = [0.34, 0.95] as const;
const WARM = new Color('#ffe2bd');

interface Held {
  readonly toward: { value: Vector3 };
  readonly head: { value: Vector3 };
  readonly tint: { value: Color };
}

const patched = new WeakMap<Material, Held>();

const DECLARED = /* glsl */ `
uniform vec3 stillFaceToward;
uniform vec3 stillFaceHead;
uniform vec3 stillFaceTint;
`;
/* All in the camera's space. The square of the wrapped cosine rolls off like a wide, close source. */
const LIT = /* glsl */ `
{
  float stillTurn = clamp((dot(normal, stillFaceToward) + 0.4) / 1.4, 0.0, 1.0);
  float stillNear = 1.0 - smoothstep(${REACH[0].toFixed(2)}, ${REACH[1].toFixed(2)}, distance(-vViewPosition, stillFaceHead));
  reflectedLight.directDiffuse += stillFaceTint * (stillTurn * stillTurn * stillNear * RECIPROCAL_PI * (1.0 - metalnessFactor)) * diffuseColor.rgb;
}
`;

function patch(material: Material): Held {
  const known = patched.get(material);
  if (known !== undefined) return known;
  const held: Held = {
    toward: { value: new Vector3(0, 0, 1) },
    head: { value: new Vector3() },
    tint: { value: new Color(0, 0, 0) },
  };
  /* His face, fur and cloth are patches on the same material: theirs first, then this. */
  const before = material.onBeforeCompile.bind(material);
  const text = material.onBeforeCompile.toString();
  /* three's own key is the text of `onBeforeCompile`, which from here on is this one for everybody. */
  const key = material.customProgramCacheKey.bind(material);
  const plain = !Object.hasOwn(material, 'customProgramCacheKey');
  material.customProgramCacheKey = () => `${plain ? text : key()}|still-face`;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer) => {
    before(shader, renderer);
    shader.uniforms['stillFaceToward'] = held.toward;
    shader.uniforms['stillFaceHead'] = held.head;
    shader.uniforms['stillFaceTint'] = held.tint;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${DECLARED}void main() {`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${LIT}`);
  };
  material.needsUpdate = true;
  patched.set(material, held);
  return held;
}

const lampAt = new Vector3();

/** What a lamp does at `spot`, as the eye weighs it. */
function worth(lamp: PointLight | SpotLight, spot: Vector3): number {
  lamp.getWorldPosition(lampAt);
  const far = lampAt.distanceTo(spot);
  if (lamp.distance > 0 && far > lamp.distance) return 0;
  const { r, g, b } = lamp.color;
  return (lamp.intensity * (0.2126 * r + 0.7152 * g + 0.0722 * b)) / Math.max(0.25, far * far);
}

/** The scene's lamp that does the most for this head; the photographer's own are not asked. */
export function bestLamp(scene: Object3D, head: Vector3): Light | null {
  let best: Light | null = null;
  let most = 0;
  scene.traverseVisible((node) => {
    if (!(node instanceof PointLight || node instanceof SpotLight)) return;
    if (node.name === 'still-fill') return;
    const now = worth(node, head);
    if (now > most) {
      most = now;
      best = node;
    }
  });
  return best;
}

function headOf(root: Object3D): Object3D | null {
  let found: Object3D | null = null;
  root.traverse((node) => {
    if (found === null && node instanceof Bone && /head$/i.test(node.name)) found = node;
  });
  return found;
}

const head = new Vector3();
const from = new Vector3();

/** Sets the light for this frame's pose and lens; called just before the frame is drawn. */
export function lightFaces(
  scene: Scene,
  cast: Object3D,
  camera: Camera,
  light: FaceLight | undefined,
): void {
  camera.updateMatrixWorld();
  for (const one of cast.children) {
    const id = one.name.replace('still-', '');
    const on = light !== undefined && (light.who === undefined || light.who.includes(id));
    const bone = on ? headOf(one) : null;
    let lamp: Light | null = null;
    if (light !== undefined && bone !== null) {
      bone.getWorldPosition(head);
      lamp = light.from === undefined ? bestLamp(scene, head) : null;
      if (light.from !== undefined) from.set(...light.from);
      else if (lamp !== null) lamp.getWorldPosition(from);
      /* No lamp at all: from beside the lens, a little above, as daylight in a room falls. */
      else from.set(-0.6, 0.7, 0.2).applyMatrix4(camera.matrixWorld);
    }
    one.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const worn = (node as Mesh).material;
      for (const material of Array.isArray(worn) ? worn : [worn]) {
        if (!(material instanceof MeshStandardMaterial)) continue;
        /* One never lit is left exactly as the game made it. */
        const held = bone === null ? patched.get(material) : patch(material);
        if (held === undefined) continue;
        if (bone === null || light === undefined) {
          held.tint.value.setRGB(0, 0, 0);
          continue;
        }
        held.head.value.copy(head).applyMatrix4(camera.matrixWorldInverse);
        held.toward.value
          .copy(from)
          .applyMatrix4(camera.matrixWorldInverse)
          .sub(held.head.value)
          .normalize();
        if (light.color === undefined) held.tint.value.copy(lamp?.color ?? WARM);
        else held.tint.value.set(light.color);
        held.tint.value.multiplyScalar(LEVEL * (light.strength ?? 1));
      }
    });
  }
}
