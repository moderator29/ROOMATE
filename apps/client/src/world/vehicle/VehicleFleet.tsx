/**
 * The fleet, mounted: five draws for every vehicle on a street.
 *
 * Callers keep a handle and write poses into it every frame (the traffic)
 * or once (the kerb). This mounts the batches, gives the paint and glass a
 * sky to reflect when the scene has no environment of its own yet, and
 * builds one waiting kind a frame.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { VEHICLE_KINDS, type VehicleKindId } from '@roomate/content';
import {
  createGradientEnvironment,
  type GradientEnvironmentSpec,
} from '../../scene/lighting/gradientEnvironment.ts';
import type { Texture } from 'three';
import { useGraphicsTier } from '../../render/graphicsTier.ts';
import { useReleased } from '../landscape/useReleased.ts';
import { VehicleFleet } from './fleet.ts';

/** A street's sky for the paint to reflect: sky over a band of buildings over road. */
const STREET_SKY = {
  key: 'fleet-street',
  width: 64,
  height: 32,
  top: '#c4d6e6',
  horizon: '#7f8a95',
  bottom: '#34363a',
  lobe: { colour: '#fff1d6', direction: [0.4, 0.8, 0.3] as const, tightness: 24, gain: 2.2 },
} as const;

/**
 * The street at night as the paint sees it: a dark sky, a warm band of lit
 * shop fronts along the horizon and the glow of the streetlamps above, so a
 * parked car's clearcoat carries a line of light instead of reading as clay.
 */
export const NIGHT_STREET_SKY = {
  key: 'fleet-street-night',
  width: 64,
  height: 32,
  top: '#1b2133',
  horizon: '#5f5a5c',
  bottom: '#0c0d10',
  lobe: { colour: '#ffd59a', direction: [0.25, 0.55, 0.6] as const, tightness: 18, gain: 2.4 },
} as const;

/**
 * What the paint is given to reflect. By day the scene's own sky, once it has
 * come. After dark a scene with a sky keeps it to itself: a map put on a
 * material is drawn at full strength however far the scene has turned its own
 * down, and that was a noon sky on every white van at nine in the evening.
 */
export function paintReflects(
  scene: Texture | null,
  sky: 'day' | 'night',
  make: (spec: GradientEnvironmentSpec) => Texture,
): Texture | null {
  if (scene === null) return make(sky === 'night' ? NIGHT_STREET_SKY : STREET_SKY);
  return sky === 'night' ? null : scene;
}

function isKindId(value: string): value is VehicleKindId {
  return VEHICLE_KINDS.some((kind) => kind.id === value);
}

export type FleetHandle = { current: VehicleFleet | null };

export function useFleetHandle(): FleetHandle {
  return useRef<VehicleFleet | null>(null);
}

export interface VehicleFleetProps {
  /** How many vehicles it must have room for. */
  readonly capacity: number;
  readonly handle: FleetHandle;
  /** Kinds to build before the first frame: a showroom, never a street. */
  readonly prepare?: readonly VehicleKindId[];
  /**
   * Which street the paint reflects when the scene has no environment of its
   * own: `paintSkyAt` of the hour. Always said: left out, it was a noon sky,
   * and every car on the road was white at night.
   */
  readonly sky: 'day' | 'night';
}

export function VehicleFleetMesh({
  capacity,
  handle,
  prepare,
  sky,
}: VehicleFleetProps): React.JSX.Element {
  const fleet = useMemo(() => new VehicleFleet(capacity), [capacity]);
  const { vehicleDetail } = useGraphicsTier().settings;
  useEffect(() => {
    fleet.detail = vehicleDetail;
  }, [fleet, vehicleDetail]);
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    handle.current = fleet;
    return (): void => {
      handle.current = null;
    };
  }, [fleet, handle]);
  /* Only when it is really gone: a disposed fleet handed over again threw on every frame. */
  useReleased(fleet, (gone) => {
    gone.dispose();
  });

  /* By value, so a caller passing a fresh array each render builds nothing twice. */
  const wanted = prepare?.join(',') ?? '';
  useEffect(() => {
    if (wanted !== '') fleet.prepare(wanted.split(',').filter(isKindId));
  }, [fleet, wanted]);

  /* What the paint was last given, for the fleet it was given to. */
  const wears = useRef<{ fleet: VehicleFleet; sky: Texture | null } | null>(null);
  useFrame(({ camera }) => {
    const asked = paintReflects(scene.environment, sky, (spec) =>
      createGradientEnvironment(gl, spec),
    );
    if (wears.current?.fleet !== fleet || wears.current.sky !== asked) {
      fleet.setEnvironment(asked);
      wears.current = { fleet, sky: asked };
    }
    fleet.tick();
    fleet.look(camera);
  });

  return <primitive object={fleet.object} />;
}
