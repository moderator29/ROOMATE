import { describe, expect, it } from 'vitest';
import { MARGIN } from './anchorFit.ts';
import { holdInside, underBar, underControl, type Box, type PlayArea } from './holdInside.ts';

const STICK: Box = { left: 16, right: 116, top: 712, bottom: 812 };
const KEYS: Box = { left: 234, right: 374, top: 690, bottom: 828 };
const AREA: PlayArea = {
  width: 390,
  height: 844,
  left: MARGIN,
  right: 390 - MARGIN,
  bands: [{ left: 12, right: 258, bottom: 88 }],
  controls: [STICK, KEYS],
};
const BUBBLE = { width: 180, height: 48 };

function boxOf(x: number, y: number): Box | null {
  const held = holdInside(x, y, BUBBLE, AREA);
  if (held === null) return null;
  const half = BUBBLE.width / 2;
  return { left: held.x - half, right: held.x + half, top: held.y - BUBBLE.height, bottom: held.y };
}

function overlap(a: Box, b: Box): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

describe('a label over the world', () => {
  it('stands over its owner where there is room', () => {
    expect(holdInside(195, 400, BUBBLE, AREA)).toEqual({ x: 195, y: 400, tail: 0 });
  });

  it('is whole and clear of every control wherever its owner is in shot', () => {
    let drawn = 0;
    for (let x = 0; x <= AREA.width; x += 5) {
      for (let y = 0; y <= AREA.height; y += 5) {
        const box = boxOf(x, y);
        if (box === null) continue;
        drawn += 1;
        expect(box.left, `left at ${String(x)},${String(y)}`).toBeGreaterThanOrEqual(MARGIN);
        expect(box.right).toBeLessThanOrEqual(AREA.width - MARGIN);
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.bottom).toBeLessThanOrEqual(AREA.height);
        for (const control of AREA.controls) expect(overlap(box, control)).toBe(false);
      }
    }
    expect(drawn).toBeGreaterThan(10_000);
  });

  it('slides in from the left edge and points its tail back at the speaker', () => {
    const held = holdInside(20, 400, BUBBLE, AREA);
    expect(held?.x).toBe(MARGIN + BUBBLE.width / 2);
    expect(held?.tail).toBeLessThan(0);
  });

  it('rises over the stick rather than under it', () => {
    expect(holdInside(60, 780, BUBBLE, AREA)?.y).toBeLessThan(STICK.top);
  });

  it('knows a mark under the stick from one beside it', () => {
    const pip = { width: 44, height: 44 };
    expect(underControl(60, 780, pip, AREA.controls)).toBe(true);
    expect(underControl(180, 780, pip, AREA.controls)).toBe(false);
  });

  it('is not drawn for somebody out of shot', () => {
    expect(holdInside(-30, 400, BUBBLE, AREA)).toBeNull();
    expect(holdInside(200, 900, BUBBLE, AREA)).toBeNull();
  });

  it('never shows a name through a bar along the top', () => {
    const plate = { width: 110, height: 40 };
    expect(underBar(120, 80, plate, AREA.bands)).toBe(true);
    expect(underBar(120, 110, plate, AREA.bands)).toBe(true);
    expect(underBar(120, 130, plate, AREA.bands)).toBe(false);
    expect(underBar(330, 80, plate, AREA.bands)).toBe(false);
  });
});
