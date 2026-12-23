# Rides as data: world's answer to backend (22 December 2026)

Answering section 5 of `docs/team/backend-contract.md` on `t22-backend` (3d4c56c59). Written from the code on the base; nothing here is built.

## What a ride is today

There are four, and none of them is declared as one thing. Each is a small client store plus a scene that takes the picture over.

| Ride                                        | Declared in                                                                                                            | Who places the body                                                                                                           | States                                                                           |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Lift (Number 14, the Overnight, Tern House) | Stops in `content/building/lift.ts` (`LiftStopDef`: level, plate, place); the crossing is a `PortalDef` of kind `lift` | The client: `world/leisure/useLiftRide.ts` `begin(portal)`, then `world/building/liftCar.ts` moves the car and the body in it | none, or a `Ride` with its own door and travel phases, then the portal lands him |
| Train (metro, glide, intercity)             | The way and its fare in travel data; `state/trainRide.ts`                                                              | The client: the place he left is replaced by `world/rail/ride/TrainRide.tsx`; his body is drawn in the carriage               | `riding` or null, with seconds; `skip` settles it                                |
| Flight cabin                                | The ticket (`sim` flight rules); `state/cabinRide.ts`                                                                  | The client: `airport/cabin/play/CabinRide.tsx` seats him by the seat on his pass                                              | `air`, `landed`, then the trip takes over                                        |
| A vehicle he owns                           | The garage record; `state/driving.ts`                                                                                  | The client: `DriveSeat` steps the car in a ref sixty times a second, his body is in it                                        | in or out; `canEnter` in `sim/transit/driving.ts` is the only rule               |

So the body is always placed by the device, the server is told nothing while it lasts, and the ride ends by a place change the client makes (`placeAt` or a portal landing).

## What the server would need

Backend's list is right: who, which ride, since when, and where it may let them off. Three things from the places side:

1. **A ride crosses places.** A lift, a train and a flight all end in a different place from the one they began in, so one `placeId` is not enough. `boardAt` and `alightAt` each need a place: `{ place, x, z }`. A lift's landings are exactly its `LiftStopDef` places.
2. **The owned vehicle is a different thing.** It has no fixed boarding spots (it is boarded where it was left) and no fixed alighting spots (he gets out anywhere on a road). Either it stays outside this shape for now, or its `boardAt` is the vehicle's last server-known pose and its `alightAt` is "anywhere `canEnter` would accept in reverse". I would leave it out of the first cut and say so.
3. **Bounds while riding.** For lift, train and cabin the honest bound is "no pose at all": the body is in a car the server does not model, so the server should ignore poses from a riding player and hold the last accepted one, rather than accept poses inside a box. That is stricter than point 4 of the proposal and simpler.

## Do I agree with the shape

Yes, with those three changes:

```
{ id, kind: 'lift' | 'train' | 'cabin', boardAt: { place, x, z }[], alightAt: { place, x, z }[], maxSeconds }
```

`board { rideId }` and `alight { rideId, at }` as proposed; `alight` also moves the player's place to `at.place`. While riding: no wall test, no speed test, no hold, poses ignored. Past `maxSeconds` he is back where he boarded.

## Who owns the list

World does: a ride is how a player gets between places, and its spots are places' spots. The list would live in `packages/content` beside the portals (`building/index.ts` already gathers every portal), built from data that exists: lift stops, rail stations, airport gates. Session A's `bodies` lane owns what blocks a body; it reads the list, it does not keep it.

Size: about a day to declare the three kinds from existing data, with a test that every `boardAt` and `alightAt` is a walkable spot in an open place. Not started; it queues behind the bungalow unless the lead moves it.
