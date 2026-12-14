import { describe, expect, it } from 'vitest';
import { COMFORT, type InteriorObjectDef, type InteriorRoomDef } from '@roomate/content';
import { comfortAt, comfortDrain, comfortOf, heatAt, roomHeat } from './comfort.js';

const room: InteriorRoomDef = { id: 'den', name: 'Den', x: [0, 4], z: [0, 4], floor: 'board' };

const appliance = (kind: InteriorObjectDef['kind'], powered: boolean): InteriorObjectDef => ({
  id: `${kind}-1`,
  kind,
  room: 'den',
  x: 2,
  z: 2,
  width: 0.5,
  depth: 0.5,
  height: 0.5,
  rotation: 0,
  solid: false,
  powered,
});

const AFTERNOON = 15 * 60;
const NIGHT = 4 * 60;

describe('the air in a room', () => {
  it('is warmest in the afternoon and coolest before dawn', () => {
    expect(heatAt(AFTERNOON)).toBeGreaterThan(heatAt(NIGHT));
    expect(heatAt(AFTERNOON)).toBeCloseTo(COMFORT.heatByHour[15] ?? 0, 6);
  });

  it('runs smoothly between the hours and wraps at midnight', () => {
    const half = heatAt(15 * 60 + 30);
    expect(half).toBeLessThanOrEqual(Math.max(heatAt(15 * 60), heatAt(16 * 60)));
    expect(heatAt(1440 + 60)).toBeCloseTo(heatAt(60), 6);
  });

  it('makes a warm room hot on an afternoon with nothing on', () => {
    expect(comfortOf(roomHeat(AFTERNOON, room, []))).toBe('hot');
  });

  it('is cooled by a turning fan, and more by the air conditioning', () => {
    const fan = roomHeat(AFTERNOON, room, [appliance('ceiling-fan', true)]);
    const ac = roomHeat(AFTERNOON, room, [appliance('air-con', true)]);
    expect(fan).toBeLessThan(roomHeat(AFTERNOON, room, []));
    expect(ac).toBeLessThan(fan);
    expect(comfortOf(ac)).toBe('comfortable');
  });

  it('is not cooled by an appliance that is off, or one in another room', () => {
    const off = roomHeat(AFTERNOON, room, [appliance('air-con', false)]);
    const elsewhere = roomHeat(AFTERNOON, room, [{ ...appliance('air-con', true), x: 9 }]);
    expect(off).toBeCloseTo(roomHeat(AFTERNOON, room, []), 6);
    expect(elsewhere).toBeCloseTo(off, 6);
  });

  it('tires a raccoon faster in a hot room and leaves a comfortable one alone', () => {
    expect(comfortDrain('hot').energy).toBeGreaterThan(1);
    expect(comfortDrain('comfortable')).toEqual({});
  });

  it('reads the room under a point, and outside every room is comfortable', () => {
    const interior = { rooms: [room], objects: [appliance('air-con', true)] };
    expect(comfortAt(interior, 2, 2, AFTERNOON)).toBe('comfortable');
    expect(comfortAt({ rooms: [room], objects: [] }, 2, 2, AFTERNOON)).toBe('hot');
    expect(comfortAt(interior, 20, 20, AFTERNOON)).toBe('comfortable');
  });
});
