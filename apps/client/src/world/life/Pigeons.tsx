/**
 * The square's pigeons (`pigeons.ts`), drawn: one instanced mesh for every
 * bird, a few dozen matrices a frame. Wings fold along the body on the
 * ground and open and beat in the vertex shader in flight; a peck tips the
 * whole bird forward.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  BoxGeometry,
  BufferGeometry,
  ConeGeometry,
  Color,
  DoubleSide,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SQUARE_SURFACE_Y, STREET_MOTION } from '@roomate/content';
import type { SquareRecord } from '@roomate/world';
import { perfStats } from '../../perf/stats.ts';
import { InViewInstances } from '../../render/inViewInstances.ts';
import { squareFlocks, stepFlocks, type Footprint } from './pigeons.ts';

const P = STREET_MOTION.birds;
/* The bird is modelled 0.32 m long and scaled to `sizeM`. */
const SCALE = P.sizeM / 0.32;
const WING_M = 0.27;
/** Past this a bird is under five pixels on a phone, and the flock is not drawn, metres. */
const SEEN_M = 40;

/**
 * Marks every vertex of `geometry` with its wing weight and a shade (the
 * instance's grey times this: a darker wing bar, a sheen on the neck, a
 * pale beak).
 */
function part(
  geometry: BufferGeometry,
  shade: readonly [number, number, number],
  wing: (x: number) => number = () => 0,
): BufferGeometry {
  const plain = geometry.index === null ? geometry : geometry.toNonIndexed();
  const position = plain.getAttribute('position');
  const weights = new Float32Array(position.count);
  const colours = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    weights[i] = wing(position.getX(i));
    colours.set(shade, i * 3);
  }
  plain.setAttribute('aWing', new BufferAttribute(weights, 1));
  plain.setAttribute('color', new BufferAttribute(colours, 3));
  plain.deleteAttribute('uv');
  if (plain.getAttribute('normal') === undefined) plain.computeVertexNormals();
  return plain;
}

