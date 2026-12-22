# City life (lane `life`, branch `t23-life`)

A city of people, not a crowd. Data in `packages/content/src/life/resident*.ts`, rules in
`packages/sim/src/residents`, the street half in `packages/sim/src/ai/crowd/residents.ts`,
drawing in `apps/client/src/world/life`.

## Contracts for other lanes

**Who is at a place (MAP).** Pure, from the tables and the clock, no crowd needed:

```ts
import { residentsAt, whereIs, type PersonHere } from '@roomate/sim';

residentsAt(placeId: string, clock: SimClock): readonly PersonHere[]
// { id, name, job, doing, indoors, model }
```

- `placeId` is a `SEED_PLACES` id. Residents come first, then staff on shift from the rota
  (`WORKERS`), so an open shop names its keeper.
- `model` is a character id: show that raccoon's portrait.
- `doing` is a `ResidentDoing` (`sweep`, `nap`, `haggle`, `work` …). The words for a card are the
  card's to write.
- Nobody at home is listed, and no cast character: they may be the player.
- It changes when somebody arrives or sets off. Once a sim minute is often enough to ask.
- `whereIs(resident, clock)` says where one person is, or which two places they are between.
