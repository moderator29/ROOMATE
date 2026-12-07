/**
 * The crowd, drawn.
 *
 * Five instanced meshes for a whole street of people: a body, a head, the
 * band across the eyes, a tail and the patch of shade under the feet.
 * Colour comes from the instance, so no two raccoons on the pavement have
 * to be the same raccoon and the cost is still five draw calls however many
 * of them there are.
 *
 * The shade is not decoration. The street draws with no shadow map at all,
 * and without something darker under them every figure on it floats a
 * finger's width over the paving — which is the founder's "flat sticker"
 * reading of the street, applied to the crowd rather than to the player.
 *
 * What the art is matching: reference 04's flat matte Lambert surfaces and
 * soft daylight, so a passer-by is made of the same material as the flat's
 * props; reference 07's density, where figures are small against the
 * buildings and gather in knots at a shopfront rather than spacing
 * themselves evenly along the kerb.
 *
 * The buffers are allocated once, at the district's whole population, and
 * only the count changes as people come and go — a resized `InstancedMesh`
 * is a new mesh, and a new mesh every time somebody steps indoors is a
 * stutter.
 */

import { useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  CapsuleGeometry,
  Color,
  IcosahedronGeometry,
  type InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { CROWD_LOOKS, GROUND_SHADOW } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { shadowGeometry, shadowMaterial } from './GroundShadow.tsx';

/** The raccoon, at the size reference 07 puts a figure against a shopfront. */
const BODY = new CapsuleGeometry(0.21, 0.46, 3, 8);
const HEAD = new IcosahedronGeometry(0.2, 0);
const MASK = new BoxGeometry(0.33, 0.085, 0.06);
/** The tail. Without it a raccoon at twenty metres is a bollard. */
const TAIL = new BoxGeometry(0.15, 0.15, 0.34);

const COAT = new MeshLambertMaterial({ flatShading: true });
const FUR = new MeshLambertMaterial({ flatShading: true });
const BAND = new MeshLambertMaterial({ flatShading: true, color: CROWD_LOOKS.mask });
const TAIL_FUR = new MeshLambertMaterial({ flatShading: true });

/** Heights of the parts above the pavement, in metres, at scale 1. */
const BODY_Y = 0.52;
const HEAD_Y = 0.9;
const TAIL_Y = 0.42;

interface CrowdProps {
  /** Rewritten in place every frame by the simulation. Never a React prop. */
  readonly peopleRef: { readonly current: readonly CrowdPerson[] };
  /** The most people this district can ever put on the street at once. */
  readonly capacity: number;
}

export function Crowd({ peopleRef, capacity }: CrowdProps): React.JSX.Element {
  const body = useRef<InstancedMesh>(null);
  const head = useRef<InstancedMesh>(null);
  const mask = useRef<InstancedMesh>(null);
  const tail = useRef<InstancedMesh>(null);
  const shade = useRef<InstancedMesh>(null);
  const phases = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    for (const mesh of [body.current, head.current, mask.current, tail.current, shade.current]) {
      if (mesh !== null) mesh.count = 0;
    }
  }, []);

  useFrame((_, delta) => {
    const meshes = [body.current, head.current, mask.current, tail.current, shade.current];
    if (meshes.some((mesh) => mesh === null)) return;
    const people = peopleRef.current;
    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3();
    const rotation = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const colour = new Color();

    const seen = new Set<string>();
    people.forEach((person, index) => {
      if (index >= capacity) return;
      seen.add(person.id);

      /*
       * The walk cycle is carried by the person rather than by the clock, so
       * somebody who stops to talk does not resume mid-stride. It is
       * cosmetic: nothing the simulation decides reads it.
       */
      const phase = (phases.current.get(person.id) ?? person.index) + person.speed * delta * 5.4;
      phases.current.set(person.id, phase);
      const bob = person.speed > 0.05 ? Math.abs(Math.sin(phase)) * 0.045 : 0;
      const lean = person.speed > 0.05 ? Math.sin(phase * 2) * 0.03 : 0;

      // Each person's own build, within the narrow range the cast uses: a
      // street of one height reads as one model repeated.
      const tall = person.look.height;
      const wide = person.look.girth;
      rotation.setFromAxisAngle(up, person.facing + lean);
      scale.set(wide, tall, wide);

      position.set(person.x, BODY_Y * tall + bob, person.z);
      matrix.compose(position, rotation, scale);
      body.current?.setMatrixAt(index, matrix);
      body.current?.setColorAt(index, colour.set(person.look.coat));

      position.set(person.x, HEAD_Y * tall + bob, person.z);
      matrix.compose(position, rotation, scale);
      head.current?.setMatrixAt(index, matrix);
      head.current?.setColorAt(index, colour.set(person.look.fur));

      // The band sits on the front of the face, which is the way they walk.
      position.set(
        person.x + Math.sin(person.facing) * 0.14 * wide,
        HEAD_Y * tall + bob,
        person.z + Math.cos(person.facing) * 0.14 * wide,
      );
      matrix.compose(position, rotation, scale);
      mask.current?.setMatrixAt(index, matrix);

      // And the tail behind, swinging a little with the walk.
      position.set(
        person.x - Math.sin(person.facing) * 0.17 * wide,
        TAIL_Y * tall + bob * 0.5,
        person.z - Math.cos(person.facing) * 0.17 * wide,
      );
      rotation.setFromAxisAngle(up, person.facing + lean * 2);
      matrix.compose(position, rotation, scale);
      tail.current?.setMatrixAt(index, matrix);
      tail.current?.setColorAt(index, colour.set(person.look.fur));

      // The shade stays flat on the ground and square to the world: a
      // shadow does not turn with the person standing in it.
      position.set(
        person.x - GROUND_SHADOW.offsetMetres,
        GROUND_SHADOW.heightMetres,
        person.z - GROUND_SHADOW.offsetMetres,
      );
      rotation.set(0, 0, 0, 1);
      const patch = GROUND_SHADOW.radiusMetres * wide;
      scale.set(patch, 1, patch);
      matrix.compose(position, rotation, scale);
      shade.current?.setMatrixAt(index, matrix);
    });

    if (phases.current.size > capacity * 2) {
      for (const id of [...phases.current.keys()]) {
        if (!seen.has(id)) phases.current.delete(id);
      }
    }

    const count = Math.min(people.length, capacity);
    for (const mesh of meshes) {
      if (mesh === null) continue;
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={body} args={[BODY, COAT, capacity]} frustumCulled={false} />
      <instancedMesh ref={head} args={[HEAD, FUR, capacity]} frustumCulled={false} />
      <instancedMesh ref={mask} args={[MASK, BAND, capacity]} frustumCulled={false} />
      <instancedMesh ref={tail} args={[TAIL, TAIL_FUR, capacity]} frustumCulled={false} />
      <instancedMesh
        ref={shade}
        args={[shadowGeometry(), shadowMaterial(), capacity]}
        renderOrder={1}
        frustumCulled={false}
      />
    </group>
  );
}
