import { describe, expect, it } from 'vitest';
import { FACE_DRAW, FACE_RIGS, type EyeStyle } from './rigs.js';

/**
 * What each approved sheet in `docs/refs/characters/` draws over the eyes,
 * checked raccoon by raccoon on 22 December (`docs/design/SYSTEM.md`,
 * "Lenses, raccoon by raccoon"). The sheet is the authority: a rig that
 * drifts from this table has changed a character's look.
 *
 * - `hidden`: sunglasses with no eye behind them.
 * - `hint`: sunglasses with an eye faintly through the lens.
 * - `read`: clear or lightly tinted glasses; the eyes read in full.
 * - `none`: no glasses.
 */
type Drawn = 'hidden' | 'hint' | 'read' | 'none';

const SHEETS: Readonly<Record<string, Drawn>> = {
  banker: 'hint',
  billpayer: 'read',
  boss: 'hidden',
  bosslady: 'none',
  caretaker: 'hidden',
  cook: 'hidden',
  cryptodegen: 'hint',
  freeloader: 'read',
  gymbro: 'hint',
  influencer: 'hidden',
  landlord: 'none',
  meterreader: 'none',
  musician: 'hidden',
  nightowl: 'hint',
  nurse: 'read',
  rider: 'hint',
  server: 'hidden',
  shopkeeper: 'hidden',
  student: 'read',
  techbro: 'hidden',
};

/** A hint of an eye is at most this much of it; more and the sunglasses read as clear. */
const HINT_MOST = 0.35;

const STYLE: Readonly<Record<Drawn, readonly EyeStyle[]>> = {
  hidden: ['hidden'],
  hint: ['tinted'],
  /* Clear frames are painted on the model and need no lens of the rig's own. */
  read: ['tinted', 'open'],
  none: ['open'],
};

describe('face rigs against the approved sheets', () => {
  it('lists every rig', () => {
    expect(Object.keys(SHEETS).sort()).toEqual(Object.keys(FACE_RIGS).sort());
  });

  for (const [id, drawn] of Object.entries(SHEETS)) {
    it(`${id}: ${drawn}`, () => {
      const rig = FACE_RIGS[id as keyof typeof FACE_RIGS];
      if (rig === undefined) throw new Error(`No rig for ${id}.`);
      expect(STYLE[drawn]).toContain(rig.eye.style);
      const show = rig.lens?.show ?? FACE_DRAW.lensShow;
      if (drawn === 'hint') {
        expect(rig.lens).not.toBeNull();
        expect(show).toBeGreaterThan(0);
        expect(show).toBeLessThanOrEqual(HINT_MOST);
      }
      if (drawn === 'read' && rig.eye.style === 'tinted') expect(show).toBeGreaterThan(0.6);
      if (drawn === 'none') expect(rig.lens).toBeNull();
    });
  }
});
