/**
 * Every aircraft on Riverside's airfield, drawn where the sim says it is.
 *
 * Three draws per shape and detail level (its paint, its bare metal, its
 * gear), and none for one nobody is looking at. Each
 * frame every aircraft is placed at its pose and given the detail its
 * distance from the camera earns (near, middle, far); its gear is drawn only
 * while it is down; its livery comes from its own band of the shape's atlas.
 * A soft shadow of its own outline lies under each one on the ground, so a
 * parked jet sits on the apron instead of floating over it.
 */

import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  CanvasTexture,
  DynamicDrawUsage,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type Material,
} from 'three';
import { AIRFRAMES, type AirframeDef, type AirframeId } from '@roomate/content';
import { airfieldPoses } from '../airfieldClock.ts';
import { FieldCopies } from '../fieldCopies.ts';
import { fuseSolids, solidMaterial } from '../../../render/solids.ts';
import { useReleased } from '../../landscape/useReleased.ts';
import { buildAirframe, type AirframeLod } from './airframeGeometry.ts';
import { LIVERY_ATTRIBUTE, paintMaterial, PLAIN_FINISHES } from './aircraftMaterials.ts';
import { liveryBand, paintLiveryAtlas } from './liveryAtlas.ts';

/** The most aircraft of one shape drawn at one detail level at once. */
const PER_BUCKET = 18;
const LODS: readonly AirframeLod[] = [0, 1, 2];
/** Camera distances at which the detail drops, metres. */
const NEAR = 160;
const MIDDLE = 700;

type Part = 'paint' | 'body' | 'gear';

interface Bucket {
  readonly parts: readonly {
    readonly part: Part;
    readonly mesh: InstancedMesh;
    readonly copies: FieldCopies;
  }[];
  readonly livery: InstancedBufferAttribute;
}

/** A top-down silhouette, blurred: the shadow a shape throws at noon. */
function shadowTexture(frame: AirframeDef): CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  const pad = 4;
  const across = frame.span + pad * 2;
  const along = frame.length + pad * 2;
  const x = (m: number): number => (m / across + 0.5) * size;
  const y = (m: number): number => (0.5 - m / along) * size;
  if (g !== null) {
    g.filter = 'blur(5px)';
    g.fillStyle = 'rgba(0,0,0,1)';
    g.beginPath();
    g.ellipse(
      x(0),
      y(0),
      (frame.radius / across) * size * 1.1,
      (frame.length / 2 / along) * size,
      0,
      0,
      Math.PI * 2,
    );
    g.fill();
    const wingZ = frame.length / 2 - frame.wingAt * frame.length;
    const back = (frame.span / 2) * Math.tan((frame.sweep * Math.PI) / 180);
    g.beginPath();
    g.moveTo(x(0), y(wingZ + frame.rootChord * 0.5));
    g.lineTo(x(frame.span / 2), y(wingZ - back));
    g.lineTo(x(frame.span / 2), y(wingZ - back - frame.rootChord * 0.3));
    g.lineTo(x(0), y(wingZ - frame.rootChord * 0.9));
    g.lineTo(x(-frame.span / 2), y(wingZ - back - frame.rootChord * 0.3));
    g.lineTo(x(-frame.span / 2), y(wingZ - back));
    g.closePath();
    g.fill();
    const tail = -frame.length / 2 + frame.length * 0.06;
    g.beginPath();
    g.moveTo(x(0), y(tail + frame.rootChord * 0.5));
    g.lineTo(x(frame.span * 0.17), y(tail - frame.rootChord * 0.2));
    g.lineTo(x(-frame.span * 0.17), y(tail - frame.rootChord * 0.2));
    g.closePath();
    g.fill();
  }
  return new CanvasTexture(canvas);
}

const IDS = Object.keys(AIRFRAMES) as AirframeId[];

