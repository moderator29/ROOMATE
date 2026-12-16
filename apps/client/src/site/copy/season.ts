/**
 * The seasonal campaign: one switch for the whole site.
 *
 * The game's own season is `SEASON` in `@roomate/content` (winter now, with
 * snow on the sills and sleet in the streets). The site keeps its own copy
 * so the landing need not load the content chunk to dress itself; a test
 * keeps the two in step. To run a festive campaign, add a variant here with
 * its words and set `active` to it; the banner and the hero accent read it.
 * Nothing here may describe an event the game does not run.
 */

export type SeasonId = 'winter' | 'summer';

export interface SeasonCampaign {
  readonly id: SeasonId;
  readonly kicker: string;
  readonly title: string;
  readonly line: string;
  readonly action: string;
  readonly href: string;
}

export const CAMPAIGNS: Readonly<Record<SeasonId, SeasonCampaign>> = {
  winter: {
    id: 'winter',
    kicker: 'This season',
    title: 'Winter in the city',
    line: 'Snow on every sill, sleet in the streets, and a heating bill nobody wants to split.',
    action: 'See it snow',
    href: '/#s-gameplay',
  },
  summer: {
    id: 'summer',
    kicker: 'This season',
    title: 'Summer in the city',
    line: 'Long evenings, open windows and a fridge that cannot keep up.',
    action: 'See the city',
    href: '/#s-world',
  },
};

/** The campaign the site is wearing now. */
export const ACTIVE_SEASON: SeasonId = 'winter';
