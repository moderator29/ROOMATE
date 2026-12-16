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
  BufferGeometry,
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
import { STREET_MOTION } from '@roomate/content';
import type { SquareRecord } from '@roomate/world';
import { squareFlocks, stepFlocks } from './pigeons.ts';

const P = STREET_MOTION.birds;
/* The bird is modelled 0.32 m long and scaled to `sizeM`. */
const SCALE = P.sizeM / 0.32;
const WING_M = 0.27;

/** Marks every vertex of `geometry` with the same wing weight. */
function withWing(geometry: BufferGeometry, wing: (x: number) => number): BufferGeometry {
  const plain = geometry.index === null ? geometry : geometry.toNonIndexed();
  const position = plain.getAttribute('position');
  const weights = new Float32Array(position.count);
  for (let i = 0; i < position.count; i += 1) weights[i] = wing(position.getX(i));
  plain.setAttribute('aWing', new BufferAttribute(weights, 1));
  plain.deleteAttribute('uv');
  return plain;
}

function wingGeometry(side: 1 | -1): BufferGeometry {
  /* A swept triangle-and-a-half, from the shoulder out to the tip. */
  const s = side;
  const points = [
    [0.03 * s, 0.13, 0.06],
    [0.03 * s, 0.13, -0.07],
    [WING_M * s, 0.13, -0.1],
    [0.03 * s, 0.13, 0.06],
    [WING_M * s, 0.13, -0.1],
    [WING_M * 0.75 * s, 0.13, 0.02],
  ];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points.flat()), 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function pigeonGeometry(): BufferGeometry {
  const body = new SphereGeometry(0.5, 7, 5);
  body.scale(0.13, 0.12, 0.3);
  body.translate(0, 0.11, -0.01);
  const head = new SphereGeometry(0.5, 6, 4);
  head.scale(0.075, 0.08, 0.085);
  head.translate(0, 0.18, 0.13);
  const tail = new BufferGeometry();
  tail.setAttribute(
    'position',
    new BufferAttribute(
      new Float32Array([-0.05, 0.11, -0.13, 0.05, 0.11, -0.13, 0, 0.1, -0.26]),
      3,
    ),
  );
  tail.computeVertexNormals();
  const parts = [
    withWing(body, () => 0),
    withWing(head, () => 0),
    withWing(tail, () => 0),
    withWing(wingGeometry(1), (x) => x / WING_M),
    withWing(wingGeometry(-1), (x) => x / WING_M),
  ];
  const merged = mergeGeometries(parts);
  if (merged === null) throw new Error('pigeon parts do not merge');
  merged.scale(SCALE, SCALE, SCALE);
  return merged;
}

function pigeonMaterial(time: { value: number }): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.85, side: DoubleSide });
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
  /* Folded along the back on the ground, out and beating in the air. */
  float angle = flap * (0.25 + 0.75 * beat) * 1.05;
  float reach = mix(0.22, 1.0, flap);
  float x = transformed.x * reach;
  float shoulder = 0.13 * ${SCALE.toFixed(3)};
  transformed.x = x * cos(angle);
  transformed.y = shoulder + abs(x) * sin(angle);
  transformed.z = mix(transformed.z * 0.9 - 0.02, transformed.z, flap);
}`,
      );
  };
  material.customProgramCacheKey = () => 'roomate-pigeon';
  return material;
}

export function Pigeons({
  square,
  viewerRef,
}: {
  readonly square: SquareRecord | null;
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
}): React.JSX.Element | null {
  const flocks = useMemo(() => squareFlocks(square), [square]);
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
    return made;
  }, [count, flocks, time]);

  useEffect(
    () => () => {
      if (mesh === null) return;
      mesh.geometry.dispose();
      if (!Array.isArray(mesh.material)) mesh.material.dispose();
    },
    [mesh],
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

  useFrame((_, delta) => {
    if (mesh === null) return;
    time.value += Math.min(delta, 0.1);
    stepFlocks(flocks, [viewerRef.current], time.value, delta);
    const flight = mesh.geometry.getAttribute('instanceFlight');
    if (!(flight instanceof InstancedBufferAttribute)) return;
    let i = 0;
    for (const flock of flocks) {
      for (const bird of flock.birds) {
        /* A peck tips the bird forward; in flight it leans into the climb. */
        scratch.euler.set(bird.peck * 0.6 - bird.flap * 0.15, bird.heading, 0);
        scratch.turn.setFromEuler(scratch.euler);
        scratch.matrix.compose(scratch.at.set(bird.x, bird.y, bird.z), scratch.turn, scratch.one);
        mesh.setMatrixAt(i, scratch.matrix);
        flight.setXY(i, bird.flap, bird.phase);
        i += 1;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    flight.needsUpdate = true;
  });

  return mesh === null ? null : <primitive object={mesh} />;
}
