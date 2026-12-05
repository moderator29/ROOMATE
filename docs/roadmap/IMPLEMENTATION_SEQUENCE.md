# Implementation sequence

The order things get built, and why that order. Each step ends with something
runnable; none of them leaves the repository in a state nobody can demo.

## Now — close Gate 1

1. **Get it on a URL.** Vercel Drop with the built zip, a GitHub connection, or
   a valid token. Nothing below can be verified until this is done.
2. **Measure the frame rate on a real phone.** Mid-range Android, portrait. If
   it is under 30 fps, that becomes the only priority: lower the pixel ratio
   cap, cut draw calls, simplify the flat. Risk 1 in the register.
3. **Stand up the game server** so the two-device demo is reachable, then point
   `VITE_SERVER_URL` at it and re-run the multiplayer specs against the live
   host instead of localhost.
4. **Fix whatever the re-audit finds.** Blockers before nitpicks.
5. **Write the proof pack** against `ACCEPTANCE_CRITERIA.md`, report, **stop**
   and wait for written approval.

## Then — Gate 2, out the front door

Deliberately ordered so the riskiest unknown is answered before the content is
built, not after.

6. **A throwaway spike: two scenes resident at once.** Load the flat and a
   second empty room, measure draws and memory on a phone. One day. If it will
   not hold, Gate 2 is reshaped now rather than halfway through.
7. **Travel as a moment.** The camera move and the sound between two places,
   with the second place still a grey box. Cheapest thing that produces the
   most feeling; worth having before there is anything to look at.
8. **The street.** One walkable block, no shops yet.
9. **The corner grocery.** Buy food, carry it, cook it at home. The first loop
   that leaves the flat and comes back.
10. **Ambient raccoons on the street**, reusing the roommate AI with a simpler
    schedule.
11. **Money's second side**: it now leaves on more than rent.

## Before Gate 4, not after

12. **Move the simulation behind the server.** Risk 3. Doing it late means
    rewriting whatever was built on top of the browser-side clock.
13. **A `playerId` that survives a refresh.** Risk 4. Persistence needs it.

## Standing rules for every step

- Branch per prompt, small commits, green gates after each.
- Shoot the five viewports, phone first, and look at them.
- A fresh re-audit at the end, findings fixed before reporting.
- Nothing a player can see is left half-built: lock it and say so honestly,
  the way the destination screen already does.
