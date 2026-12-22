import { describe, expect, it } from 'vitest';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { MARKET_ROW_KIT_LAYOUT } from '../marketRow.ts';
import { districtRoadNetwork } from './districtNetwork.ts';
import { districtRoads } from './districtRoads.ts';
import { layoutRoads } from './layout.ts';

describe("a district's roads", () => {
  it('are laid out once for everything that starts from them', () => {
    expect(districtRoads(MARKET_ROW_KIT_LAYOUT)).toBe(districtRoads(MARKET_ROW_LAYOUT));
  });

  it('are the same roads the kit layout would give', () => {
    expect(districtRoads(MARKET_ROW_LAYOUT)).toEqual(
      layoutRoads(districtRoadNetwork(MARKET_ROW_KIT_LAYOUT)),
    );
  });
});
