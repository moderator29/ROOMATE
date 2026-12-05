/**
 * The small shapes every prop is built from.
 *
 * References 03 to 06 are chunky and low-poly with softened edges and no
 * gloss, so there is one material type here (Lambert) and one rounded box.
 * Nothing in the flat is shiny, metallic or sharply bevelled.
 */

import { useMemo } from 'react';
import { Shape, ExtrudeGeometry } from 'three';

export interface BoxProps {
  readonly position: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly colour: string;
  readonly rotation?: readonly [number, number, number];
  readonly castShadow?: boolean;
  readonly receiveShadow?: boolean;
}

/**
 * A box with rounded vertical edges, which is what gives the references their
 * soft toy-like silhouette. Built by extruding a rounded rectangle so the
 * corner radius stays even whatever the box size.
 */
export function RoundedBox({
  position,
  size,
  colour,
  rotation = [0, 0, 0],
  castShadow = true,
  receiveShadow = true,
}: BoxProps): React.JSX.Element {
  const [w, h, d] = size;
  const geometry = useMemo(() => {
    const radius = Math.min(0.06, w / 2.5, d / 2.5);
    const shape = new Shape();
    const x = -w / 2;
    const z = -d / 2;
    shape.moveTo(x + radius, z);
    shape.lineTo(x + w - radius, z);
    shape.quadraticCurveTo(x + w, z, x + w, z + radius);
    shape.lineTo(x + w, z + d - radius);
    shape.quadraticCurveTo(x + w, z + d, x + w - radius, z + d);
    shape.lineTo(x + radius, z + d);
    shape.quadraticCurveTo(x, z + d, x, z + d - radius);
    shape.lineTo(x, z + radius);
    shape.quadraticCurveTo(x, z, x + radius, z);
    const geo = new ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 3 });
    // Extrude builds along +Z; stand it up so `h` is height.
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, h / 2, 0);
    return geo;
  }, [w, h, d]);

  return (
    <mesh
      geometry={geometry}
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      <meshLambertMaterial color={colour} />
    </mesh>
  );
}

/** A plain box, for details too small to need a rounded profile. */
export function Slab({
  position,
  size,
  colour,
  rotation = [0, 0, 0],
  castShadow = true,
  receiveShadow = true,
}: BoxProps): React.JSX.Element {
  return (
    <mesh
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      <boxGeometry args={[size[0], size[1], size[2]]} />
      <meshLambertMaterial color={colour} />
    </mesh>
  );
}

export interface LegProps {
  readonly position: readonly [number, number, number];
  readonly height: number;
  readonly radius: number;
  readonly colour: string;
  /** Mid-century legs splay outwards, as on the sideboard in reference 04. */
  readonly tilt?: readonly [number, number];
}

export function Leg({
  position,
  height,
  radius,
  colour,
  tilt = [0, 0],
}: LegProps): React.JSX.Element {
  return (
    <mesh
      position={[position[0], height / 2, position[2]]}
      rotation={[tilt[0], 0, tilt[1]]}
      castShadow
    >
      <cylinderGeometry args={[radius * 0.8, radius, height, 6]} />
      <meshLambertMaterial color={colour} />
    </mesh>
  );
}