export function AirportAircraft(): React.JSX.Element {
  const camera = useThree((state) => state.camera);

  const built = useMemo(() => {
    const atlases = new Map<AirframeId, CanvasTexture>();
    const paints = new Map<AirframeId, Material>();
    const buckets = new Map<string, Bucket>();
    const shadows = new Map<AirframeId, { mesh: InstancedMesh; copies: FieldCopies }>();
    for (const id of IDS) {
      const frame = AIRFRAMES[id];
      const atlas = paintLiveryAtlas(frame);
      atlases.set(id, atlas);
      const paint = paintMaterial(atlas);
      paints.set(id, paint);
      for (const lod of LODS) {
        const geometry = buildAirframe(frame, lod);
        const livery = new InstancedBufferAttribute(new Float32Array(PER_BUCKET), 1);
        livery.setUsage(DynamicDrawUsage);
        geometry.paint.setAttribute(LIVERY_ATTRIBUTE, livery);
        const { paint: skin, metal, dark, gearMetal, gearDark } = geometry;
        const shapes = [
          ['paint', skin, paint],
          [
            'body',
            fuseSolids([
              [metal, PLAIN_FINISHES.metal],
              [dark, PLAIN_FINISHES.dark],
            ]),
            solidMaterial(),
          ],
          [
            'gear',
            fuseSolids([
              [gearMetal, PLAIN_FINISHES.gearMetal],
              [gearDark, PLAIN_FINISHES.gearDark],
            ]),
            solidMaterial(),
          ],
        ] as const;
        const parts = shapes.map(([part, shape, material]) => {
          const mesh = new InstancedMesh(shape, material, PER_BUCKET);
          mesh.instanceMatrix.setUsage(DynamicDrawUsage);
          mesh.count = 0;
          mesh.receiveShadow = lod === 0;
          mesh.name = `aircraft-${id}-${lod}-${part}`;
          return { part, mesh, copies: new FieldCopies(mesh, lod === 0) };
        });
        buckets.set(`${id}:${lod}`, { parts, livery });
      }
      const shade = new InstancedMesh(
        new PlaneGeometry(frame.span + 8, frame.length + 8).rotateX(-Math.PI / 2),
        new MeshBasicMaterial({
          color: '#000000',
          alphaMap: shadowTexture(frame),
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
        PER_BUCKET * LODS.length,
      );
      shade.instanceMatrix.setUsage(DynamicDrawUsage);
      shade.count = 0;
      shade.renderOrder = 1;
      shade.name = `aircraft-shadow-${id}`;
      shadows.set(id, { mesh: shade, copies: new FieldCopies(shade, false) });
    }
    return { atlases, paints, buckets, shadows };
  }, []);

  useReleased(built, (gone) => {
    for (const atlas of gone.atlases.values()) atlas.dispose();
    for (const paint of gone.paints.values()) paint.dispose();
    for (const { parts } of gone.buckets.values()) {
      for (const { mesh, copies } of parts) {
        copies.dispose();
        mesh.geometry.dispose();
        mesh.dispose();
      }
    }
    for (const { mesh, copies } of gone.shadows.values()) {
      copies.dispose();
      mesh.geometry.dispose();
      const material = mesh.material as MeshBasicMaterial;
      material.alphaMap?.dispose();
      material.dispose();
      mesh.dispose();
    }
  });

  const scratch = useMemo(
    () => ({
      matrix: new Matrix4(),
      shadow: new Matrix4(),
      position: new Vector3(),
      quaternion: new Quaternion(),
      flat: new Quaternion(),
      euler: new Euler(0, 0, 0, 'YXZ'),
      one: new Vector3(1, 1, 1),
      grow: new Vector3(),
      counts: new Map<string, number>(),
      shadowCounts: new Map<AirframeId, number>(),
    }),
    [],
  );

  useFrame(() => {
    const s = scratch;
    s.counts.clear();
    s.shadowCounts.clear();
    for (const pose of airfieldPoses()) {
      const distance = camera.position.distanceTo(s.position.set(pose.x, pose.y, pose.z));
      const lod: AirframeLod = distance < NEAR ? 0 : distance < MIDDLE ? 1 : 2;
      const key = `${pose.airframe}:${lod}`;
      const bucket = built.buckets.get(key);
      const n = s.counts.get(key) ?? 0;
      if (bucket === undefined || n >= PER_BUCKET) continue;
      s.counts.set(key, n + 1);
      s.euler.set(-pose.pitch, pose.heading, 0);
      s.quaternion.setFromEuler(s.euler);
      s.matrix.compose(s.position, s.quaternion, s.one);
      for (const { part, mesh } of bucket.parts)
        mesh.setMatrixAt(n, part === 'gear' && !pose.gearDown ? ZERO : s.matrix);
      bucket.livery.setX(n, liveryBand(pose.livery));

      /* The shadow lies flat on the ground under it, gone once it is well up. */
      const shade = built.shadows.get(pose.airframe)?.mesh;
      const m = s.shadowCounts.get(pose.airframe) ?? 0;
      if (shade !== undefined && pose.y < 30 && m < shade.instanceMatrix.count) {
        s.shadowCounts.set(pose.airframe, m + 1);
        s.euler.set(0, pose.heading, 0);
        s.flat.setFromEuler(s.euler);
        const grow = 1 + pose.y / 40;
        s.shadow.compose(s.position.set(pose.x, 0.03, pose.z), s.flat, s.grow.setScalar(grow));
        shade.setMatrixAt(m, s.shadow);
      }
    }
    for (const [key, bucket] of built.buckets) {
      const n = s.counts.get(key) ?? 0;
      bucket.livery.needsUpdate = true;
      for (const { mesh, copies } of bucket.parts) {
        mesh.count = n;
        mesh.instanceMatrix.needsUpdate = true;
        copies.look(camera);
      }
    }
    for (const [id, { mesh, copies }] of built.shadows) {
      mesh.count = s.shadowCounts.get(id) ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
      copies.look(camera);
    }
  });

  return (
    <group name="airport-aircraft">
      {[
        ...[...built.buckets.values()].flatMap((bucket) => bucket.parts),
        ...built.shadows.values(),
      ].flatMap(({ copies }) =>
        copies.objects.map((object) => <primitive key={object.uuid} object={object} />),
      )}
    </group>
  );
}

/** A matrix that draws nothing: gear folded away. */
const ZERO = new Matrix4().makeScale(0, 0, 0);
