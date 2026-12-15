/**
 * A design, placed, at one level of detail: everything the renderer draws
 * and everything the game needs to know.
 *
 * Pure and deterministic. The same placement gives the same parts on every
 * device and on the server, so a door anchor the client walks a raccoon to
 * is the door the server agrees is there.
 */

import {
  FINISHES,
  OPENING,
  STOREY_HEIGHT,
  designHeight,
  volumeTop,
  type FaceSide,
  type KitTier,
  type VolumeDef,
} from '@roomate/content';
import { seedFromString } from '@roomate/sim';
import type { Bounds } from '../district/types.js';
import { emitFace, storeysOf } from './facade.js';
import { emitLot } from './lot.js';
import { emitParking } from './parking.js';
import { emptyRecords, type LocalRecords, type LocalRect } from './records.js';
import { emitRoof, emitRooftop } from './roof.js';
import { emitMast } from './mast.js';
import { emitVertical, openLevels } from './vertical.js';
import { PartSink } from './sink.js';
import type {
  AssembledBuilding,
  BuildingPlacement,
  FloorShell,
  KitBoxPart,
  Quarter,
  SlotRect,
} from './types.js';

const SIDES: readonly FaceSide[] = ['front', 'back', 'left', 'right'];

/** A local rectangle moved onto the street. Quarter turns keep it axis-aligned. */
export function rectToWorld(rect: LocalRect, x: number, z: number, facing: Quarter): Bounds {
  const angle = (facing * Math.PI) / 2;
  const cos = Math.round(Math.cos(angle));
  const sin = Math.round(Math.sin(angle));
  const corners = [
    [rect.x0, rect.z0],
    [rect.x1, rect.z0],
    [rect.x0, rect.z1],
    [rect.x1, rect.z1],
  ].map(([u = 0, v = 0]) => ({ x: x + u * cos + v * sin, z: z - u * sin + v * cos }));
  return {
    minX: Math.min(...corners.map((c) => c.x)),
    maxX: Math.max(...corners.map((c) => c.x)),
    minZ: Math.min(...corners.map((c) => c.z)),
    maxZ: Math.max(...corners.map((c) => c.z)),
  };
}

/** The window grid a distant volume is drawn with: its typical bay and storey. */
function gridOf(volume: VolumeDef): NonNullable<KitBoxPart['grid']> {
  const front = volume.faces.front ?? volume.faces.back ?? volume.faces.left ?? volume.faces.right;
  const row = front?.typical ?? [];
  const total = row.reduce((sum, bay) => sum + bay.width, 0);
  const glazed = row
    .filter((bay) => bay.module !== 'wall' && bay.module !== 'louvre' && bay.module !== 'opening')
    .reduce((sum, bay) => sum + bay.width, 0);
  const typical = volume.storeys[Math.min(1, volume.storeys.length - 1)] ?? 'residential';
  return {
    bay: row.length > 0 ? Math.max(1.2, total / row.length) : 3,
    storey: STOREY_HEIGHT[typical],
    glass: total > 0 ? Math.min(0.92, glazed / total) : 0,
    base:
      volume.base + (volume.storeys.length > 1 ? STOREY_HEIGHT[volume.storeys[0] ?? typical] : 0),
  };
}

function emitFar(sink: PartSink, volume: VolumeDef): void {
  const { x, z, width, depth } = volume;
  const top = volumeTop(volume);
  sink.farBox(
    FINISHES[volume.finish].tint,
    x,
    x + width,
    volume.base,
    top,
    z,
    z + depth,
    gridOf(volume),
  );
  if (volume.roof.parapet > 0.2) {
    sink.span(volume.roof.coping, x, x + width, top, top + volume.roof.parapet, z, z + depth);
  }
}

function floorsOf(placement: BuildingPlacement, cores: LocalRecords['cores']): FloorShell[] {
  const out: FloorShell[] = [];
  for (const volume of placement.design.volumes) {
    const inner: LocalRect = {
      x0: volume.x + OPENING.wall,
      x1: volume.x + volume.width - OPENING.wall,
      z0: volume.z + OPENING.wall,
      z1: volume.z + volume.depth - OPENING.wall,
    };
    const bounds = rectToWorld(inner, placement.x, placement.z, placement.facing);
    const own = cores
      .filter((core) => core.volume === volume.id)
      .map((core) => rectToWorld(core, placement.x, placement.z, placement.facing));
    for (const storey of storeysOf(volume)) {
      out.push({
        volume: volume.id,
        level: storey.level,
        use: storey.use,
        y: storey.y0,
        height: storey.h,
        bounds,
        cores: own,
      });
    }
  }
  return out;
}

/** A number from a string that varies the rooms without varying the building. */
function seedOf(id: string): number {
  return Math.abs(seedFromString(id)) % 100003;
}

