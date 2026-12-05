# Store and marketing copy

Not player-facing inside the game, so it does not live in the copy system.
Every string the app shows a player comes from `packages/content/src/copy.ts`
through `t()`; this file is for the places outside the app — a store listing,
a share sheet, a pitch deck.

Rescued on 2026-12-05 from `packages/content/src/copy/brand.ts`, which nothing
imported. See `docs/DECISIONS.md`.

## Names

- Name: **ROOMATE**
- Subtitle: **Life in the Trenches**
- Studio: **EBEN STUDIO**

## Taglines

- Founder's line, locked: **SURVIVE. DECIDE. REPEAT.**
- Alternates, unused: RENT. CHORES. REVENGE. · ONE FLAT. FOUR RACCOONS. ·
  SHARE. SURVIVE. SETTLE UP.

## Pitch

- Short: Four raccoons, one flat, and rent that never waits.
- Longer: Live with strangers. Split the rent. Hide your snacks.

## Store description

ROOMATE is a life sim about sharing a flat with raccoons who cannot be
trusted. Cook, clean, nap, and quietly eat somebody else's leftovers. Keep
Health, Hunger and Sanity off the floor while the clock runs and the rent
comes round. Every knock at the door is a choice with a consequence, and
sometimes a reward. Play with friends or with whoever turns up. Survive.
Decide. Repeat.

Short form: A life sim about rent, chores and raccoons you cannot trust.

## Invites

- Share line: The flat has a spare key. Come and split the rent.
- With a code: Join my flat in ROOMATE. Room code: {code}
- Confirmation: Link copied. Send it before they change their mind.

When invites are built, these move into `copy.ts` as `invite.*` ids, because
at that point a player reads them inside the app.
