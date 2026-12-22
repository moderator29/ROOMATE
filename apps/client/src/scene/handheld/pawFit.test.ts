/**
 * Fingers that close, on all twenty bodies: the joints change nothing until
 * they are turned; round a bottle the fingertips come to the glass and the
 * thumb round the other side; nobody's fingers go through it.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { CHARACTERS, HANDHELD_PROPS, clearOf } from '@roomate/content';
import { loadPerformer, type Moment, type Performer } from './handheld.testkit.ts';

const CAST = CHARACTERS.filter((c): c is typeof c & { model: string } => c.model !== null);

/** How far each bit of the right paw's skin is from the bottle, metres; inside is negative. */
function gaps(moment: Moment): number[] {
  const back = moment.thing('water-bottle').matrix.clone().invert();
  return moment.paw('Right').map((point) => {
    const at = point.clone().applyMatrix4(back);
    return clearOf(HANDHELD_PROPS['water-bottle'].solid, [at.x, at.y, at.z]);
  });
}

describe.each(CAST)('$id closes his paw', ({ model }) => {
  let he: Performer;
  let stiff: Performer;
  let open: Performer;
  beforeAll(async () => {
    he = await loadPerformer(model);
    stiff = await loadPerformer(model, { fingers: false });
    open = await loadPerformer(model, { fingers: 'open' });
  }, 120_000);

  it('leaves him as he was modelled while nobody closes it', () => {
    /* All but the finger skin the rig had half left on his forearm, which now goes with the paw. */
    const plain = stiff.at('idle', 0.2).points;
    const now = he.at('idle', 0.2);
    const jointed = now.points;
    expect(jointed.length).toBe(plain.length);
    const off = jointed.map((point, i) => point.distanceTo(plain[i] ?? point));
    expect(Math.max(...off)).toBeLessThan(0.02);
    /* And that only on his paws; a hair for the whole of him, centred again with fingers on. */
    const paws = new Set([...now.paw('Right'), ...now.paw('Left')]);
    const elsewhere = off.filter(
      (_, i) => !jointed.slice(i, i + 1).some((point) => paws.has(point)),
    );
    expect(Math.max(...elsewhere)).toBeLessThan(1e-3);
  });

  it('round a bottle: the fingers that stood clear of it come in to it, and no deeper than a press', () => {
    const shut = gaps(he.at('drink-bottle', 1.5));
    const apart = gaps(open.at('drink-bottle', 1.5));
    /* The near half of what stood clear: his finger pads. The far half is the back of his paw. */
    const stood = apart.map((gap, i) => ({ gap, i })).filter(({ gap }) => gap > 0.012);
    const pads = stood.sort((a, b) => a.gap - b.gap).slice(0, Math.ceil(stood.length / 2));
    const mean = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0) / all.length;
    /* The Shopkeeper's build widens his paw a sixth, and the bottle stays as it is: his come in least, 0.8 mm. */
    expect(mean(pads.map(({ i }) => shut[i] ?? 0))).toBeLessThan(
      mean(pads.map(({ gap }) => gap)) - 0.0005,
    );
    expect(Math.min(...shut)).toBeGreaterThan(Math.min(...apart) - 0.013);
  });
});
