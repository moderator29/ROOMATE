/**
 * One feature, one name.
 *
 * `docs/UI-AUDIT.md` found four navigation systems — the shell's tab bar,
 * the flat's tab bar, the Home screen's quick links and the pause map —
 * carrying the same destination under up to three different names at three
 * different ranks. The Bag was "Inventory" in a tab and "Bag" on the map;
 * Ranks was "Leaderboard" at the top of its own screen; Badges was
 * "Profile"; the Kerb was "the Kerb" in one place and "The Kerb" in
 * another. A player cannot learn a product whose parts rename themselves
 * depending on which door they came through.
 *
 * So this walks every system, collects every name each route is given —
 * including the title at the top of the screen it opens — and fails if any
 * route wears more than one. Adding a destination to a bar under a new name
 * now breaks the build instead of quietly costing a player a minute.
 */

import { describe, expect, it } from 'vitest';
import { WAYS, larderText, t, tl, tt, tw } from '@roomate/content';
import { FLAT_TABS, QUICK_LINKS, SHELL_TABS } from './navigation.tsx';
import { WAY_TARGETS } from './pause/wayBindings.ts';
import type { Route } from '../state/router.ts';

/**
 * The heading each screen puts at the top of itself.
 *
 * Written out rather than scraped, because a screen's title is a decision:
 * this list is the one place to look to see what the game calls its own
 * parts. A route missing from it is a route whose screen has no title of
 * its own — the game screen, the boot screen, the character studio.
 */
const SCREEN_TITLE: Partial<Record<Route, string>> = {
  inventory: t('inventory.title'),
  leaderboard: t('leaderboard.title'),
  friends: t('friends.title'),
  profile: t('profile.title'),
  shop: t('shop.title'),
  events: t('events.title'),
  map: t('destinations.title'),
  stats: t('stats.title'),
  wardrobe: t('wardrobe.title'),
  den: t('den.title'),
  mileposts: t('mileposts.title'),
  jar: t('jar.title'),
  trail: t('trail.title'),
  stash: t('stash.title'),
  papers: t('papers.title'),
  larder: larderText('larder.title'),
  life: tl('life.title'),
  work: tw('work.title'),
  kerb: tt('kerb.title'),
  forecourt: tt('yard.title'),
};

/** Every name the interface gives each route, by where it was found. */
function namesByRoute(): Map<Route, Map<string, string[]>> {
  const found = new Map<Route, Map<string, string[]>>();
  const add = (route: string, name: string, where: string): void => {
    const key = route as Route;
    const names = found.get(key) ?? new Map<string, string[]>();
    names.set(name, [...(names.get(name) ?? []), where]);
    found.set(key, names);
  };

  for (const tab of SHELL_TABS) add(tab.id, tab.label, 'the shell tab bar');
  for (const tab of FLAT_TABS) add(tab.id, tab.label, 'the flat tab bar');
  for (const link of QUICK_LINKS) add(link.route, link.label, 'the Home quick links');
  for (const group of WAYS) {
    for (const way of group.ways) {
      const route = WAY_TARGETS[way.id];
      if (route !== undefined) add(route, way.label, `the pause map (${group.title})`);
    }
  }
  for (const [route, title] of Object.entries(SCREEN_TITLE)) {
    if (title !== undefined) add(route, title, 'the screen itself');
  }
  return found;
}

describe('navigation names', () => {
  it('gives every destination exactly one name', () => {
    const clashes: string[] = [];
    for (const [route, names] of namesByRoute()) {
      if (names.size < 2) continue;
      const said = [...names]
        .map(([name, where]) => `"${name}" in ${where.join(' and ')}`)
        .join(', against ');
      clashes.push(`${route} is ${said}`);
    }
    expect(clashes, clashes.join('\n')).toEqual([]);
  });

  it('names every destination it offers', () => {
    const blank: string[] = [];
    for (const [route, names] of namesByRoute()) {
      for (const name of names.keys()) {
        if (name.trim() === '') blank.push(`${route} is offered with no name at all`);
      }
    }
    expect(blank, blank.join('\n')).toEqual([]);
  });

  it('opens a real screen from every way on the pause map', () => {
    // The pause map is the widest system and the easiest to let rot: a way
    // whose target is gone is a tile that does nothing when pressed.
    const dangling = WAYS.flatMap((group) =>
      group.ways.filter((way) => WAY_TARGETS[way.id] === undefined).map((way) => way.label),
    );
    expect(
      dangling,
      `ways on the pause map with no route behind them: ${dangling.join(', ')}`,
    ).toEqual([]);
  });
});
