/**
 * The patch of shade that joins a figure to the ground it is standing on.
 *
 * `StreetScene` draws with `shadows={false}`, and it has to: a single
 * directional light stretched over two hundred and thirty metres of district
 * would give a raccoon a shadow a few pixels across and cost a whole depth
 * pass to do it. The price of that decision is the one the founder paid —
 * at street distance the raccoon reads as a flat sticker laid on the
 * pavement, and so does every passer-by, because nothing underneath anybody
 * is darker than the paving.
 *
 * This is the cheap honest cure: a disc lying on the ground, black in the
 * middle and clear at the rim, following the feet. The fade is vertex alpha
 * on a sixteen-sided fan — no texture to load, no light to sample, no sorted
 * pass. One mesh for the player; one instanced mesh for the whole crowd.
 *
 * Everything that can be tuned is `GROUND_SHADOW` in `packages/content`.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  type Mesh,
  MeshBasicMaterial,
} from 'three';
import { GROUND_SHADOW } from '@roomate/content';
import type { GroundHeight } from '@roomate/world';
import { FLAT } from '../../scene/walk/ground.ts';

/**
 * A unit-radius fan lying in the XZ plane, opaque at the middle and clear at
 * the rim.
 *
 * Three rings of vertices rather than two: a centre, a ring at the edge of
 * the solid core, and a ring at the rim. Without the middle ring the fade
 * starts at the very centre and the whole thing reads as a smudge.
 */
function fanGeometry(): BufferGeometry {
  const { sides, core } = GROUND_SHADOW;
  const positions: number[] = [0, 0, 0];
  /*
   * White, not black. The vertex colour multiplies the material's, so a
   * black centre painted the disc black whatever `GROUND_SHADOW.colour`
   * said — the colour in the tuning was doing nothing at all, which a
   * magenta probe is what found. These carry the fade and nothing else.
   */
  const colours: number[] = [1, 1, 1, 1];
  for (const [ring, alpha] of [
    [core, 1],
    [1, 0],
  ] as const) {
    for (let i = 0; i <= sides; i += 1) {
      const angle = (i / sides) * Math.PI * 2;
      positions.push(Math.cos(angle) * ring, 0, Math.sin(angle) * ring);
      colours.push(1, 1, 1, alpha);
    }
  }
  const perRing = sides + 1;
  const indices: number[] = [];
  // Centre to the inner ring.
  for (let i = 0; i < sides; i += 1) indices.push(0, 1 + i + 1, 1 + i);
  // Inner ring to the rim.
  for (let i = 0; i < sides; i += 1) {
    const inner = 1 + i;
    const outer = 1 + perRing + i;
    indices.push(inner, inner + 1, outer, inner + 1, outer + 1, outer);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 4));
  geometry.setIndex(indices);
  return geometry;
}

/** Shared by the player's shadow and the crowd's, so the two are one material. */
let geometry: BufferGeometry | null = null;
let material: MeshBasicMaterial | null = null;

export function shadowGeometry(): BufferGeometry {
  geometry ??= fanGeometry();
  return geometry;
}

export function shadowMaterial(): MeshBasicMaterial {
  material ??= new MeshBasicMaterial({
    color: new Color(GROUND_SHADOW.colour),
    vertexColors: true,
    transparent: true,
    opacity: GROUND_SHADOW.opacity,
    depthWrite: false,
    toneMapped: false,
    side: DoubleSide,
    /* Flat on the ground: its far side is never in front of its near one, so once is enough. */
    forceSinglePass: true,
  });
  return material;
}

export interface GroundShadowProps {
  /**
   * Where he is drawn, rewritten in place every frame by whoever draws him.
   * Mount the patch after him: ahead of him it lies where he was a frame ago,
   * 15 cm behind a walker on a slow phone.
   */
  readonly at: { readonly x: number; readonly z: number };
  /** How high the ground is at a point: the patch lies on it, whatever he is doing over it. */
  readonly ground?: GroundHeight;
  /** Multiplies the resting radius: a taller raccoon casts a wider patch. */
  readonly scale?: number;
}

/** One figure's shadow, following them. */
export function GroundShadow({
  at,
  ground = FLAT,
  scale = 1,
}: GroundShadowProps): React.JSX.Element {
  const mesh = useRef<Mesh>(null);
  const size = useMemo(() => GROUND_SHADOW.radiusMetres * scale, [scale]);

  useFrame(() => {
    const disc = mesh.current;
    if (disc === null) return;
    disc.position.set(
      at.x - GROUND_SHADOW.offsetMetres,
      GROUND_SHADOW.heightMetres + ground(at.x, at.z),
      at.z - GROUND_SHADOW.offsetMetres,
    );
  });

  return (
    <mesh
      ref={mesh}
      geometry={shadowGeometry()}
      material={shadowMaterial()}
      scale={[size, 1, size]}
      renderOrder={1}
      frustumCulled={false}
    />
  );
}
