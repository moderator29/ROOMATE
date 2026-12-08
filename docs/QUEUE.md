# QUEUE: everything the founder has asked for, and where it stands

> **STANDING ORDER, 2026-12-08: nothing is pushed to `main`.**
>
> His words: *"Don't push any work to main again for now until I say so
> push them to working branch"*.
>
> Work still gets committed and pushed, to `demo-wallet-profile` only, as
> often as it is green — losing a lane's work to a reclaimed container is
> not a trade worth making. But `main` is what deploys to his live site,
> and it stays where it is until he lifts this. `main` is currently at
> `cfadd10`, the Batch A landing.
>
> This outranks any lane's judgement that something is ready, and it
> outranks mine.

He asked for this file directly:

> any message I sent go back to it all and understand all flow around it and
> how to make it work … any msg I sent don't just forget what you working on
> rn add it to queue send to agent to understand and work on them as queue

So nothing he says is handled once and dropped. It lands here, it gets a
lane, and it stays until it is actually done and he has seen it. The
coordinator keeps this file; lanes read it to see what is coming at them.

**Nothing here is closed because a lane said it was done.** It is closed when
it is on `main`, built, and visible in a screenshot somebody looked at.

---

## Open, in priority order

Three lanes, since he cut it to three. Each carries a slice of `FEEL.md`
and the queue rows that slice answers.

| # | What he asked for | Lane | State |
| --- | --- | --- | --- |
| 1 | The fridge does not open; no groceries inside | Lane 1 | In progress — `FEEL.md` §2 |
| 2 | You can act from across the room; nothing tells you to walk over | Lane 1 | In progress — `FEEL.md` §1 |
| 3 | Actions take too long; the ring spins on everything | Lane 1 | In progress — `FEEL.md` §4. Sitting still draws a ring; raised today |
| 11 | The wall frame blinks | Lane 1 | In progress |
| 5 | The lift should be a journey: doors, stepping in, choosing a floor | Lane 2 | In progress — `FEEL.md` §5 |
| 6 | The cars do not look like cars; the street is empty | Lane 2 | In progress — `FEEL.md` §6 |
| 7 | Paying for a cab should feel like paying | Lane 2 | In progress — `FEEL.md` §8 |
| 8 | The camera zooms out until the raccoon is gone | Lane 2 | In progress — `FEEL.md` §7 |
| 9 | Pause should help you understand the game | Lane 3 | Screen is live; depth still owed — `FEEL.md` §9 |
| 12 | Message other characters; they are real people behind them | Lane 3 | In progress — `FEEL.md` §12 |
| 13 | Send money to another player | Lane 3 | In progress |
| 15 | Hospital, nightlife, neighbours, police, prison, school | Lane 3 | Rules on `main`; the screens have a door now, the places do not |
| 14 | Stop calling it a demo; this is the platform | Coordinator | `DEMO_CHARACTERS` is the last of it — see below |
| — | Sound and feedback on every action | **nobody** | Unowned. Its lane died; he has not said whether to reissue it |

## Closed

A row closes when it is on `main`, built, deployed, and somebody has
looked at the shot.

| What | How it was closed |
| --- | --- |
| Six tabs answered with a joke instead of opening their screens | Every tab calls `go()`; the joke sheet is gone. Live in `38422ed` |
| The raccoon sat and slept on the floor, not the sofa | `restAt` seats him on the cushion; `docs/screens/laneP/phone-sit-sofa.png` |
| Shops would not open | A shut shop is shut, and the keeper stands where he can be seen |
| `?at=<venue>` shipped in the production bundle | Gated to dev; the district generator fell out of the bundle with it |
| The Life screens were on `main` with nothing exporting their rules | Sim barrel exports them |
| Nothing was ever visible in the raccoon's hands | `CarriedThing` rides the `hand-right` socket. Live in `38422ed` |

---

## 14, in full: this is the platform, not a demo

> we not building demo anymore we are building the actually platform tell all
> the agents and make it know delete any infos saying demo

This is a change of standard, not a word swap. A demo may have a room that
is a sketch; a platform may not. Concretely:

- **`docs/PROOF.md` and the "Clean Demo" gate framing** shape how every lane
  decides what "done" means. They are being rewritten to say platform.
- **`DEMO_CHARACTERS`** is the identifier for the three playable raccoons,
  used across a dozen files. It becomes `CHARACTERS`. A rename that wide
  will collide with eight lanes mid-edit, so it lands in one commit at a
  quiet moment, not piecemeal.
- **No player-visible string says demo.** Checked today: none does.
- The bar that follows from it: no screen a player can reach may contain a
  joke standing in for a feature, a number that is not the real number, or a
  line that reads as finished copy while carrying nothing. That is now
  `FEEL.md` §10, and it is the rule the six tabs broke.

---

## How a lane uses this file

1. Find your row. Open the `FEEL.md` section it points at.
2. Open the founder's own screenshot in `docs/refs/founder/`. Look at it.
3. Play the thing as it is now, in a browser, and watch it fail.
4. Write down the steps a person takes. Build those.
5. Screenshot at the five sizes, look at the shots yourself, then report.

If you finish a row, say so and say what proves it. The coordinator closes
rows; lanes do not.
