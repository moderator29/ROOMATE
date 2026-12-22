/**
 * Every mouth sits where his own is painted, and covers it.
 *
 * Checked face by face on 22 December, front on, against the approved
 * sheets: at rest, happy, talking and gasping.
 */
import { describe, expect, it } from 'vitest';
import { FACE_DRAW, FACE_RIGS } from './rigs.js';

/** A colour byte as the light it stands for, and back: the shader mixes in light. */
const light = (byte: number): number => ((byte / 255 + 0.055) / 1.055) ** 2.4;
const channels = (hex: number): readonly number[] => [16, 8, 0].map((s) => (hex >> s) & 255);
const seen = (rgb: readonly number[]): number =>
  Math.sqrt((rgb[0] ?? 0) * 0.299 + (rgb[1] ?? 0) * 0.587 + (rgb[2] ?? 0) * 0.114);

describe.each(Object.entries(FACE_RIGS))('%s', (_id, rig) => {
  const { mouth, nose } = rig;
  const noseBottom = nose.y - nose.ry;

  it('has his mouth under his nose, and near it', () => {
    /* The top of a full smile's middle, and of an open lip, is still under the nose. */
    const lift = FACE_DRAW.mouthLift * mouth.halfWidth;
    expect(mouth.y + lift).toBeLessThan(noseBottom);
    expect(noseBottom - mouth.y).toBeLessThan(0.1);
  });

  it('is wider than his nose and narrower than his muzzle', () => {
    expect(mouth.halfWidth).toBeGreaterThan(nose.rx);
    expect(mouth.halfWidth).toBeLessThan(nose.rx * 2.6);
  });

  it('covers the painted mouth before it draws one', () => {
    expect(FACE_DRAW.eraseWide).toBeGreaterThan(FACE_DRAW.shaded.mouth * 1.2);
    expect(mouth.halfWidth * FACE_DRAW.eraseTall).toBeGreaterThan(0.035);
  });

  it('draws a closed mouth as a dark line, not a grey bar', () => {
    const muzzle = channels(mouth.muzzle).map(light);
    const line = channels(FACE_DRAW.mouthLineColour).map(
      (byte, i) =>
        light(byte) * (1 - FACE_DRAW.mouthLineMuzzle) +
        (muzzle[i] ?? 0) * FACE_DRAW.mouthLineMuzzle,
    );
    expect(seen(line)).toBeLessThan(0.25);
    expect(seen(line)).toBeLessThan(seen(muzzle) * 0.6);
    expect(FACE_DRAW.mouthLine).toBeLessThanOrEqual(0.12);
  });
});
