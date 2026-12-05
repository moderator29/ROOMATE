/**
 * The meters, in words.
 *
 * Health, Hunger and Sanity are the three the HUD board shows. Energy,
 * hygiene and social sit underneath them and surface in the expanded panel,
 * so they get the same treatment.
 *
 * `nudge` fires when the meter goes critical. `recovered` fires when it comes
 * back out, so the player hears the win as well as the warning.
 */

export type NeedCopyKey = 'health' | 'hunger' | 'sanity' | 'energy' | 'hygiene' | 'social';

export interface NeedCopy {
  readonly name: { readonly id: string; readonly text: string };
  /** One line when the meter goes critical. A nudge, not a telling-off. */
  readonly nudge: { readonly id: string; readonly text: string };
  /** One line when it climbs back out of trouble. */
  readonly recovered: { readonly id: string; readonly text: string };
}

export const NEED_COPY = {
  health: {
    name: { id: 'need.health.name', text: 'Health' },
    nudge: { id: 'need.health.nudge', text: 'You look rough. Eat, wash, sleep, in any order.' },
    recovered: { id: 'need.health.recovered', text: 'Back on your feet. Keep it there.' },
  },
  hunger: {
    name: { id: 'need.hunger.name', text: 'Hunger' },
    nudge: { id: 'need.hunger.nudge', text: 'Starving. The fridge is right there.' },
    recovered: { id: 'need.hunger.recovered', text: 'Fed. The world makes sense again.' },
  },
  sanity: {
    name: { id: 'need.sanity.name', text: 'Sanity' },
    nudge: { id: 'need.sanity.nudge', text: 'Fraying. Go and sit somewhere quiet.' },
    recovered: { id: 'need.sanity.recovered', text: 'Calm again. The flat got quieter.' },
  },
  energy: {
    name: { id: 'need.energy.name', text: 'Energy' },
    nudge: { id: 'need.energy.nudge', text: 'Running on nothing. The bed is right there.' },
    recovered: { id: 'need.energy.recovered', text: 'Rested. Dangerous amounts of energy.' },
  },
  hygiene: {
    name: { id: 'need.hygiene.name', text: 'Hygiene' },
    nudge: { id: 'need.hygiene.nudge', text: 'Properly grim. The shower is free.' },
    recovered: { id: 'need.hygiene.recovered', text: 'Clean. Enjoy the twenty minutes it lasts.' },
  },
  social: {
    name: { id: 'need.social.name', text: 'Social' },
    nudge: { id: 'need.social.nudge', text: 'Too much alone time. Go and annoy someone.' },
    recovered: { id: 'need.social.recovered', text: 'Good chat. You remember how people work.' },
  },
} as const satisfies Readonly<Record<NeedCopyKey, NeedCopy>>;

/** Shared furniture around the needs panel. */
export const NEED_PANEL_COPY = {
  title: { id: 'need.panel.title', text: 'Needs' },
  expand: { id: 'need.panel.expand', text: 'Show all' },
  collapse: { id: 'need.panel.collapse', text: 'Show less' },
  allGood: { id: 'need.panel.allgood', text: 'Everything is fine. Suspiciously fine.' },
  oneCritical: { id: 'need.panel.one', text: 'One meter needs you.' },
  manyCritical: { id: 'need.panel.many', text: '{count} meters need you.' },
} as const;
