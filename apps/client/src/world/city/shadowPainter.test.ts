import { describe, expect, it } from 'vitest';
import { TOWER_SHADOW } from '@roomate/content';
import { towerShadows } from '@roomate/world';
import { MARKET_ROW_CITY_BOXES } from '../marketRow.ts';
import { createShadowPainter, type Sheet } from './shadowPainter.ts';

type Did = readonly [what: string, ...at: unknown[]];

/** A sheet that writes down what is done to it. */
function sheet(): Sheet & { readonly did: Did[] } {
  const did: Did[] = [];
  const note =
    (what: string) =>
    (...at: unknown[]): void => {
      did.push([what, ...at]);
    };
  const context = {
    clearRect: note('clear'),
    beginPath: note('begin'),
    moveTo: note('move'),
    lineTo: note('line'),
    fill: note('fill'),
    drawImage: note('copy'),
    fillStyle: '',
    filter: '',
  };
  return { did, context, canvas: {} as unknown as CanvasImageSource };
}

const LOW: readonly [number, number, number] = [0.8, 0.2, 0.3];
const LATER: readonly [number, number, number] = [0.7, 0.15, 0.5];
const shapes = (at: Sheet & { readonly did: Did[] }): number =>
  at.did.filter(([what]) => what === 'move').length;

describe('the towers’ shadows', () => {
  const casting = towerShadows(MARKET_ROW_CITY_BOXES, LOW, TOWER_SHADOW.reach).length;

  it('paints no more than a few towers in a frame, and hands over only the whole', () => {
    const [draft, out] = [sheet(), sheet()];
    const painter = createShadowPainter(MARKET_ROW_CITY_BOXES, draft);
    painter.aim(LOW);
    let frames = 0;
    for (; frames < 1000; frames += 1) {
      const before = shapes(draft);
      const whole = painter.step(out);
      expect(shapes(draft) - before).toBeLessThanOrEqual(TOWER_SHADOW.perFrame);
      if (whole) break;
      expect(out.did).toEqual([]);
    }
    expect(shapes(draft)).toBe(casting);
    expect(out.did.map(([what]) => what)).toEqual(['clear', 'copy']);
    expect(frames).toBe(Math.ceil(casting / TOWER_SHADOW.perFrame));
  });

  it('rests when the sun has not moved', () => {
    const [draft, out] = [sheet(), sheet()];
    const painter = createShadowPainter(MARKET_ROW_CITY_BOXES, draft);
    painter.aim(LOW);
    painter.finish(out);
    const did = draft.did.length;
    expect(painter.step(out)).toBe(false);
    expect(draft.did).toHaveLength(did);
  });

  it('finishes the picture it is on before it starts on the next sun', () => {
    const [draft, out] = [sheet(), sheet()];
    const painter = createShadowPainter(MARKET_ROW_CITY_BOXES, draft);
    painter.aim(LOW);
    painter.step(out);
    painter.aim(LATER);
    while (!painter.step(out));
    expect(shapes(draft)).toBe(casting);
    painter.finish(out);
    expect(out.did.filter(([what]) => what === 'copy')).toHaveLength(2);
  });
});
