/**
 * The camera is fixed at 45 degrees, so staging is arithmetic and arithmetic
 * can be asserted. Every test here is the same question: is the face in
 * frame?
 */

import { describe, expect, it } from 'vitest';
import { CAMERA, PAIR_STAGING, WATCHER_RING } from '@roomate/content';
import {
  bearingTo,
  facesCamera,
  pairAnchors,
  watcherRing,
  TOWARDS_CAMERA,
  type Bystander,
} from './staging.js';

const ANCHOR = { x: 2, z: 3 };

function forward(facing: number): { x: number; z: number } {
  return { x: Math.sin(facing), z: Math.cos(facing) };
}

describe('the camera constraint itself', () => {
  it('reads its bearing from the one place it is tuned', () => {
    expect(TOWARDS_CAMERA).toBeCloseTo((CAMERA.yaw * Math.PI) / 180, 10);
  });

  it('proves the cost: two raccoons eye to eye cannot both be in frame', () => {
    for (let facing = -Math.PI; facing < Math.PI; facing += Math.PI / 36) {
      // Facing each other means facings a half turn apart. One of the pair
      // is always looking away from the lens. This is the constraint the
      // founder was told about, asserted rather than asserted-at.
      expect(facesCamera(facing) && facesCamera(facing + Math.PI)).toBe(false);
    }
  });
});

describe('a pair, anchored', () => {
  it('puts both faces in frame', () => {
    const [left, right] = pairAnchors(ANCHOR);
    expect(facesCamera(left.facing)).toBe(true);
    expect(facesCamera(right.facing)).toBe(true);
  });

  it('stands them the tuned distance apart, centred on the anchor', () => {
    const [left, right] = pairAnchors(ANCHOR);
    expect(Math.hypot(left.x - right.x, left.z - right.z)).toBeCloseTo(
      PAIR_STAGING.apartMetres,
      6,
    );
    expect((left.x + right.x) / 2).toBeCloseTo(ANCHOR.x, 6);
    expect((left.z + right.z) / 2).toBeCloseTo(ANCHOR.z, 6);
  });

  it('stands them square across the frame, not one behind the other', () => {
    const [left, right] = pairAnchors(ANCHOR);
    // The line between them has no component towards the camera, so neither
    // is hidden behind the other at any zoom level.
    const along = forward(TOWARDS_CAMERA);
    const between = { x: right.x - left.x, z: right.z - left.z };
    expect(between.x * along.x + between.z * along.z).toBeCloseTo(0, 6);
  });

  it('pays for the inset with the head, so the gaze still lands', () => {
    const [left, right] = pairAnchors(ANCHOR);
    const inset = (PAIR_STAGING.insetDegrees * Math.PI) / 180;
    // Body plus head turn is exactly the bearing to the partner, which is
    // what makes it a conversation and not two raccoons facing a wall.
    expect(left.facing + left.headTurn).toBeCloseTo(
      bearingTo(left.x, left.z, right.x, right.z, 0),
      6,
    );
    expect(right.facing + right.headTurn).toBeCloseTo(
      bearingTo(right.x, right.z, left.x, left.z, 0),
      6,
    );
    expect(Math.abs(left.headTurn)).toBeCloseTo(inset, 6);
  });
});

describe('a performer and a ring of watchers', () => {
  const crowd: readonly Bystander[] = [
    { id: 'a', x: 2.4, z: 3.2 },
    { id: 'b', x: 1.2, z: 2.1 },
    { id: 'c', x: 3.9, z: 4.4 },
    { id: 'd', x: 0.4, z: 1.2 },
    { id: 'e', x: 5.2, z: 6.1 },
    { id: 'f', x: 5.6, z: 6.6 },
    { id: 'g', x: 40, z: 40 },
  ];

  it('leaves out anybody too far away to have noticed', () => {
    expect(watcherRing(ANCHOR, crowd).map((w) => w.id)).not.toContain('g');
  });

  it('caps the ring, nearest first', () => {
    const ring = watcherRing(ANCHOR, crowd);
    expect(ring).toHaveLength(WATCHER_RING.maxWatchers);
    expect(ring[0]?.id).toBe('a');
  });

  it('turns every watcher towards the performer', () => {
    for (const watcher of watcherRing(ANCHOR, crowd)) {
      expect(watcher.spot.facing).toBeCloseTo(
        bearingTo(watcher.spot.x, watcher.spot.z, ANCHOR.x, ANCHOR.z, 0),
        6,
      );
    }
  });

  it('keeps every watcher face in frame, which a full circle would not', () => {
    for (const watcher of watcherRing(ANCHOR, crowd)) {
      expect(facesCamera(watcher.spot.facing)).toBe(true);
    }
  });

  it('stands them the tuned radius back, and never closer than the floor', () => {
    for (const watcher of watcherRing(ANCHOR, crowd, { radiusMetres: 0.2 })) {
      const back = Math.hypot(watcher.spot.x - ANCHOR.x, watcher.spot.z - ANCHOR.z);
      expect(back).toBeCloseTo(WATCHER_RING.minRadiusMetres, 6);
    }
  });

  it('puts a lone watcher dead centre of the arc, behind the performer', () => {
    const [only] = watcherRing(ANCHOR, [{ id: 'a', x: 2.4, z: 3.2 }]);
    expect(only).toBeDefined();
    expect(only?.spot.facing).toBeCloseTo(TOWARDS_CAMERA, 6);
  });

  it('reports the walk, so a beat can decide whether there is time', () => {
    for (const watcher of watcherRing(ANCHOR, crowd)) {
      expect(watcher.walkMetres).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(watcher.walkMetres)).toBe(true);
    }
  });

  it('is empty when nobody is about, rather than inventing a crowd', () => {
    expect(watcherRing(ANCHOR, [])).toHaveLength(0);
  });
});
