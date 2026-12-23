import { describe, expect, it } from 'vitest';
import type { CharacterId } from '@roomate/content';
import { askFor, comeIn, gone, openHall, type HallActor } from './hallCast.ts';

const parts = (cast: readonly HallActor[]): string[] => cast.map((a) => `${a.id} ${a.part}`);

describe('who is in the hall', () => {
  it('keeps the one standing here until the next is ready, so it is never empty', () => {
    let cast = askFor(openHall('boss'), 'nurse');
    expect(parts(cast)).toEqual(['boss here', 'nurse coming']);
    cast = comeIn(cast, 1, false);
    expect(parts(cast)).toEqual(['boss going', 'nurse here']);
    expect(parts(gone(cast, 0))).toEqual(['nurse here']);
  });

  it('lets a thumb run along the whole tray without anybody queueing at the door', () => {
    const tray: readonly CharacterId[] = ['billpayer', 'freeloader', 'cryptodegen', 'nightowl'];
    let cast = openHall('boss');
    for (const id of tray) cast = askFor(cast, id);
    expect(parts(cast)).toEqual(['boss here', 'nightowl coming']);
  });

  it('never has more than two leaving, and nobody standing twice', () => {
    let cast = openHall('boss');
    for (const id of ['billpayer', 'freeloader', 'cryptodegen', 'nightowl'] as const) {
      cast = askFor(cast, id);
      cast = comeIn(cast, Math.max(...cast.map((a) => a.key)), false);
      expect(cast.filter((a) => a.part === 'here')).toHaveLength(1);
      expect(cast.filter((a) => a.part === 'going').length).toBeLessThanOrEqual(2);
      expect(new Set(cast.map((a) => a.place)).size).toBe(cast.length);
    }
  });

  it('drops one who was replaced before he was through the door', () => {
    let cast = comeIn(askFor(openHall('boss'), 'nurse'), 1, false);
    cast = comeIn(askFor(gone(cast, 0), 'cook'), 2, true);
    expect(parts(cast)).toEqual(['cook here']);
  });

  it('calls the next one off when the one standing here is tapped again', () => {
    expect(parts(askFor(askFor(openHall('boss'), 'nurse'), 'boss'))).toEqual(['boss here']);
  });

  it('lets the same raccoon be asked for again while he is still leaving', () => {
    let cast = comeIn(askFor(openHall('boss'), 'nurse'), 1, false);
    cast = askFor(cast, 'boss');
    expect(parts(cast)).toEqual(['boss going', 'nurse here', 'boss coming']);
    expect(new Set(cast.map((a) => a.key)).size).toBe(3);
  });
});
