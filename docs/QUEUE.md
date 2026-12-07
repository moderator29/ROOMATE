# QUEUE: everything the founder has asked for, and where it stands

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

| # | What he asked for | Who has it | State |
| --- | --- | --- | --- |
| 1 | The fridge does not open; no groceries inside; nothing is shown in the hand | Lane P | In progress — `FEEL.md` §2, §3 |
| 2 | You can act from across the room; nothing tells you to walk over | Lane P | In progress — `FEEL.md` §1 |
| 3 | Actions take too long; the ring spins on everything | Lane P | In progress — `FEEL.md` §4 |
| 4 | Raccoon sits and sleeps on the floor, not the sofa | Lane P | Fix built (`restAt`), proving |
| 5 | The lift should be a journey: doors, stepping in, choosing a floor | Lane H | In progress — `FEEL.md` §5 |
| 6 | The cars do not look like cars; the street is empty | Lane I | In progress — `FEEL.md` §6 |
| 7 | Paying for a cab should feel like paying | Lane I | In progress — `FEEL.md` §8 |
| 8 | The camera zooms out until the raccoon is gone | Lane R | Started today |
| 9 | Pause should help you understand the game; more inner navigation | Lane S | Started today |
| 10 | Shops do not open | Lane K | Cause found and fixed on the branch, proved by a walked test; waiting on `main` |
| 11 | The wall frame blinks | Lane P | Not yet started |
| 12 | Message other characters; they are real people behind them | Lane T | Spawning — see `FEEL.md` §12 |
| 13 | Send money to another player | Lane T | Spawning |
| 14 | Stop calling it a demo; this is the platform | Coordinator | In progress — see below |
| 15 | Hospital, nightlife, neighbours, police, prison, school | Lane Q | Rules built; screens have no door yet |

## Closed

| What | How it was closed |
| --- | --- |
| Six tabs answered with a joke instead of opening their screens | Every tab now calls `go()`; the joke sheet is gone |
| `?at=<venue>` shipped in the production bundle | Gated to dev builds; the district generator fell out of the bundle with it |
| The Life screens were on `main` with nothing exporting their rules | Sim barrel exports them; build green |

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
