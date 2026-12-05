# ROOMATE — the words

Every player-facing string lives in `packages/content/src/copy/`, as typed data
with a stable id beside it. No component types a sentence. If a screen needs a
line that is not in there, the line gets added there first.

The founder's own words are locked and not up for rewriting:
`SURVIVE. DECIDE. REPEAT.`, `Life in the Trenches`, `Jump into the chaos!`,
`Be who you want!`, `Adjust your game`, `See who's the best!`.

---

## The voice in five rules

1. **A flatmate, not a narrator.** The game talks like someone already living
   there, leaning on the door frame. It never explains itself in the third
   person and never says "the player".
2. **Short, then stop.** Twelve words or fewer for anything shown in the flat.
   Screen titles are one to three words. If a line needs a comma and an "and",
   it is two lines or it is cut.
3. **Funny about the situation, never about a person.** The joke is the rent,
   the bins, the sink, the fridge. Never anyone's body, never cruel, never
   crude. These are raccoons being bad flatmates, not bullies.
4. **Blameless when it goes wrong.** Failure is the flat's fault. Every error
   says what happened in plain words and offers a verb to tap: Retry, Rejoin,
   Change name. Never "OK", never an error code, never "Oops".
5. **Nowhere in particular.** British English spelling, but no country,
   currency symbol in prose, slang, flag, landmark or holiday. "Rent", "the
   flat", "coins" are the whole world. One exclamation mark per screen at most;
   the display type does the shouting.

---

## Three do and don't pairs

| Do                                                               | Don't                                           |
| ---------------------------------------------------------------- | ----------------------------------------------- |
| `Season 1 opens when the flat does.`                             | `Coming soon!`                                  |
| `No flat at that code. Check it with your friend and try again.` | `Error 404: room not found.`                    |
| `That was somebody else's. It is yours now.`                     | `You have successfully acquired the food item.` |

Also never: emoji, lorem, `TODO`, placeholder names, "Lorem flatmate",
"Click here", "Please wait...", three exclamation marks, ALL CAPS in body copy.

---

## Where a line goes

| File              | Holds                                                 |
| ----------------- | ----------------------------------------------------- |
| `brand.ts`        | Tagline, pitch, store text, invite share text         |
| `screens.ts`      | Titles, subtitles, helpers, button labels, HUD labels |
| `empty-states.ts` | Headline plus warm second line for every empty screen |
| `errors.ts`       | Title, body and retry verb for every failure          |
| `loading.ts`      | The eight rotating loading lines                      |
| `interactions.ts` | Tag, verb label and completion line per action        |
| `needs.ts`        | Meter names, critical nudges, recovered lines         |
| `speech.ts`       | What raccoons say, keyed by trigger                   |
| `events.ts`       | Title, setup, choices and outcomes per event          |
| `quests.ts`       | Name, condition, nudge, success, failure              |
| `onboarding.ts`   | The seven first-run tips                              |
| `day-end.ts`      | The good, mixed and disaster verdicts                 |

---

## How to add a line

1. Pick the file above. If none fits, add a new small file for the area and
   export it from `copy/index.ts`; do not widen an unrelated file.
2. Write the entry as `{ id, text }`. The id is dot-separated, lower case, and
   describes the place, not the words: `screen.shop.action.buy`, not
   `screen.shop.buy.now`.
3. **Ids are permanent.** Rewording the text is free; changing an id is a
   breaking change for translation. Never reuse a retired id for new words.
4. Keep the group `as const satisfies` its type, so a missing field or a typo
   in a key fails `pnpm typecheck` rather than reaching a screen.
5. Placeholders are `{named}` and are filled with `fillCopy(line, values)`.
   Never build a sentence by joining fragments: word order changes between
   languages.
6. Read it out loud at phone width. If it wraps to three lines on 390 px, cut
   it.
7. Run `pnpm typecheck`, `pnpm lint` and `pnpm format:check` before you commit.

## How to use a line

```ts
import { COPY, fillCopy } from '@roomate/content';

playButton.textContent = COPY.screens.home.actions.play.text;
questLine.textContent = fillCopy(COPY.quests.payTheRent.condition, {
  amount: '1,000',
  day: 14,
});
```

Rotating sets (`COPY.loadingLines`, `COPY.speech.hungry`) are arrays. Pick from
them with the seeded RNG in `packages/sim`, never `Math.random`, so a replay
says the same thing twice.
