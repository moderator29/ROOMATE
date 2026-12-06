/**
 * The street lamps, lit.
 *
 * A lamp that comes on at dusk is worth more than a filter over the whole
 * screen, so this is the only thing that changes about the street at night
 * apart from the sky itself: the lamp heads glow, and a soft pool lands on
 * the pavement under each one. Two instanced meshes for the whole district,
 * and nothing at all during the day.
 *
 * No light is added to the scene. Seventy-odd point lights would cost more
 * than the entire street does; a warm unlit disc reads the same from the
 * game's camera and costs one draw call.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  CircleGeometry,
  type InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { LAMPS } from '@roomate/content';
import type { DistrictLayout } from '@roomate/world';

const HEAD = new BoxGeometry(0.62, 0.4, 0.62);

/**
 * The pool of light under a lamp: a fan of triangles, bright in the middle
 * and transparent at the rim, with the fade carried in the vertex colour's
 * alpha. A gradient texture would do the same thing and cost the district
 * its first texture; this costs twenty-four triangles.
 */
function poolGeometry(radius: number, segments: number): CircleGeometry {
  const circle = new CircleGeometry(radius, segments);
  const count = circle.getAttribute('position').count;
  const colours = new Float32Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    colours[i * 4] = 1;
    colours[i * 4 + 1] = 1;
    colours[i * 4 + 2] = 1;
    // Vertex 0 is the centre of a circle fan; everything else is the rim.
    colours[i * 4 + 3] = i === 0 ? 1 : 0;
  }
  circle.setAttribute('color', new BufferAttribute(colours, 4));
  return circle;
}

const POOL = poolGeometry(LAMPS.radiusMetres, 24);


interface LampsProps {
  readonly layout: DistrictLayout;
  /** 0 off, 1 full. The hour fades them up rather than switching them. */
  readonly strength: number;
}

export function Lamps({ layout, strength }: LampsProps): React.JSX.Element | null {
  const lamps = useMemo(
    () => layout.dressing.filter((item) => item.kind === 'lamp'),
    [layout.dressing],
  );
  const heads = useRef<InstancedMesh>(null);
  const pools = useRef<InstancedMesh>(null);

  /* Dusk is a fade, not a switch, so both materials carry the strength. */
  const glow = useMemo(
    () => new MeshBasicMaterial({ color: LAMPS.warm, transparent: true, toneMapped: false }),
    [],
  );
  const spill = useMemo(
    () =>
      new MeshBasicMaterial({
        color: LAMPS.pool,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        vertexColors: true,
      }),
    [],
  );
  glow.opacity = Math.min(1, strength);
  spill.opacity = 0.42 * Math.min(1, strength);

  const lit = strength > 0.01;

  useLayoutEffect(() => {
    if (!lit) return;
    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3(1, 1, 1);
    const flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
    const upright = new Quaternion();

    lamps.forEach((lamp, index) => {
      // The head sits where the kit puts it: four metres up, times its scale.
      position.set(lamp.x, 4 * lamp.scale, lamp.z);
      matrix.compose(position, upright, scale);
      heads.current?.setMatrixAt(index, matrix);

      position.set(lamp.x, 0.09, lamp.z);
      matrix.compose(position, flat, scale);
      pools.current?.setMatrixAt(index, matrix);
    });

    if (heads.current !== null) heads.current.instanceMatrix.needsUpdate = true;
    if (pools.current !== null) pools.current.instanceMatrix.needsUpdate = true;
  }, [lamps, lit]);

  if (lamps.length === 0 || !lit) return null;

  return (
    <group>
      <instancedMesh
        ref={heads}
        key={`heads-${lamps.length}`}
        args={[HEAD, glow, lamps.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={pools}
        key={`pools-${lamps.length}`}
        args={[POOL, spill, lamps.length]}
        frustumCulled={false}
      />
    </group>
  );
}
