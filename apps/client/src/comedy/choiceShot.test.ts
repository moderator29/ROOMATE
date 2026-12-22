import { describe, expect, it } from 'vitest';
import { sceneRoom, shotOf, type Rect, type Shot } from './choiceShot.ts';

const SHEET: Rect = { left: 0, top: 500, right: 390, bottom: 844 };

/** Where a rectangle of the camera's own picture lands once it is framed. */
function seen(rect: Rect, { x, y, scale }: Shot): Rect {
  return {
    left: (rect.left - x) / scale,
    right: (rect.right - x) / scale,
    top: (rect.top - y) / scale,
    bottom: (rect.bottom - y) / scale,
  };
}

describe('the shot for a choice', () => {
  const room = sceneRoom(390, 844, SHEET);

  it('keeps the scene in the top 55 percent held upright, clear of the sheet', () => {
    expect(room.bottom).toBeLessThanOrEqual(844 * 0.55);
    expect(room.bottom).toBeLessThan(SHEET.top);
  });

  it('puts both faces in that room, wherever they stood', () => {
    for (const faces of [
      { left: 160, top: 430, right: 330, bottom: 560 },
      { left: 10, top: 600, right: 120, bottom: 700 },
      { left: 40, top: 300, right: 380, bottom: 420 },
    ]) {
      const at = seen(faces, shotOf(faces, null, room));
      expect(at.left).toBeGreaterThanOrEqual(room.left);
      expect(at.right).toBeLessThanOrEqual(room.right);
      expect(at.top).toBeGreaterThanOrEqual(room.top);
      expect(at.bottom).toBeLessThanOrEqual(room.bottom);
    }
  });

  it('comes closer to one small face, but only so far', () => {
    expect(shotOf({ left: 190, top: 400, right: 210, bottom: 420 }, null, room).scale).toBe(0.72);
  });

  it('keeps the player whole when the other is too far off for one picture', () => {
    const player = { left: 150, top: 420, right: 230, bottom: 600 };
    const at = seen(
      player,
      shotOf(player, { left: 1200, top: 100, right: 1240, bottom: 150 }, room),
    );
    expect(at.left).toBeGreaterThanOrEqual(room.left);
    expect(at.right).toBeLessThanOrEqual(room.right);
    expect(at.bottom).toBeLessThanOrEqual(room.bottom);
  });

  it('gives the scene the left of a sideways screen', () => {
    const side = sceneRoom(844, 390, { left: 500, top: 20, right: 780, bottom: 370 });
    expect(side.right).toBeLessThan(500);
    expect(side.bottom).toBeGreaterThan(350);
  });
});
