/**
 * The founder, 14 December (docs/refs/founder-bugs/2026-12-14/inside-wardrobe.png):
 * "Slippers On" was offered to a raccoon standing there in shoes. An
 * option has to fit what the player can see on his feet: from shoes or
 * sandals it is a change of footwear, and once slippers are on it is not
 * offered at all.
 */
import { describe, expect, it } from 'vitest';
import {
  CHARACTERS,
  FLAT_3B,
  FOOTWEAR,
  FOOTWEAR_OF_ITEM,
  type Footwear,
  type ObjectDef,
} from '@roomate/content';
import { createClock } from '../clock/clock.js';
import { createNeeds } from '../needs/needs.js';
import { createHousehold } from '../economy/household.js';
import { feetOf } from './feet.js';
import {
  interactablesInRange,
  interactSpot,
  resolveInteraction,
  type InteractWorld,
} from './interact.js';
import { interactionTargets } from './targets.js';

const SLIPPERS: ObjectDef | undefined = FLAT_3B.objects.find((one) => one.kind === 'slippers');

function standingAtSlippers(feet: Footwear): InteractWorld {
  if (SLIPPERS === undefined) throw new Error('Flat 3B has no slippers');
  const spot = interactSpot(SLIPPERS);
  return {
    apartment: FLAT_3B,
    clock: createClock(),
    household: createHousehold(),
    actors: [{ id: 'me', x: spot.x, z: spot.z, needs: createNeeds(), busy: false, feet }],
  };
}

/** Every tag the action button or the panel would show for the slippers. */
function slipperTags(feet: Footwear): readonly string[] {
  const world = standingAtSlippers(feet);
  const nearby = interactablesInRange(world, 'me');
  const fromPrompt = nearby
    .filter((thing) => thing.objectId === SLIPPERS?.id)
    .flatMap((thing) => thing.interactions.map((def) => def.tag));
  const fromPanel = interactionTargets({
    nearby,
    within: [],
    greetable: [],
    needs: createNeeds(),
    busy: false,
    household: createHousehold(),
    running: null,
  })
    .filter((target) => target.id === SLIPPERS?.id)
    .flatMap((target) => target.actions.map((action) => action.label));
  expect(fromPanel).toEqual(fromPrompt);
  return fromPrompt;
}

describe('slippers, by what is already on his feet', () => {
  it('the flat has a pair to change into', () => {
    expect(SLIPPERS).toBeDefined();
  });

  /*
   * "Swap Shoes" over "your slippers": the action button fits about sixteen
   * letters at 844x390, and "Change Into Slippers" was cut to "Change Into
   * Sli…". The second line already names the slippers.
   */
  it('in shoes, offers a swap for the slippers, never plain "Slippers On"', () => {
    expect(slipperTags('shoes')).toEqual(['Swap Shoes']);
  });

  it('in sandals, the same change', () => {
    expect(slipperTags('sandals')).toEqual(['Swap Sandals']);
  });

  it('barefoot or in socks, slippers on', () => {
    expect(slipperTags('none')).toEqual(['Slippers On']);
    expect(slipperTags('socks')).toEqual(['Slippers On']);
  });

  it('already in slippers, offers nothing for the slippers at all', () => {
    expect(slipperTags('slippers')).toEqual([]);
  });

  it('and the rules refuse it even if asked directly', () => {
    const result = resolveInteraction(
      standingAtSlippers('slippers'),
      'me',
      SLIPPERS?.id ?? '',
      'change',
    );
    expect(result.ok).toBe(false);
    const allowed = resolveInteraction(
      standingAtSlippers('shoes'),
      'me',
      SLIPPERS?.id ?? '',
      'change',
    );
    expect(allowed.ok).toBe(true);
  });
});

describe('what is on his feet', () => {
  it('is his own art when nothing is worn there', () => {
    expect(feetOf('shoes', undefined)).toBe('shoes');
    expect(feetOf('none', undefined)).toBe('none');
  });

  it('is whatever he wears there when something is', () => {
    expect(feetOf('shoes', 'house-slippers')).toBe('slippers');
    expect(feetOf('none', 'work-boots')).toBe('shoes');
    expect(feetOf('slippers', 'flip-flops')).toBe('sandals');
  });

  it('knows the kind of every item sold for the feet', () => {
    const sold = FOOTWEAR.map((item) => item.id).sort();
    expect(Object.keys(FOOTWEAR_OF_ITEM).sort()).toEqual(sold);
  });

  /*
   * A record of the check by eye against the rendered body portraits
   * (`apps/client/public/assets/portraits/<id>-body.png`), not a derivation:
   * change one without opening the portrait and this fails and says so.
   */
  it('matches the approved art for the whole cast', () => {
    const byFeet = (feet: Footwear): readonly string[] =>
      CHARACTERS.filter((one) => one.ownFootwear === feet)
        .map((one) => one.id)
        .sort();
    /* The Boss Lady has no approved sheet yet, so she is barefoot, the default. */
    expect(byFeet('none')).toEqual([
      'boss',
      'bosslady',
      'caretaker',
      'cook',
      'server',
      'shopkeeper',
    ]);
    expect(byFeet('slippers')).toEqual(['nightowl']);
    expect(byFeet('sandals')).toEqual(['cryptodegen', 'freeloader']);
    expect(byFeet('socks')).toEqual([]);
  });
});
