/**
 * A way in is never bare. Its small copy is in the game's own code, so it is
 * drawn in the first frame whatever the line is like, and it is a copy of the
 * picture that is there now, not of one that was drawn again since.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  THRESHOLDS,
  THRESHOLD_COPIES,
  thresholdCopy,
  thresholdPicture,
  type ThresholdId,
} from '@roomate/content';
import { Threshold } from './Threshold.tsx';

const PUBLIC = new URL('../../public', import.meta.url).pathname;
const IDS = Object.keys(THRESHOLDS) as ThresholdId[];

/** The first frame: nothing has loaded yet, and no effect has run. */
const firstFrame = (door: ThresholdId, open: boolean): string =>
  renderToStaticMarkup(createElement(Threshold, { door, open }));

describe('what stands there before the picture has come', () => {
  it.each(IDS)('%s has a copy of the picture as it is today', (id) => {
    const files = (['tall', 'wide'] as const).map((shape) =>
      readFileSync(PUBLIC + thresholdPicture(id, shape)),
    );
    const mark = createHash('sha256').update(Buffer.concat(files)).digest('hex').slice(0, 16);
    /* Drawn again? Run `python3 tools/render/thresholds/copies.py`. */
    expect(THRESHOLD_COPIES[id].of).toBe(mark);
  });

  it('copies every picture there is, and nothing else', () => {
    const drawn = readdirSync(`${PUBLIC}/thresholds`)
      .filter((file) => file.endsWith('-wide.webp'))
      .map((file) => file.replace('-wide.webp', ''));
    expect(Object.keys(THRESHOLD_COPIES).sort()).toEqual(drawn.sort());
  });

  it.each(IDS)('%s is a picture, a few hundred bytes of it', (id) => {
    const bytes = Buffer.from(THRESHOLD_COPIES[id].webp, 'base64');
    expect(bytes.subarray(0, 4).toString('latin1')).toBe('RIFF');
    expect(bytes.subarray(8, 12).toString('latin1')).toBe('WEBP');
    /* One flat colour of this size is about 60 bytes: this one has something on it. */
    expect(bytes.length).toBeGreaterThan(120);
    expect(bytes.length).toBeLessThan(620);
  });

  it.each(IDS)('%s is drawn in the first frame with nothing fetched', (id) => {
    const shut = firstFrame(id, false);
    const copy = shut.indexOf(thresholdCopy(id));
    expect(copy).toBeGreaterThan(-1);
    /* Under the picture, which is not to be seen before it is there. */
    expect(copy).toBeLessThan(shut.indexOf(thresholdPicture(id, 'wide')));
    expect(shut).not.toContain('came');
    /* The wall, and every leaf of a door that opens before the picture came. */
    const leaves = THRESHOLDS[id].opens === 'up' ? 1 : THRESHOLDS[id].leaves;
    expect(firstFrame(id, true).split(thresholdCopy(id)).length - 1).toBe(1 + leaves);
  });
});
