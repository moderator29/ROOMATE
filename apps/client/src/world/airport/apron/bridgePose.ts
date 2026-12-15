/**
 * Where a jet bridge's cab is: docked at the front door of the aircraft on
 * its stand, or drawn back toward the building when the stand is empty, and
 * easing between the two over the first and last moments an aircraft is
 * parked. Pure, so it can be tested without a scene.
 */

import { STANDS, type StandDef } from '@roomate/content';
import { doorOf, parkedCentre, type AircraftPose } from '@roomate/sim';

/** How long the bridge takes to drive out to a door, or back, in seconds. */
export const BRIDGE_DRIVE_SECONDS = 24;
/** The cab's centre stands this far out from the door, metres. */
const CAB_OFF = 1.8;
/** A drawn-back bridge reaches this far from its rotunda. */
const PARKED_REACH = 12;
/** The rotunda's floor, where every bridge leaves the building. */
export const LINK_FLOOR = 3.4;

export interface BridgePose {
  readonly standId: string;
  readonly rotunda: { readonly x: number; readonly z: number };
  /** The cab's centre on its floor, and which way the cab faces (radians, 0 is +z). */
  readonly cab: { readonly x: number; readonly y: number; readonly z: number };
  readonly cabYaw: number;
  /** 0 drawn back, 1 docked at a door. */
  readonly docked: number;
}

function ease(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/** Where the cab docks to the door of an aircraft at a heading and place. */
function dockAt(aircraft: Pick<AircraftPose, 'x' | 'z' | 'y' | 'heading' | 'airframe'>): {
  x: number;
  y: number;
  z: number;
  yaw: number;
} {
  const door = doorOf(aircraft);
  /* Out from the left side of the fuselage. */
  const lx = Math.cos(aircraft.heading);
  const lz = -Math.sin(aircraft.heading);
  return {
    x: door.x + lx * CAB_OFF,
    y: door.y - 1.05,
    z: door.z + lz * CAB_OFF,
    yaw: Math.atan2(-lx, -lz),
  };
}

/** Where a stand's bridge rests: toward where its usual aircraft's door would be. */
function restAt(stand: StandDef): { x: number; y: number; z: number; yaw: number } {
  const r = stand.rotunda ?? { x: stand.x, z: stand.noseZ };
  const at = parkedCentre(stand, stand.airframe);
  const door = dockAt({ ...at, y: 0, heading: 0, airframe: stand.airframe });
  const dx = door.x - r.x;
  const dz = door.z - r.z;
  const len = Math.hypot(dx, dz) || 1;
  const reach = Math.min(PARKED_REACH, len);
  return {
    x: r.x + (dx / len) * reach,
    y: LINK_FLOOR - 0.4,
    z: r.z + (dz / len) * reach,
    yaw: Math.atan2(dx, dz),
  };
}

/** Every contact stand's bridge, given the aircraft on the field. */
export function bridgePoses(aircraft: readonly AircraftPose[]): BridgePose[] {
  return STANDS.filter((s) => s.rotunda !== undefined).map((stand) => {
    const rotunda = stand.rotunda ?? { x: stand.x, z: stand.noseZ };
    const rest = restAt(stand);
    const parked = aircraft.find((a) => a.standId === stand.id && a.phase === 'parked');
    let docked = 0;
    let dock = rest;
    if (parked !== undefined) {
      dock = dockAt(parked);
      docked =
        ease(parked.phaseSeconds / BRIDGE_DRIVE_SECONDS) *
        ease((parked.phaseLength - parked.phaseSeconds - 6) / BRIDGE_DRIVE_SECONDS);
    }
    let turn = dock.yaw - rest.yaw;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    return {
      standId: stand.id,
      rotunda,
      cab: {
        x: rest.x + (dock.x - rest.x) * docked,
        y: rest.y + (dock.y - rest.y) * docked,
        z: rest.z + (dock.z - rest.z) * docked,
      },
      cabYaw: rest.yaw + turn * docked,
      docked,
    };
  });
}