export function assembleBuilding(placement: BuildingPlacement, tier: KitTier): AssembledBuilding {
  const { design } = placement;
  const sink = new PartSink();
  const records = emptyRecords();
  const seed = seedOf(placement.id);

  design.volumes.forEach((volume, index) => {
    if (tier === 'far') {
      emitFar(sink, volume);
      /* A pitched roof is the silhouette: it stays on at every distance. */
      if (volume.roof.type === 'gable') emitRoof(sink, volume, tier);
    } else {
      const open = openLevels(design.vertical, volume);
      for (const side of SIDES) {
        emitFace(sink, records, volume, side, tier, seed + index * 977, open);
      }
      emitRoof(sink, volume, tier);
      if (volume.base > 0.01) {
        /* The underside of a cantilever: the soffit the front door sits in the shade of. */
        sink.span(
          volume.finish,
          volume.x,
          volume.x + volume.width,
          volume.base - 0.06,
          volume.base,
          volume.z,
          volume.z + volume.depth,
        );
      }
    }
    emitRooftop(sink, records, volume, tier);
    emitVertical(sink, records, design.vertical, design.volumes, volume, tier);
    if (volume.base < 0.01 && !volume.storeys.includes('parking')) {
      records.solid.push({
        x0: volume.x,
        x1: volume.x + volume.width,
        z0: volume.z,
        z1: volume.z + volume.depth,
      });
    }
  });
  for (const mast of design.masts ?? []) emitMast(sink, records, mast, tier);
  emitParking(sink, records, design, tier);
  emitLot(sink, records, design.lot, tier);
  if (tier === 'far' && records.doors.length === 0) collectDoors(placement, records);

  const { x, z, facing } = placement;
  const angle = (facing * Math.PI) / 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const move = (u: number, v: number): { x: number; z: number } => ({
    x: x + u * cos + v * sin,
    z: z - u * sin + v * cos,
  });

  return {
    id: placement.id,
    designId: design.id,
    tier,
    parts: sink.toWorld(placement),
    colliders: records.solid.map((rect) => rectToWorld(rect, x, z, facing)),
    doors: records.doors.map((door) => ({
      ...door,
      ...move(door.x, door.z),
      id: `${placement.id}:${door.id}`,
      rotationY: door.rotationY + angle,
    })),
    parking: records.parking.map((slot) => ({
      ...slot,
      ...move(slot.x, slot.z),
      id: `${placement.id}:${slot.id}`,
      rotationY: slot.rotationY + angle,
    })),
    shopfronts: records.shopfronts.map((slot) => {
      const at = (r: SlotRect): SlotRect => ({ ...r, ...move(r.x, r.z) });
      return {
        ...slot,
        id: `${placement.id}:${slot.id}`,
        rotationY: slot.rotationY + angle,
        fascia: at(slot.fascia),
        glazing: at(slot.glazing),
        door: at(slot.door),
        awning: at(slot.awning),
        windows: slot.windows.map(at),
      };
    }),
    access: records.access.map((mouth, index) => ({
      id: `${placement.id}:access-${index}`,
      kind: mouth.kind,
      ...move((mouth.a0 + mouth.a1) / 2, 0),
      width: mouth.a1 - mouth.a0,
      rotationY: angle,
    })),
    planting: records.planting.map((slot, index) => ({
      id: `${placement.id}:plant-${index}`,
      kind: slot.kind,
      y: slot.y,
      bounds: rectToWorld(slot, x, z, facing),
    })),
    floors: floorsOf(placement, records.cores),
    lifts: records.lifts.map((shaft) => ({
      ...shaft,
      ...move(shaft.x, shaft.z),
      id: `${placement.id}:${shaft.id}`,
      bank: `${placement.id}:${shaft.bank}`,
      rotationY: shaft.rotationY + angle,
    })),
    inclines: records.inclines.map((incline) => ({
      ...incline,
      id: `${placement.id}:${incline.id}`,
      from: { ...incline.from, ...move(incline.from.x, incline.from.z) },
      to: { ...incline.to, ...move(incline.to.x, incline.to.z) },
    })),
    lobbies: records.lobbies.map((lobby) => ({
      zone: lobby.zone,
      y0: lobby.y0,
      y1: lobby.y1,
      bounds: rectToWorld(lobby, x, z, facing),
    })),
    height: designHeight(design),
    lot: rectToWorld(
      { x0: -design.lot.width / 2, x1: design.lot.width / 2, z0: -design.lot.depth, z1: 0 },
      x,
      z,
      facing,
    ),
  };
}

/**
 * Doors, slots and signs do not depend on the level of detail, but the far
 * tier draws no facades and so finds none. Assemble the near facades once,
 * into a throwaway sink, just for their records.
 */
function collectDoors(
  placement: BuildingPlacement,
  records: ReturnType<typeof emptyRecords>,
): void {
  const scratch = new PartSink();
  placement.design.volumes.forEach((volume, index) => {
    for (const side of SIDES) emitFace(scratch, records, volume, side, 'mid', index);
  });
  const scratchRecords = emptyRecords();
  emitParking(scratch, scratchRecords, placement.design, 'mid');
  records.parking.push(...scratchRecords.parking);
}

/** Where a street of kit buildings is solid, for the district's obstacle list. */
export function buildingObstacles(placements: readonly BuildingPlacement[]): Bounds[] {
  return placements.flatMap((placement) => assembleBuilding(placement, 'far').colliders);
}
