/**
 * The pools the street lamps throw, and nothing else.
 *
 * The bulbs themselves are kit now — `dressingParts` gives every lamp a
 * `glow` box at the head, which goes up in the same instanced mesh as every
 * lit window and shop sign in the district — so what is left here is the
 * warm patch that lands on the pavement under each one. One draw call for
 * the district, and none at all during the day.
 *
 * No light is added to the scene: seventy-odd point lights would cost more
 * than the entire street does. A pool brightens the ground it lies on in
 * proportion to what the ground already shows, which is what light does:
 * dark asphalt stays dark and snow comes up warm. One draw call.
 *
 * What the art is matching: reference `06-night-market-neon.png`, where the
 * street is dark and what you read it by is pools — under a lantern, out of
 * a doorway, across a shopfront — never an evenly lifted exposure.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  BufferAttribute,
  CircleGeometry,
  CustomBlending,
  DstColorFactor,
  type InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  OneFactor,
  Quaternion,
  Vector3,
  ZeroFactor,
} from 'three';
import { LAMPS } from '@roomate/content';
import { lightPools, type DistrictLayout, type GroundHeight } from '@roomate/world';
import { poolHeight } from './poolHeight.ts';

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

/* Unit radius: each pool scales itself, so a lamp and a shopfront share one
   geometry and therefore one draw call. */
const POOL = poolGeometry(1, 24);

function poolMaterial(): MeshBasicMaterial {
  const material = new MeshBasicMaterial({
    color: LAMPS.pool,
    transparent: true,
    /* The ground, plus the ground times the pool. */
    blending: CustomBlending,
    blendSrc: DstColorFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
    depthWrite: false,
    toneMapped: false,
    fog: false,
    vertexColors: true,
  });
  /* The fade runs straight from the middle to the rim; eased, it has no edge at either end. */
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `#include <opaque_fragment>
float poolFade = vColor.a * vColor.a * (3.0 - 2.0 * vColor.a);
gl_FragColor.rgb *= opacity * poolFade;`,
    );
  };
  return material;
}

interface LampsProps {
  readonly layout: DistrictLayout;
  /** 0 off, 1 full. The hour fades them up rather than switching them. */
  readonly strength: number;
  /** How high the ground is at a point. */
  readonly ground: GroundHeight;
}

export function Lamps({ layout, strength, ground }: LampsProps): React.JSX.Element | null {
  const lamps = useMemo(() => lightPools(layout, LAMPS.radiusMetres), [layout]);
  const pools = useRef<InstancedMesh>(null);

  /* Dusk is a fade, not a switch, so the material carries the strength. */
  const spill = useMemo(poolMaterial, []);
  spill.opacity = LAMPS.poolLift * Math.min(1, strength);

  const lit = strength > 0.01;

  useLayoutEffect(() => {
    if (!lit) return;
    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3(1, 1, 1);

    const flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);

    lamps.forEach((lamp, index) => {
      position.set(lamp.x, poolHeight(lamp, ground), lamp.z);
      scale.set(lamp.radius, lamp.radius, 1);
      matrix.compose(position, flat, scale);
      pools.current?.setMatrixAt(index, matrix);
    });

    if (pools.current !== null) pools.current.instanceMatrix.needsUpdate = true;
  }, [lamps, lit, ground]);

  if (lamps.length === 0 || !lit) return null;

  return (
    <instancedMesh
      ref={pools}
      key={`pools-${lamps.length}`}
      args={[POOL, spill, lamps.length]}
      frustumCulled={false}
    />
  );
}
