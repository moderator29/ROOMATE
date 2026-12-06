# Gate 1 — the Clean Demo: what is in, what is out

The Clean Demo is a small, finished, high-end slice of the real game that
someone can hold on a phone. Small is the point. Everything below is either
**IN** and must be finished to a shippable standard, or **OUT** and must not
be half-built where a player can see it.

## IN

| Area           | What "finished" means                                                 |
| -------------- | --------------------------------------------------------------------- |
| Boot           | Determinate bar, the game's own voice, no flash of the wrong colour   |
| Title          | Wordmark over a real view of the flat, live raccoon, Play / Create    |
| Create         | Four steps: raccoon, personality, build, name. Undo and randomise     |
| Character test | Three raccoons, idle/walk/run, four angles, drag to turn              |
| The flat       | One apartment, walk it, use objects, needs, chores, rent, quests      |
| Roommates      | Three AI raccoons on their own daily schedules, who speak and react   |
| Two devices    | Host a flat, share a code, both raccoons visible and interpolated     |
| Shell screens  | Home, map, shop, inventory, friends, events, stats, profile, settings |

## OUT — deliberately, until a later gate

Leaving the world outside the flat **locked and honest** is a decision, not an
omission: `packages/content/src/destinations.ts` lists five more places with a
written line each, so the map tells the truth about what is coming instead of
pretending it does not exist.

- Anywhere but Flat 3B: the grocery, the noodle place, the park, the transport
  hub, the nightlife strip
- Buying, selling or owning anything
- Accounts, saves that survive a new device, friends who are real people
- Any second apartment, any second household
- Progression past one in-game week

## Done means

Gate 1 is complete when every row in the IN table is finished, every finding
from a fresh re-audit is fixed, the gates in CLAUDE.md section 9 are green, it
is **deployed and reachable on a URL**, and the proof pack in
`ACCEPTANCE_CRITERIA.md` is signed off. Then stop and wait for approval.

## Status, 2026-12-05

Everything in the IN table is built. The only incomplete row is **two
devices**: it is proven locally with seven passing end-to-end tests across two
real browsers, but it is not on a URL, because the game server has nowhere to
run yet. See `docs/TODO.md` for the exact blocker.
