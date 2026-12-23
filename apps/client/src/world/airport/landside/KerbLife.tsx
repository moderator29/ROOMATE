/**
 * The departures kerb, lived in: the warm downlights set in the canopy's
 * underside with the pools they leave on the paving, and the travellers
 * standing by the doors with their bags (`AIRPORT_KERB`).
 *
 * The lamps are drawn, not lit: a flush emissive disc per fitting and a
 * soft additive pool under it, two instanced meshes for the whole kerb. A
 * real light per fitting would cost more than the forecourt is worth on a
 * phone, and the pool is what the eye reads.
 */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  CanvasTexture,
  CircleGeometry,
  Color,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  type InstancedMesh,
} from 'three';
import { AIRPORT_KERB, AIRPORT_KERB_TRAVELLERS } from '@roomate/content';
import { AfterDoor } from '../../../perf/AfterDoor.tsx';
import { Posted } from '../../people/PlacePeople.tsx';
import { LANDSIDE } from '../buildings/landsidePlan.ts';

const LAMPS = AIRPORT_KERB.downlights;
const CANOPY = LANDSIDE.canopy;
/** The canopy slab is half a metre thick, centred on its height. */
const UNDERSIDE_Y = CANOPY.y - 0.26;

/** Where the fittings are: the stretch of canopy in front of the hall, between the wings. */
function fittingSpots(): readonly (readonly [number, number])[] {
  const west = LANDSIDE.wings[0];
  const east = LANDSIDE.wings[1];
  const x0 = (west?.to ?? CANOPY.from) + 3;
  const x1 = (east?.from ?? CANOPY.to) - 3;
  const spots: [number, number][] = [];
  for (const inM of LAMPS.rowsInM) {
    for (let x = x0; x <= x1; x += LAMPS.everyM) spots.push([x, CANOPY.z0 + inM]);
  }
  return spots;
}

/** A soft disc of light, painted once. */
function poolTexture(): CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g === null) return null;
  const glow = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function useSpots(
  ref: React.RefObject<InstancedMesh | null>,
  spots: readonly (readonly [number, number])[],
  y: number,
  size: number,
): void {
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    const o = new Object3D();
    spots.forEach(([x, z], i) => {
      o.position.set(x, y, z);
      o.scale.set(size, 1, size);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [ref, spots, y, size]);
}

/** The canopy's downlights and their pools; lit from dusk to dawn. */
export function KerbDownlights({ night }: { readonly night: boolean }): React.JSX.Element | null {
  const spots = useMemo(fittingSpots, []);
  const kit = useMemo(() => {
    const disc = new CircleGeometry(1, 20);
    disc.rotateX(Math.PI / 2);
    const plane = new PlaneGeometry(1, 1);
    plane.rotateX(-Math.PI / 2);
    return {
      disc,
      plane,
      lens: new MeshBasicMaterial({ toneMapped: false }),
      map: poolTexture(),
    };
  }, []);
  const pool = useMemo(
    () =>
      kit.map === null
        ? null
        : new MeshBasicMaterial({
            map: kit.map,
            transparent: true,
            depthWrite: false,
            blending: AdditiveBlending,
            toneMapped: false,
          }),
    [kit],
  );
  useEffect(() => {
    kit.lens.color.set(night ? LAMPS.colour : LAMPS.offColour);
    const strength = night ? LAMPS.poolStrength.night : LAMPS.poolStrength.day;
    pool?.color.copy(new Color(LAMPS.colour).multiplyScalar(strength));
  }, [kit, pool, night]);
  useEffect(
    () => () => {
      kit.disc.dispose();
      kit.plane.dispose();
      kit.lens.dispose();
      kit.map?.dispose();
      pool?.dispose();
    },
    [kit, pool],
  );
  const lenses = useRef<InstancedMesh>(null);
  const pools = useRef<InstancedMesh>(null);
  useSpots(lenses, spots, UNDERSIDE_Y, LAMPS.fittingRadiusM);
  useSpots(pools, spots, AIRPORT_KERB.floorY + 0.012, LAMPS.poolRadiusM * 2);
  return (
    <group name="airport-kerb-downlights">
      <instancedMesh ref={lenses} args={[kit.disc, kit.lens, spots.length]} />
      {pool === null ? null : (
        <instancedMesh
          ref={pools}
          args={[kit.plane, pool, spots.length]}
          renderOrder={1}
          name="airport-kerb-pools"
        />
      )}
    </group>
  );
}

/** The travellers at the doors, standing on the forecourt's paving rather than the hall floor. */
export function KerbTravellers(): React.JSX.Element {
  return (
    <group position-y={AIRPORT_KERB.floorY} name="airport-kerb-travellers">
      {AIRPORT_KERB_TRAVELLERS.map((def, i) => (
        <AfterDoor key={def.id} turn={i}>
          <Posted def={def} />
        </AfterDoor>
      ))}
    </group>
  );
}
