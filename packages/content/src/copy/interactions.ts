/**
 * Every verb in the flat: the tag that floats over the object, the label in
 * the verb list, and the line the player gets when it finishes.
 *
 * `tag` is two or three words, because it sits in a small dark pill over the
 * world (see the HUD board). `done` is the reward line, so it is the funny one.
 */

export interface InteractionCopy {
  /** The floating action tag over the object. Very short. */
  readonly tag: { readonly id: string; readonly text: string };
  /** The row in the verb list when the object is tapped. */
  readonly label: { readonly id: string; readonly text: string };
  /** Shown when the action completes. Twelve words or fewer. */
  readonly done: { readonly id: string; readonly text: string };
}

export const INTERACTION_COPY = {
  cook: {
    tag: { id: 'action.cook.tag', text: 'Cook' },
    label: { id: 'action.cook.label', text: 'Cook a meal' },
    done: { id: 'action.cook.done', text: 'Dinner is served, and only mildly burnt.' },
  },
  eat: {
    tag: { id: 'action.eat.tag', text: 'Eat' },
    label: { id: 'action.eat.label', text: 'Sit down and eat' },
    done: { id: 'action.eat.done', text: 'Eaten standing up, like a proper flatmate.' },
  },
  raidFridge: {
    tag: { id: 'action.raid.tag', text: 'Take food' },
    label: { id: 'action.raid.label', text: 'Raid the fridge' },
    done: { id: 'action.raid.done', text: 'That was somebody else’s. It is yours now.' },
  },
  washUp: {
    tag: { id: 'action.washup.tag', text: 'Wash dishes' },
    label: { id: 'action.washup.label', text: 'Do the washing up' },
    done: { id: 'action.washup.done', text: 'Sink empty. Nobody will ever mention it.' },
  },
  makeCoffee: {
    tag: { id: 'action.coffee.tag', text: 'Make coffee' },
    label: { id: 'action.coffee.label', text: 'Put the coffee on' },
    done: { id: 'action.coffee.done', text: 'Hot, strong, and entirely for you.' },
  },
  watchTv: {
    tag: { id: 'action.tv.tag', text: 'Watch TV' },
    label: { id: 'action.tv.label', text: 'Watch something' },
    done: { id: 'action.tv.done', text: 'Three episodes gone. No regrets at all.' },
  },
  playGames: {
    tag: { id: 'action.games.tag', text: 'Play games' },
    label: { id: 'action.games.label', text: 'Play a round' },
    done: { id: 'action.games.done', text: 'You won. Nobody saw it, but you won.' },
  },
  sit: {
    tag: { id: 'action.sit.tag', text: 'Sit' },
    label: { id: 'action.sit.label', text: 'Sit down' },
    done: { id: 'action.sit.done', text: 'The good seat. Claimed, briefly.' },
  },
  nap: {
    tag: { id: 'action.nap.tag', text: 'Nap' },
    label: { id: 'action.nap.label', text: 'Take a nap' },
    done: { id: 'action.nap.done', text: 'Twenty minutes. Felt like a small holiday.' },
  },
  sleep: {
    tag: { id: 'action.sleep.tag', text: 'Sleep' },
    label: { id: 'action.sleep.label', text: 'Sleep until morning' },
    done: { id: 'action.sleep.done', text: 'A full night. The flat survived without you.' },
  },
  changeClothes: {
    tag: { id: 'action.wardrobe.tag', text: 'Wardrobe' },
    label: { id: 'action.wardrobe.label', text: 'Change clothes' },
    done: { id: 'action.wardrobe.done', text: 'New fit. Same questionable habits.' },
  },
  shower: {
    tag: { id: 'action.shower.tag', text: 'Shower' },
    label: { id: 'action.shower.label', text: 'Have a shower' },
    done: { id: 'action.shower.done', text: 'Clean, and briefly a better flatmate.' },
  },
  useToilet: {
    tag: { id: 'action.toilet.tag', text: 'Bathroom' },
    label: { id: 'action.toilet.label', text: 'Use the bathroom' },
    done: { id: 'action.toilet.done', text: 'Sorted. Door left open, naturally.' },
  },
  brushTeeth: {
    tag: { id: 'action.teeth.tag', text: 'Brush teeth' },
    label: { id: 'action.teeth.label', text: 'Brush your teeth' },
    done: { id: 'action.teeth.done', text: 'Minty. Somebody has been using your brush.' },
  },
  balcony: {
    tag: { id: 'action.balcony.tag', text: 'Balcony' },
    label: { id: 'action.balcony.label', text: 'Chill on the balcony' },
    done: { id: 'action.balcony.done', text: 'Fresh air, and nobody asking you anything.' },
  },
  wash: {
    tag: { id: 'action.wash.tag', text: 'Wash' },
    label: { id: 'action.wash.label', text: 'Put a wash on' },
    done: { id: 'action.wash.done', text: 'Spinning. Remember it this time.' },
  },
  dry: {
    tag: { id: 'action.dry.tag', text: 'Dry' },
    label: { id: 'action.dry.label', text: 'Dry the washing' },
    done: { id: 'action.dry.done', text: 'Warm laundry. The best thing in the flat.' },
  },
  fold: {
    tag: { id: 'action.fold.tag', text: 'Fold' },
    label: { id: 'action.fold.label', text: 'Fold the laundry' },
    done: { id: 'action.fold.done', text: 'Folded into a pile nobody will put away.' },
  },
  checkPost: {
    tag: { id: 'action.post.tag', text: 'Check post' },
    label: { id: 'action.post.label', text: 'Check the post' },
    done: { id: 'action.post.done', text: 'Two bills and a leaflet. Thrilling.' },
  },
} as const satisfies Readonly<Record<string, InteractionCopy>>;

export type InteractionCopyKey = keyof typeof INTERACTION_COPY;

/** Lines shared by every interaction, so no system invents its own. */
export const INTERACTION_SHARED_COPY = {
  inProgress: { id: 'action.shared.progress', text: 'Busy. Tap to stop.' },
  cancelled: { id: 'action.shared.cancelled', text: 'Left that half done.' },
  interrupted: { id: 'action.shared.interrupted', text: 'Someone needed you. Typical.' },
  occupied: { id: 'action.shared.occupied', text: 'Someone got there first.' },
  tooFar: { id: 'action.shared.toofar', text: 'Get a bit closer first.' },
  notNow: { id: 'action.shared.notnow', text: 'Not right now.' },
} as const;
