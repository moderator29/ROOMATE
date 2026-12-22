import { CHARACTERS } from '@roomate/content';
import { AnimationMixer, SkinnedMesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { authoredClips } from './clips/authorClips.ts';
import { onTheMark } from './clips/onTheMark.ts';
import { faceOf, loadFile } from './clips/posedBody.testkit.ts';
import { mendWeights } from './tailWeights.ts';

/** Arms at his sides, walking, and an arm over his head; the time is a share of the clip. */
const POSES = [
  ['idle', 0],
  ['walk', 0.25],
  ['walk', 0.75],
  ['cheer', 0.5],
  ['marshal', 0.5],
] as const;

/** The most any edge may be drawn out past its modelled length, as a share of his height. */
const RUFF_MOST = 0.035;
/** Where the ruff meets the shirt and the shirt the sleeve. */
const SEAM_MOST = 0.05;
/** The Landlord's coarse armpit pulls this far with his arm up, whoever holds his ruff. */
const LANDLORD_SEAM = 0.09;
/** Skin the head has this much of, at either end of an edge, is face or ruff. */
const RUFF = 0.2;
const LEG = /(UpLeg|Leg|Foot|ToeBase)$/;

/** Two legs that step while the tail between them only sways. */
const STEPS = [
  ['walk', 0.25],
  ['walk', 0.75],
] as const;
/** Both thighs swung up in front of it: the most a tail's root is asked to do. */
const SAT = [['seated', 0]] as const;
const STEP_MOST = 0.035;
const SAT_MOST = 0.105;

type Part = 'ruff' | 'seam' | 'leg';

interface Edge {
  readonly a: number;
  readonly b: number;
  readonly built: number;
  readonly part: Part;
}

/** How far the worst edge of each part is drawn out in any of the poses, as shares of his height. */
async function drawnOut(
  url: string,
  poses: readonly (readonly [clip: string, share: number])[],
): Promise<Readonly<Record<Part, number>>> {
  const gltf = await loadFile(url);
  mendWeights(gltf.scene);
  const clips = [
    ...onTheMark(gltf.animations),
    ...authoredClips(gltf.scene, gltf.animations, faceOf(url)),
  ];
  const meshes: SkinnedMesh[] = [];
  gltf.scene.traverse((node) => {
    if (node instanceof SkinnedMesh) meshes.push(node as SkinnedMesh);
  });
  const worst = { ruff: 0, seam: 0, leg: 0 };
  for (const mesh of meshes) {
    const { geometry } = mesh;
    const { index } = geometry;
    if (index === null) continue;
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox ?? { min: new Vector3(), max: new Vector3(0, 1, 0) };
    const tall = max.y - min.y;
    const names = mesh.skeleton.bones.map((bone) => bone.name.replace(/:/g, ''));
    const weights = geometry.getAttribute('skinWeight');
    const joints = geometry.getAttribute('skinIndex');
    const position = geometry.getAttribute('position');
    const held = (vertex: number, bones: RegExp): number => {
      let sum = 0;
      for (let s = 0; s < 4; s += 1)
        if (bones.test(names[joints.getComponent(vertex, s)] ?? ''))
          sum += weights.getComponent(vertex, s);
      return sum;
    };
    const edges: Edge[] = [];
    const p = new Vector3();
    const q = new Vector3();
    for (let i = 0; i < index.count; i += 1) {
      const a = index.getX(i);
      const b = index.getX(i % 3 === 2 ? i - 2 : i + 1);
      const ruff = Math.max(held(a, /Head$/), held(b, /Head$/)) >= RUFF;
      const arm = Math.max(held(a, /Arm$/), held(b, /Arm$/)) > 0.05;
      const leg =
        Math.max(held(a, LEG), held(b, LEG)) > 0.05 && position.getY(a) < min.y + tall / 2;
      if (!ruff && !arm && !leg) continue;
      const built = p
        .fromBufferAttribute(position, a)
        .distanceTo(q.fromBufferAttribute(position, b));
      edges.push({ a, b, built, part: ruff ? 'ruff' : arm ? 'seam' : 'leg' });
    }
    for (const [name, share] of poses) {
      const clip = clips.find((c) => c.name === name);
      if (clip === undefined) throw new Error(`${url} has no ${name}`);
      const mixer = new AnimationMixer(gltf.scene);
      mixer.clipAction(clip).play();
      mixer.setTime(share * clip.duration);
      gltf.scene.updateMatrixWorld(true);
      for (const { a, b, built, part } of edges) {
        const long = mesh.getVertexPosition(a, p).distanceTo(mesh.getVertexPosition(b, q));
        worst[part] = Math.max(worst[part], (long - built) / tall);
      }
      mixer.stopAllAction();
      mixer.uncacheRoot(gltf.scene);
    }
  }
  return worst;
}

const CAST = CHARACTERS.flatMap(({ id, model }) => (model === null ? [] : [{ id, model }]));

describe('the ruff goes with the head, not with an arm', () => {
  it.each(CAST)(
    '$id: no fur drawn out into a spike, and no tear where it meets the shirt',
    async ({ id, model }) => {
      const { ruff, seam } = await drawnOut(model, POSES);
      expect(ruff).toBeLessThan(RUFF_MOST);
      expect(seam).toBeLessThan(id === 'landlord' ? LANDLORD_SEAM : SEAM_MOST);
    },
    60_000,
  );
});

describe('the tail goes with the hips, not with a leg', () => {
  it.each(CAST)(
    '$id: no fur drawn out of it by a step, nor by sitting down',
    async ({ model }) => {
      expect((await drawnOut(model, STEPS)).leg).toBeLessThan(STEP_MOST);
      expect((await drawnOut(model, SAT)).leg).toBeLessThan(SAT_MOST);
    },
    60_000,
  );
});
