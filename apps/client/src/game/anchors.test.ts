import { beforeEach, describe, expect, it } from 'vitest';
import { clearAnchor, eachAnchor, setAnchor } from './anchors.ts';
import {
  beginPlacementFrame,
  publishPlacement,
  readPlacement,
  resetPlacements,
} from '../overlay/placements.ts';

/*
 * The register only ever holds the element, so a stub is enough: these tests
 * run on node, where there is no DOM, and nothing here touches it.
 */
const element = {} as unknown as HTMLElement;
const point = (): readonly [number, number, number] => [0, 0, 0];

const ids = (): string[] => {
  const out: string[] = [];
  eachAnchor((_anchor, id) => out.push(id));
  return out;
};

describe('world anchors', () => {
  beforeEach(() => {
    resetPlacements();
    for (const id of ids()) clearAnchor(id);
  });

  it('hands every registered anchor to a visitor', () => {
    setAnchor('plate-boss', element, point);
    expect(ids()).toEqual(['plate-boss']);
  });

  it('takes the projected point away with the anchor', () => {
    setAnchor('plate-boss', element, point);
    beginPlacementFrame();
    publishPlacement('plate-boss', 40, 90, false);
    expect(readPlacement('plate-boss')).not.toBeNull();

    clearAnchor('plate-boss');
    // The element has gone, so its last point must not be readable: an
    // arrow that reads it would point at where the raccoon used to be.
    expect(readPlacement('plate-boss')).toBeNull();
    expect(ids()).toEqual([]);
  });
});
