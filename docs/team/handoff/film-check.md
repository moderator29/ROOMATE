# Handoff: character flow and the game's own faults (`t23-films`)

Friends' homes have their own page: `visits.md`.

## Faults known and left for after the films

- **Feet sink into the car's carpet**, 6 to 13 cm by body, in every seat (`carLegs` in `packages/content/src/clips/kit.ts`: it puts the ankles near the floor, not the soles). Nothing reaches the car's underside (`onWheels.test.ts`). Seen only by a lens in the footwell.
- **Two rowing side by side** (`seated-argue`) want 0.8 m between seats; the airport's and the Mend's benches give 0.60 to 0.68 m, so wide heads meet. No sitter there plays it. `seatOverTime.test.ts` says so and lets it off.
- **Number 14's street door** is one piece with the house front and cannot open.
- **Fern Close is green** while the city is under snow. Session E owns the district.

## Checks that run with the unit tests

| Test (in `apps/client/src/scene/`) | Asks                                                                                     |
| ---------------------------------- | ---------------------------------------------------------------------------------------- |
| `rigDraws.test.ts`                 | the whole rig mounted and played for a second: is he drawn, and his own size             |
| `clips/seatOverTime.test.ts`       | every seated clip played through on every shape of seat, and the heads of two neighbours |
| `clips/onWheels.test.ts`           | all twenty in every seat of the car; six riders on bicycles                              |
| `clips/neckHolds.test.ts`          | the face against the chest, in every clip and all the way round                          |
| `outside/doorLanding.test.ts`      | what stands behind an upper home's front door                                            |
