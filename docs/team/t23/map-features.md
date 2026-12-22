# The living map: what is real, and what to build

Read on `6845c6a73`. "Life branch" is `origin/t23-life` at `0f63b87b0`, which is not in the base yet.

**The short answer.** The flatmates cannot be the first faces to move: they have no position outside Flat 3B. The city's residents can. They have one on the life branch, minute by minute, and the street draws them from it. So the flatmates are sent out for real first, by one timetable that everybody reads, and the residents join when their branch is in the base.

## a. What the map does today

- The whole city, lit by the game's hour and today's weather, with snow, clouds and mist on districts not built yet. It leans as you come closer.
- Metro, glide, express trains and the Loop bus move where the timetable has them.
- Search, filters, nearest first, saved places, opening hours, a card for each place, a first-visit reward.
- Ways there: on foot, taxi, bus, tram, train and ferry, with time and fare, and the free walk home. The game's clock moves by the minutes promised.
- Your own face, and your car at its kerb.

## b. What exists to track

| Thing                         | Real?                       | Where                                                                                                                                    | What is missing                                                                                                                                                                                                                                             |
| ----------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Flatmates when he is out      | **No**                      | `game/FlatGame.tsx:830` draws them only in the flat. `game/localGame.ts:556` and `:567` start them again inside whatever place he enters | A place to be. Their jobs are written (`content/atwork/workers.ts`) and nothing sends them. Only two of their workplaces are built: The Late Shelf (Bill-Payer, Saturday 9 to 11) and the Market hall (Freeloader, Tuesday, Thursday and Saturday 14 to 17) |
| Friends playing online        | Nearly                      | `net/connection.ts:89`: x and z, and no place                                                                                            | The place he is in, sent by the server, and each friend's yes to being shown                                                                                                                                                                                |
| Residents of Market Row       | **Yes, on the life branch** | `sim/residents/timetable.ts:156` `whereIs`; drawn on the street by `sim/ai/crowd/residents.ts:413` `residentsOut`                        | The merge. Eleven people with whole weeks                                                                                                                                                                                                                   |
| The Landlord                  | **Yes**                     | `sim/landlord/whereabouts.ts:100`; drawn at home, in his office and at the door                                                          | Nothing for the place. Between places he is "away", with no line walked                                                                                                                                                                                     |
| Trains, trams, buses, ferries | **Yes**                     | `sim/transit/network/vehicles.ts:110`                                                                                                    | The map leaves out the cross-city buses, whose lines do not follow the roads it draws, and the ferries (`map/live.ts:18`)                                                                                                                                   |
| Flights                       | **Yes**                     | `sim/flight/schedule.ts:39`                                                                                                              | Only drawing them                                                                                                                                                                                                                                           |
| His taxi                      | Nearly                      | `sim/transit/ride.ts:47`: a real wait of 12 to 40 seconds. `world/transit/KerbCar.tsx:29`: a car pulling up in a small scene             | Where it starts and the streets it takes. From the map there is no wait to watch: it is inside the journey's minutes                                                                                                                                        |
| His food order                | **No**                      | `state/counterOrder.ts:74`: paid for and eaten at once                                                                                   | Everything: the order, the time, somebody to carry it                                                                                                                                                                                                       |
| His car                       | **Yes**                     | `state/driving.ts:63` remembers where he left it, until the game is reloaded                                                             | The map still shows it at home (`map/live.ts:65`)                                                                                                                                                                                                           |
| The cat, Tuesday              | In the flat only            | `sim/pet/cat.ts:335`, `scene/pets/FlatCat.tsx`                                                                                           | She never goes out, so she is never lost                                                                                                                                                                                                                    |
| His own day                   | No                          | `state/discoveries.ts:91` keeps which places, not when                                                                                   | A short record of place and time                                                                                                                                                                                                                            |
| Busy hours                    | Partly                      | Staff rotas and the residents' weeks                                                                                                     | A count for each place and hour                                                                                                                                                                                                                             |
| Reviews                       | No                          |                                                                                                                                          | Writing them                                                                                                                                                                                                                                                |
| Weather                       | **Yes**                     | `world/weatherNow.ts:24`                                                                                                                 | It holds for the whole day, so a front cannot pass over                                                                                                                                                                                                     |

**One fault, fixed in step 1.** The game stops while the map is open (`app/Router.tsx:162`, `game/useGame.ts`), but the map's trains run on. Close it and that time never happened. A face followed for a minute would jump back. The minutes watched on the map must be spent in the game.

## c. The order, agreed on 22 December

S is a small step, M a middling one, L a large one.

1. **One clock** (S). Done. Minutes watched on the map are lived: the hour, his needs, the flat, the trains. A slow or hidden tab adds none.
2. **Depth and glow** (M). After dark the windows glow and spill light on the snow, lamps have soft pools, and the lean shows how tall the houses are. Today's snow, sleet or rain falls over the map. The day look stays as it is.
3. **The flatmates go out, and the faces** (M to L). One timetable, a pure rule in `packages/sim`, read by the flat, the street, the place and the map.
   - Jobs at the two built workplaces at their written hours, and short errands to places that are open. One out at a time, and at least two at home.
   - Nobody leaves who is needed by a chapter, an event or a rota task.
   - His chores wait for him, and the others say so.
   - He is seen leaving by the door, met on the way or there, and seen coming back through the door with something from where he was: sent for milk, back with a lamp. No money event is faked.
   - A save from before still loads.
   - Faces move along the real pavement. Tap one: the map follows, the card says what he is doing in one true line, and offers one thing: go there, or a word from him. The Landlord stands where he is.
   - Built to take anybody with a timetable. The residents join when they are in the base.
4. **Food on its way** (L). A half page first: paid on the phone, carried along the street by a courier the map shows, rung for at 3B, and eaten then. Paid once, by the money path that exists.
5. **Landlord radar** (S). His real place, blurred on purpose. The card says it is a guess.
6. **His day in paw prints** (S).
7. **Place cards** (M). Who is in, and two reviews signed by raccoons.
8. **Saved places with his own names** (S).
9. **His car** where he left it, ways by car, the driving ribbon and navigation's open items (M).
10. **His taxi on its way** (M).
11. The peek before going, the smell over Number 14, the way round the Landlord, who is still up.
12. Tuesday outside, and weather by the hour. Each needs something in the game first.

## Three that could only be ROOMATE

- **The way round the Landlord** (M). A route that avoids the street he is on, with what it costs: "4 minutes longer. No rent talk."
- **The smell** (S). A faint green haze over Number 14 that grows with the flat's real dirt. Clean up and it goes.
- **Who is still up** (S, after step 2). After midnight the map finds the residents who are not at home, and says what they are doing about it.

## What stays true

Nothing is called live unless the game would show the same thing in the same place. A guess says it is a guess. With less motion asked for, faces step from place to place and do not glide.
