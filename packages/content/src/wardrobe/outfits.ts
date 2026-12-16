/**
 * Saved outfits: the words and the numbers.
 *
 * The directive asks for outfits you can keep and put back on. The rules are
 * in `packages/sim/src/wardrobe/outfit.ts`; what is here is everything a
 * screen reads — how many may be kept, what they are called before you name
 * one, and the lines the wardrobe prints.
 *
 * Its own copy table rather than a corner of `copy.ts`, for the same reason
 * the larder and the journey have theirs: a screen's words should sit beside
 * the screen's numbers, and a table with eighty unrelated keys in it is one
 * nobody reads before adding the eighty-first.
 */

/** How many outfits may be kept, and what a new one is called. */
export const OUTFIT_TUNING = {
  /**
   * Four. A phone held sideways gives about 330 px of usable height on the
   * wardrobe, which is one row of cards; four fit that row at the 44 px
   * touch target with their names readable, and a fifth starts a scroll on
   * the screen `CLAUDE.md` §3 says must not scroll.
   */
  most: 4,
  /** The longest a name may be, so a card never has to shrink its type. */
  longestName: 18,
} as const;

/**
 * The slots a kept outfit leaves bare, whatever was on when it was kept.
 *
 * Barefoot is the default and no outfit puts footwear on a raccoon by itself
 * (DECISIONS, 10 December). Slippers worn to the kitchen are a choice made
 * that morning, not part of the look, so a saved outfit starts barefoot and
 * putting it back on brings the raccoon back to bare feet.
 */
export const OUTFIT_BARE_SLOTS = ['feet'] as const;

/**
 * What an unnamed outfit is called, in the order they are offered.
 *
 * Plain descriptions of an occasion rather than numbers: "Outfit 3" is the
 * filler `CLAUDE.md` §6 bans, and a player who saves two looks wants to tell
 * them apart at a glance. The player can rename any of them.
 */
export const OUTFIT_NAMES: readonly string[] = ['Everyday', 'Night out', 'Working', 'Sunday'];

/** The name a new outfit takes, given the names already in use. */
export function nextOutfitName(taken: readonly string[]): string {
  const free = OUTFIT_NAMES.find((name) => !taken.includes(name));
  if (free !== undefined) return free;
  for (let n = 2; ; n += 1) {
    const name = `${OUTFIT_NAMES[0]} ${n}`;
    if (!taken.includes(name)) return name;
  }
}

export const OUTFIT_COPY = {
  'outfit.heading': 'Outfits',
  'outfit.note': 'Put a look back on in one tap.',
  'outfit.save': 'Keep this look',
  'outfit.save.full': 'All four kept. Replace one to save another.',
  'outfit.saved': '{name} kept.',
  'outfit.wear': 'Wear',
  'outfit.wearing': 'On now',
  'outfit.worn': '{name} on.',
  'outfit.nothing': 'Nothing on to keep.',
  'outfit.bare': 'Nothing on',
  'outfit.slots': '{count} pieces',
  'outfit.slot': 'One piece',
  'outfit.part': '{wearable} of {named} — the rest is gone',
  'outfit.gone': '{names} gone. The rest went on.',
  'outfit.gone.all': 'All of it is gone. Nothing to put on.',
  'outfit.rename': 'Rename',
  'outfit.rename.title': 'Name this outfit',
  'outfit.rename.save': 'Keep the name',
  'outfit.forget': 'Forget',
  'outfit.forget.title': 'Forget {name}?',
  'outfit.forget.line': 'The clothes stay yours. Only the note goes.',
  'outfit.forget.yes': 'Forget it',
  'outfit.forget.no': 'Keep it',
  'outfit.forgot': '{name} forgotten.',
  'outfit.empty.title': 'No outfits kept yet',
  'outfit.empty.line': 'Put something on, then keep the look.',
} as const;

export type OutfitCopyId = keyof typeof OUTFIT_COPY;

export type OutfitVars = Readonly<Record<string, string | number>>;

/**
 * One line, with its holes filled.
 *
 * A hole nobody fills is left as written: a visible `{name}` in testing is a
 * bug somebody fixes, an empty gap is one nobody sees.
 */
export function outfitText(id: OutfitCopyId, vars: OutfitVars = {}): string {
  const line: string = OUTFIT_COPY[id];
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}
