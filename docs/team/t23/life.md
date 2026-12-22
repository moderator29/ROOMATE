# City life (lane `life`, branch `t23-life`)

A city of people, not a crowd. Data in `packages/content/src/life/resident*.ts`, rules in
`packages/sim/src/residents`, the street half in `packages/sim/src/ai/crowd/residents.ts`,
drawing in `apps/client/src/world/life`.

## Contracts for other lanes

**Who is at a place (MAP).** Pure, from the tables and the clock, no crowd needed:

```ts
import { residentsAt, whereIs, type PersonHere } from '@roomate/sim';

residentsAt(placeId: string, clock: SimClock, playerIs?: string | null): readonly PersonHere[]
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

**Room for residents.** `RESIDENT_ROOM` (`packages/content/src/life/residentFeel.ts`): passers-by and
citizens walk through a resident's corner and do not stand about in it.

## Plan

- [x] Eleven residents by their approved names, with a job, a temper and a whole week, checked every five minutes
- [x] `residentsAt` and `whereIs` for the map
- [x] On the street in the crowd's own list, taking places in it (450 people, residents included)
- [x] Notice, one hello at a time, remembering, stepping aside, objecting, heads turning at a fuss
- [x] First view: the Green Crate's corner at lunch
- [x] The objecting looked at in the running game: the sweeper and his pile
- [ ] Stepping aside looked at in the running game (proved in node only)
- [ ] Residents in shops, the mall and on trains: today they are counted there, not drawn
- [ ] Small street events from the comedy library, two or three residents at a time
- [ ] The ten keepers get a life after closing
- [ ] Night, rain and all six sizes looked at

## Decisions

- **One raccoon each.** The approved models are not resized or recoloured, so a resident is told
  apart by which raccoon they are, what they hold and what they do. No flatmate plays a stranger.
  If the player is that raccoon, the resident is left out.
- **Drawn on the ground, walked on the flat.** The crowd's rules know nothing of kerbs
  (`standing.ts`, `streetHeight`).
- **Lines say when they are true** (`ResidentLine`): a time of day, or snow. A test holds them to it.
- **Placed, not rolled.** A resident is out when their week says so. Weather does not move them yet.
- **Real seats only.** The game leaves the generator's benches out and draws the road kit's, the
  café chairs and the square's. `streetGround.ts` hands those to the residents, and
  `residents.test.ts` runs on that ground.
- **After dark they are indoors or by a light** (`lit` on a spot), from 18:45 to 07:00, on the real
  clock. The hours are in `RESIDENT_DARK`, one line to change.
- **Arms are aimed, not turned** (`residentAct.ts`): the idles hold their arms differently, so an
  added turn waved on one raccoon and scratched the chin on another.

## Requests

- **Controls:** arriving on this pavement the camera opens facing the shop wall, so the first thing a
  player sees at the corner is green paint. A drag fixes it; it eases back after 1.6 s of walking.
- **Bodies:** a resident's gestures end at the paw. Open or closed paws would help the telling-off.
- **Market Row:** if a bench, chair or door moves, `residents.test.ts` says which resident lost it.

## Honest state

- What is wrong, unmerged and next is in `docs/team/handoff/life.md`.
- Stills only: no recording of the motion, and nothing run on a phone.
- The saved memory is per device. Another player sees the same residents, but not your reactions.
- A citizen standing where a resident is due goes inside at once, without walking there.
- `?at=kerb:<x>:<z>:<degrees>` (development only) stands the player anywhere on the Row for a shot.
