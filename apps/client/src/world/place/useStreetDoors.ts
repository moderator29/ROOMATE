/**
 * The front doors he walks out of (`STREET_DOORS`): the floor past the sill,
 * the line that says what stepping out is, and the moment he is through.
 */

import { useEffect, useMemo } from 'react';
import {
  STREET_DOOR,
  leadsToTheWalk,
  streetDoorsAt,
  type InteriorDef,
  type StreetDoorDef,
} from '@roomate/content';
import { pastDoor, withStreetDoors, type Obstacles, type StreetDoorway } from '@roomate/sim';
import { useToasts } from '../../state/toasts.ts';
import { walkFrom, walkLine } from '../../hud/go/onFoot.ts';

const POLL_MS = 80;

interface Hung {
  readonly door: StreetDoorDef;
  readonly way: StreetDoorway;
}

export function hungDoors(place: string, interior: InteriorDef): readonly Hung[] {
  return streetDoorsAt(place).flatMap((door) => {
    const object = interior.objects.find(({ id }) => id === door.objectId);
    if (object === undefined) return [];
    const { x, z } = object;
    /* A leaf on hinges lies along its own depth. */
    const width = Math.max(object.width, object.depth);
    return [{ door, way: { side: door.side, x, z, width, opens: door.to !== null } }];
  });
}

/** Metres to the nearest bit of a doorway: the middle of a wide one may be a walk away. */
function distanceTo(way: StreetDoorway, at: { readonly x: number; readonly z: number }): number {
  const alongX = way.side === 'north' || way.side === 'south';
  const [along, across] = alongX ? [at.x - way.x, at.z - way.z] : [at.z - way.z, at.x - way.x];
  return Math.hypot(Math.max(0, Math.abs(along) - way.width / 2), across);
}

/** What he is told on his way up to a door: why it is shut, or what is out there. */
function lineAt(door: StreetDoorDef): string | null {
  if (door.to === null) return door.shutLine ?? null;
  if (!leadsToTheWalk(door)) return null;
  const walk = walkFrom(door.from);
  return walk === null ? null : walkLine(walk);
}

export function useStreetDoors({
  place,
  interior,
  room,
  at,
  enabled,
  onThrough,
}: {
  readonly place: string;
  readonly interior: InteriorDef;
  /** The room as built, before its doors lead anywhere. */
  readonly room: Obstacles;
  readonly at: { readonly current: { readonly x: number; readonly z: number } };
  /** Off while he is already on his way. */
  readonly enabled: boolean;
  readonly onThrough: (door: StreetDoorDef) => void;
}): Obstacles {
  const doors = useMemo(() => hungDoors(place, interior), [place, interior]);

  useEffect(() => {
    if (!enabled || doors.length === 0) return;
    const told = new Set<string>();
    /* The furthest he has been from each door since he last came or was told: one he has just come in by has nothing to say until he turns round. */
    const furthest = new Map<string, number>();
    /* He may be put down past a sill, or be left there by a door that said no: he goes in first. */
    const outside = new Set(
      doors.filter(({ way }) => pastDoor(at.current, way, room) > 0).map(({ door }) => door.id),
    );
    const timer = window.setInterval(() => {
      const here = at.current;
      for (const { door, way } of doors) {
        const off = distanceTo(way, here);
        const most = Math.max(off, furthest.get(door.id) ?? 0);
        furthest.set(door.id, most);
        if (off > STREET_DOOR.forgets) told.delete(door.id);
        else if (
          off < STREET_DOOR.saysAt &&
          most - off > STREET_DOOR.comingBy &&
          !told.has(door.id)
        ) {
          told.add(door.id);
          const line = lineAt(door);
          if (line !== null) useToasts.getState().push(line);
        }
        const past = pastDoor(here, way, room);
        if (past < 0) outside.delete(door.id);
        if (!way.opens || off > STREET_DOOR.outside || past < STREET_DOOR.throughAt) continue;
        if (outside.has(door.id)) continue;
        outside.add(door.id);
        onThrough(door);
      }
    }, POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [doors, room, at, enabled, onThrough]);

  return useMemo(
    () =>
      withStreetDoors(
        room,
        doors.map(({ way }) => way),
      ),
    [room, doors],
  );
}
