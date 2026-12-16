import { describe, expect, it } from 'vitest';
import { LANDMARK_TOWER, bannerArt, towerTenant } from '@roomate/content';
import { MARKET_ROW_LAYOUT, MARKET_ROW_TOWERS } from '../marketRow.ts';
import { closesAStreet, planTowerSignage, towerUse } from './towerSignage.ts';

const bounds = MARKET_ROW_LAYOUT.bounds;
const plan = planTowerSignage(MARKET_ROW_TOWERS, bounds);

describe('the towers’ signs', () => {
  it('tags some towers as homes and gives them no adverts', () => {
    const homes = MARKET_ROW_TOWERS.filter((tower) => towerUse(tower, bounds) === 'residential');
    expect(homes.length).toBeGreaterThan(20);
    for (const face of plan.faces) {
      if (face.format !== 'crown' || face.y > 8) continue;
      expect(towerTenant(face.art)?.use).toBe('residential');
    }
    for (const face of plan.faces.filter((f) => f.format === 'facade')) {
      expect(towerTenant(face.art)?.use).not.toBe('residential');
    }
  });

  it('brands every tower that closes the view down a main street, on the roof and down the face', () => {
    const ends = MARKET_ROW_TOWERS.filter((tower) => closesAStreet(tower, bounds));
    expect(ends.length).toBeGreaterThan(3);
    const tall = plan.faces.filter((face) => face.format === 'facade');
    expect(tall.length).toBeGreaterThan(ends.length);
    for (const face of plan.faces) expect(bannerArt(face.art), face.art).toBeDefined();
  });

  it('gives the landmark the landlord’s name and its gold lights', () => {
    const hero = MARKET_ROW_TOWERS.find((tower) => tower.id === LANDMARK_TOWER.towerId);
    expect(hero).toBeDefined();
    expect(plan.faces.some((face) => face.art === 'keyhole')).toBe(true);
    expect(
      plan.pieces.filter((piece) => piece.colour === LANDMARK_TOWER.gold).length,
    ).toBeGreaterThanOrEqual(8);
  });
});
