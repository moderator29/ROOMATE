# System dependency map

What depends on what, so a change can be made without discovering the blast
radius afterwards.

```
packages/content  (data, tuning, copy — depends on nothing)
        |
        v
packages/sim      (pure rules — imports content, never apps/)
        |
        +-------------------+
        v                   v
apps/server          apps/client
 (authoritative)      (render, predict, intents)
        ^                   |
        +---- packages/shared (protocol, zod) ----+
```

## Rules that hold this together

- `packages/sim` must never import from `apps/`. A lint rule and a test guard it.
- No `Math.random`, `Date.now` or timers in `packages/sim`: seeded RNG and the
  sim clock only. This is what makes a day hashable and a bug reproducible.
- Every tuning number lives in `packages/content`. A number in a component is
  a bug even when it looks right.
- The client sends intents. The server decides. Every message is validated
  with zod on the server before it reaches the simulation.

## The one that is not true yet

**The simulation currently runs in the browser.** `apps/client/src/game/localGame.ts`
owns the clock, needs, balance, rent, quests and events, while the server owns
position and a fridge boolean. Three independent reviewers found this.

It is the right shape for Gate 1, where one player's flat is their own. It is
the wrong shape the moment two players share a household, because two browsers
will disagree about the rent. Moving the simulation behind the server is the
largest single piece of architectural work on the roadmap and it belongs
**before Gate 4**, not after.

## Change-impact quick reference

| Change this             | Re-check these                                          |
| ----------------------- | ------------------------------------------------------- |
| An interaction verb     | `shared/protocol.ts` verb list, server gating, HUD copy |
| The apartment layout    | Nav reachability test, spawn points, camera framing     |
| A character's build     | Nav radius assumptions, stage framing, card layout      |
| A palette or type token | Every screenshot at all five viewports                  |
| A protocol schema       | Both sides, and an older client that will not know it   |
