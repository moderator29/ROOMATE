# Handoff: calling on friends (`t23-films`), 22 December 2026

Who lives where, when they open, who comes to supper and what they say: `packages/content/src/homes/hosts.ts`. The rules: `packages/sim/src/visits/host.ts`. The knock and the body: `apps/client/src/world/visits/`.

## For whoever merges `t23-life`

`residentTypes.ts` and `residents.ts` are here byte for byte from `t23-life`, so that a host has one timetable. Ten of the eleven weeks are read by nothing until that merge.

- **Hours have one truth: the week in `residents.ts`.** A host is in when his week says `home`; a supper guest comes only once his week has him home. Nothing copies those hours.
- **Place still has two.** The weeks send the Tech Bro home to `in-flats-west` and the Shopkeeper to `in-flats-east` on Market Row. `homeOf(id)` says where they really live: Glasshouse and Number 4, Fern Close. In the merge, a `home` stop of somebody with a `homeOf` should be a spot in that home (they ride there, so `away: true`), or the street and the front door disagree. The leg gets longer, so check `HOST_FEEL.leavesEarlyMinutes`.
- The Night Owl has no week: his hours are `atHome` on his row. If life gives him one, delete `atHome`.
- Supper guests at Number 4 are drawn there while the street may still have them walking home. After the merge, draw a guest on the street only when `guestsNow` does not list him.

## Wish

Number 14's street door is one fixed piece with the house front (`heroPieces.ts`), so nobody can open it from the pavement.
