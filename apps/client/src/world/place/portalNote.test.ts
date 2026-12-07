/**
 * The rule that stops a way-out pill saying its own name twice.
 *
 * `Into Number 14` over `Number 14` is what the founder was looking at in
 * `docs/screens/lane2/street-390x844.png`. The fix is a rule rather than a
 * fix to that one portal, so a pill added later cannot repeat it.
 */

import { describe, expect, it } from 'vitest';
import { PORTALS } from '@roomate/content';
import { noteAdds } from './PortalPrompt.tsx';

describe('noteAdds', () => {
  it('drops a note that only repeats the label', () => {
    expect(noteAdds('Into Number 14', 'Number 14')).toBe(false);
    expect(noteAdds('Out to the street', 'the street')).toBe(false);
    expect(noteAdds('Into the grocer', 'Grocer')).toBe(false);
  });

  it('keeps a note that says something the label does not', () => {
    expect(noteAdds('Into Number 14', 'Ground floor')).toBe(true);
    expect(noteAdds('Out to the street', 'Market Row')).toBe(true);
    expect(noteAdds('Lift to ground', 'Ground floor')).toBe(true);
  });

  it('leaves no portal in the game printing its own name twice', () => {
    const repeated = PORTALS.filter(
      (portal) => portal.note !== undefined && !noteAdds(portal.label, portal.note),
    );
    expect(repeated.map((portal) => portal.id)).toEqual([]);
  });
});