function wingGeometry(side: 1 | -1): BufferGeometry {
  /* A swept wing from the shoulder out to the tip, with a little thickness. */
  const s = side;
  const top = [
    [0.04 * s, 0.15, 0.06],
    [0.04 * s, 0.15, -0.08],
    [WING_M * s, 0.15, -0.12],
    [0.04 * s, 0.15, 0.06],
    [WING_M * s, 0.15, -0.12],
    [WING_M * 0.72 * s, 0.15, 0.01],
  ];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(top.flat()), 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function pigeonGeometry(): BufferGeometry {
  const body = new SphereGeometry(0.5, 9, 6);
  body.scale(0.14, 0.13, 0.28);
  body.rotateX(-0.18);
  body.translate(0, 0.12, -0.01);
  const breast = new SphereGeometry(0.5, 8, 5);
  breast.scale(0.12, 0.12, 0.13);
  breast.translate(0, 0.14, 0.07);
  const neck = new SphereGeometry(0.5, 7, 5);
  neck.scale(0.075, 0.1, 0.08);
  neck.translate(0, 0.19, 0.1);
  const head = new SphereGeometry(0.5, 7, 5);
  head.scale(0.065, 0.07, 0.08);
  head.translate(0, 0.235, 0.125);
  const beak = new ConeGeometry(0.012, 0.045, 5);
  beak.rotateX(Math.PI / 2);
  beak.translate(0, 0.228, 0.183);
  const tail = new BoxGeometry(0.09, 0.012, 0.13);
  tail.rotateX(-0.12);
  tail.translate(0, 0.115, -0.18);
  /* Two thin pink legs under the body, a little apart. */
  const legL = new BoxGeometry(0.011, 0.065, 0.011);
  legL.translate(-0.022, 0.032, 0.01);
  const legR = new BoxGeometry(0.011, 0.065, 0.011);
  legR.translate(0.022, 0.032, 0.01);
  const merged = mergeGeometries([
    part(body, [1, 1, 1]),
    part(breast, [1.02, 1.02, 1.04]),
    part(neck, [0.82, 0.95, 0.9]),
    part(head, [0.9, 0.9, 0.95]),
    part(beak, [0.55, 0.5, 0.48]),
    part(tail, [0.62, 0.62, 0.66]),
    part(legL, [1.6, 0.75, 0.7]),
    part(legR, [1.6, 0.75, 0.7]),
    part(wingGeometry(1), [0.86, 0.86, 0.9], (x) => x / WING_M),
    part(wingGeometry(-1), [0.86, 0.86, 0.9], (x) => x / WING_M),
  ]);
  if (merged === null) throw new Error('pigeon parts do not merge');
  merged.scale(SCALE, SCALE, SCALE);
  return merged;
}

function pigeonMaterial(time: { value: number }): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    roughness: 0.85,
    side: DoubleSide,
    vertexColors: true,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime;
attribute float aWing;
attribute vec2 instanceFlight;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
if (abs(aWing) > 0.001) {
  float flap = instanceFlight.x;
  float beat = sin(uTime * ${(P.flapHz * Math.PI * 2).toFixed(3)} + instanceFlight.y);
  float out_ = abs(aWing);
  float side = sign(aWing);
  float shoulder = 0.15 * ${SCALE.toFixed(3)};
  /* In the air: out and beating about the shoulder. */
  float angle = (0.25 + 0.75 * beat) * 1.05;
  vec3 open = vec3(transformed.x * cos(angle), shoulder + abs(transformed.x) * sin(angle), transformed.z);
  /* On the ground: folded along the back, the tip running down to the tail. */
  vec3 folded = vec3(
    side * (0.05 + 0.02 * out_) * ${SCALE.toFixed(3)},
    shoulder + 0.012 * ${SCALE.toFixed(3)} - 0.03 * out_ * ${SCALE.toFixed(3)},
    transformed.z * 0.5 - 0.17 * out_ * ${SCALE.toFixed(3)}
  );
  transformed = mix(folded, open, flap);
}`,
      );
  };
  material.customProgramCacheKey = () => 'roomate-pigeon';
  return material;
}

export function Pigeons({
  square,
  buildings,
  viewerRef,
}: {
  readonly square: SquareRecord | null;
  /** What stands on and round the square, kept clear of the flocks. */
  readonly buildings: readonly Footprint[];
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
}): React.JSX.Element | null {
  const flocks = useMemo(() => squareFlocks(square, buildings), [square, buildings]);
  const time = useMemo(() => ({ value: 0 }), []);
  const count = flocks.reduce((sum, flock) => sum + flock.birds.length, 0);
  const mesh = useMemo(() => {
    if (count === 0) return null;
    const geometry = pigeonGeometry();
    const flight = new InstancedBufferAttribute(new Float32Array(count * 2), 2);
    geometry.setAttribute('instanceFlight', flight);
    const made = new InstancedMesh(geometry, pigeonMaterial(time), count);
    const tints = new Float32Array(count * 3);
    const colour = new Color();
    flocks
      .flatMap((flock) => flock.birds)
      .forEach((bird, i) => {
        colour.set(bird.colour);
        tints.set([colour.r, colour.g, colour.b], i * 3);
      });
    made.instanceColor = new InstancedBufferAttribute(tints, 3);
    made.frustumCulled = false;
    made.castShadow = false;
    /* Live birds shake the snow off: the winter cover leaves them alone. */
    made.userData.roomateNoSnow = true;
    return made;
  }, [count, flocks, time]);

  /* The square is behind him for most of the Row: only the birds in the frame are drawn. */
  const view = useMemo(() => (mesh === null ? null : new InViewInstances(mesh)), [mesh]);

  useEffect(
    () => () => {
      if (mesh === null) return;
      view?.dispose();
      mesh.geometry.dispose();
      if (!Array.isArray(mesh.material)) mesh.material.dispose();
    },
    [mesh, view],
  );

  const scratch = useMemo(
    () => ({
      matrix: new Matrix4(),
      at: new Vector3(),
      turn: new Quaternion(),
      euler: new Euler(0, 0, 0, 'YXZ'),
      one: new Vector3(1, 1, 1),
    }),
    [],
  );

  useEffect(() => {
    perfStats.pigeons = mesh?.count ?? 0;
    return () => {
      perfStats.pigeons = 0;
    };
  }, [mesh]);

  useFrame(({ camera }, delta) => {
    if (mesh === null || view === null) return;
    time.value += Math.min(delta, 0.1);
    stepFlocks(flocks, [viewerRef.current], time.value, delta);
    const flight = mesh.geometry.getAttribute('instanceFlight');
    if (!(flight instanceof InstancedBufferAttribute)) return;
    const { x, z } = camera.position;
    const near = flocks.some(({ birds }) =>
      birds.some((bird) => Math.hypot(bird.x - x, bird.z - z) < SEEN_M),
    );
    view.mesh.visible = near;
    if (!near) return;
    let i = 0;
    for (const flock of flocks) {
      for (const bird of flock.birds) {
        /* A peck tips the bird forward; in flight it leans into the climb. */
        scratch.euler.set(bird.peck * 0.6 - bird.flap * 0.15, bird.heading, 0);
        scratch.turn.setFromEuler(scratch.euler);
        /* Heights are above the square's paving, which stands proud of the street. */
        scratch.matrix.compose(
          scratch.at.set(bird.x, bird.y + SQUARE_SURFACE_Y, bird.z),
          scratch.turn,
          scratch.one,
        );
        mesh.setMatrixAt(i, scratch.matrix);
        flight.setXY(i, bird.flap, bird.phase);
        i += 1;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    flight.needsUpdate = true;
    view.look(camera);
  });

  return view === null ? null : <primitive object={view.mesh} />;
}
