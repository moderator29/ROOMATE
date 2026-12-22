# Scale plan: from one process to very large numbers (22 December 2026)

Lane `backend`, branch `t22-backend`. The founder's aim is hundreds of thousands of players at once. This page says what was **measured**, what is **estimated** from those measurements, and what is **unknown**. The three are kept apart on purpose. Nothing here is a promise of a number.

**The one-line answer today:** one server process on this machine held 960 players in 240 flats using about half of one processor core, and was never pushed to its limit. Two processes sharing one matchmaker held the same 960, split evenly, with no failed joins (section 3a). That is built behind a switch that is off. Everything beyond two processes on one machine is design, not yet built.

## 1. Five different numbers

People say "players" and mean different things. This plan uses these words:

| Word           | Meaning                                          | What limits it                                        |
| -------------- | ------------------------------------------------ | ----------------------------------------------------- |
| Registered     | Accounts that exist                              | The database's size                                   |
| Concurrent     | Connected right now, anywhere                    | Processes, bandwidth, money                           |
| In a city      | Concurrent players whose game is set in one city | Nothing technical: a city is not one room             |
| In a district  | Players the game would put on the same streets   | How many copies of the district are open              |
| In an instance | Players in one room, who can see each other      | The phone's frame budget first, then bytes per player |

Hundreds of thousands is a **concurrent** number. It is reached by running very many small instances, never by making one instance large. A flat holds 4. A shared place holds 16 before a second copy opens beside it.

## 2. What exists today

- One Node process runs Colyseus 0.18. Every flat (`HouseRoom`, 4 players) and every shared place (`PlaceRoom`, 16 players) is a room in that process.
- Rooms tick and patch 10 times a second. Clients report their own pose 10 times a second.
- A hard cap of 250 flats per process.
- Purses are files on that process's disk, or memory. One process only.
- No second process, no shared presence, no load balancer rule, no autoscaling, no metrics beyond `/health`.

## 3. MEASURED

Measured on 22 December 2026 with `tools/load/run.sh` (bots in `tools/load/bots.ts`), each run 12 seconds after a 3 second settle, a fresh server per run.

**The machine:** 4 cores, 15 GB, shared with five other lanes working at the same time (load average 2 to 3.5 before each run). The server ran under `tsx`, not as built JavaScript. **The bots ran on the same machine as the server**, so they competed with it for processor time and the network was loopback.

**The traffic:** every bot reports a moving pose 10 times a second, so every player in every room changes every tick. That is heavier than real play, where most players stand still most of the time. No chat, voice, purchases or holds.

| Run    | Rooms | Players | Server cores used | CPU per player per second | Mean tick | Worst tick | Bytes down per player per second | Memory (RSS) | Joins failed |
| ------ | ----- | ------- | ----------------- | ------------------------- | --------- | ---------- | -------------------------------- | ------------ | ------------ |
| Flats  | 25    | 100     | 0.13              | 1.33 ms                   | 0.115 ms  | 5.9 ms     | 946                              | 214 MB       | 0            |
| Flats  | 100   | 400     | 0.30              | 0.74 ms                   | 0.052 ms  | 3.0 ms     | 933                              | 211 MB       | 0            |
| Flats  | 240   | 960     | 0.55              | 0.57 ms                   | 0.040 ms  | 5.9 ms     | 941                              | 271 MB       | 0            |
| Places | 10    | 160     | 0.08              | 0.50 ms                   | 0.022 ms  | 2.2 ms     | 3,555                            | 210 MB       | 0            |
| Places | 40    | 640     | 0.27              | 0.42 ms                   | 0.013 ms  | 3.8 ms     | 3,539                            | 206 MB       | 0            |
| Places | 120   | 1,920   | 0.49              | 0.26 ms                   | 0.009 ms  | 6.4 ms     | 2,733                            | 258 MB       | 0            |

Read these carefully:

- **The server was never saturated.** The most it used was 0.55 of one core. So the measurements give a cost per player, not a ceiling.
- **The last row measured the bots, not the server.** At 1,920 bots the single bot process fell behind: each bot sent 7.9 poses a second instead of 10 and received 7.9 patches instead of 10. Its lower bytes and CPU per player are an artefact of that. The tool's own limit on this machine is between 960 and 1,920 bots. Do not quote the last row as a server result.
- **An idle server is about 190 MB.** Growth with players was 30 to 100 KB each in these runs; the spread is larger than the effect, so memory per player is not established.
- **Event loop delay** averaged 10.2 to 11.7 ms against a sampling interval of 10 ms, so the loop was late by roughly 0.2 to 1.7 ms on average. Worst single delay 20 to 54 ms, on a machine other work was using.
- **Bytes per player** in a flat: about 940 a second with 4 moving players. In a 16-player place: about 3,550 a second. That is 0.24 KB per visible moving player per second in a flat and 0.22 in a place: it grows in step with how many players are in the room.

Also measured, by test rather than by load: a frame over 4 KB closes the connection; past 40 messages a second messages are dropped; a killed socket returns to the same seat (`apps/server/src/rooms/gate.test.ts`, `holdsRoom.test.ts`).

## 3a. MEASURED: two processes on this machine

Built behind a switch (`REDIS_URL`, set by nothing; one process runs exactly as before) and measured the same day with `tools/load/run-two.sh`: two server processes, a throwaway Redis for shared presence and the matchmaking driver, one directory of purse files with a lock, and **one group of bots per server**. Each bot group asked its own server for 120 flats. 12 seconds, same machine, same caveats as above, run while holding the render lock so no other lane was drawing.

| Run                        | Processes | Flats | Players | Flats on each process | Cores used, each | Cores used, total | Mean tick | Worst tick | Bytes down per player per second | Joins failed |
| -------------------------- | --------- | ----- | ------- | --------------------- | ---------------- | ----------------- | --------- | ---------- | -------------------------------- | ------------ |
| Two processes              | 2         | 240   | 960     | 120 and 120           | 0.30 and 0.29    | 0.59              | 0.043 ms  | 3.5 ms     | 944                              | 0            |
| One process, minutes later | 1         | 240   | 960     | 240                   | 0.51             | 0.51              | 0.033 ms  | 2.6 ms     | 941                              | 0            |

What this moved from unknown to measured:

- **A flat opened through one process is joined through the other.** The matchmaker put each new flat on the process with fewer rooms (the framework's default rule): the 240 flats split 120 and 120 although each bot group only ever spoke to one server's address. The client is handed the address of the process that holds its room (`PUBLIC_ADDRESS`) and connects there.
- **Room codes work across processes.** A code minted by the process that answered `POST /rooms` is claimed, once, by whichever process opens the room (`claimShared`, one atomic delete in the shared presence). Before this, the second process refused every code the first had minted.
- **The cost of sharing.** The two processes together used 0.59 of a core for what one did in 0.51: about a sixth more. With two 12-second runs on a shared machine that difference is within what the machine's other work could cause; it is a first reading, not a figure.
- **A purse store safe for two writers.** The file store takes a lock file around its check and its write. Thirty presses raced across two store objects over one directory never overdrew and lost no write (`purseRoutes.test.ts`). Postgres was already proved for two writers in CI.

**Tested across two real processes** (`apps/server/src/twoProcesses.test.ts`, which starts two server processes and a throwaway Redis, and is skipped where `redis-server` is not installed, so it does not run in CI):

- A purse written through one process is redrawn in a room on the other, by announcing the player's id on the shared presence.
- Each process counts its own rooms and players (`here` in `/health`, now counted from the rooms themselves, not the framework's lagging figure).
- **One home, one room.** The same owner in two flats on two processes: the first room keeps the household and the second is told it is taken; the keeper gives it back when its process is told to stop.
- **Drain before shutdown.** On a stop signal a process refuses new rooms, tells every client `closing` with the seconds left (`DRAIN_SECONDS`, default 15), waits, then exits. Rooms are not handed to the other process: players rejoin by code and the purse is already safe.
- **A dead process.** The surviving process checks its peers (`DEAD_PROCESS_CHECK_MS`, default 15 seconds) and removes a dead one's rooms from the shared list, so a code that pointed at it answers 404 instead of sending a client to an address nobody listens on.

One finding from writing that test: flats opened within a few hundred milliseconds of each other all land on one process, because the matchmaker picks by a room count that is updated late. A burst of new flats is therefore not spread evenly.

What it did not measure, and is still unknown:

- Anything across two machines: a real network between the processes and Redis, a load balancer or proxy in front, websockets routed by a host's proxy rather than by a public address per process.
- A room surviving its process: a drained or dead process ends its rooms. Moving a live room to another process is not built.
- Redis under load, or Redis going away. Not tested.
- More than two processes, and the ceiling of either.

## 3b. MEASURED: flatmates the room runs (switch on, 22 December)

With `ROOM_SERVER_FLATMATES` on, 240 flats of one player each (three flatmates run by each room) used 0.459 of a core against 0.329 with it off, and sent each player 247 bytes a second against 234. With two players a flat (two flatmates each): 0.427 against 0.387, and 458 bytes against 453. One 12 second window each, one process, this machine. The table, the method and what it corrected are in `docs/team/flatmates-contract.md`. A full flat of four runs no flatmates and costs nothing extra, so section 3's figures stand for full flats.

## 4. ESTIMATED from the above

Each line says what it assumes. None of these has been run.

- **Players per core.** At 0.57 ms of processor time per player per second (the heaviest flat run), one core running flat out would be about 1,750 players. Nobody should run a core flat out: a late tick is a visible stutter. At half a core that is roughly **800 to 900 flat players per process**. _Assumes cost stays in step with players up to that point; the runs suggest it does not rise, and it was not measured past 0.55 of a core._
- **Processes for 100,000 concurrent.** At 850 per process: about **120 processes**. For 300,000: about **350**. _Assumes the mix is like the flat runs; real play has chat, purchases and holds on top, and idle players underneath._
- **Bandwidth.** If half of 100,000 players are in flats (0.94 KB a second) and half in 16-player places (3.55 KB a second), the server sends about **225 MB a second, 1.8 Gbit a second**. Held for a month that is about 580,000 GB. _Assumes everybody moves all the time, which is the worst case; real traffic is likely several times lower, and that ratio is unknown._
- **Memory.** Not the limit. 190 MB idle plus under 100 KB a player is under 300 MB a process at 850 players.
- **Cost, as quantities.** The price list of whichever host is used turns these into money; no price is assumed here because none was checked. Per 100,000 concurrent, held all month: about **120 core-months** of processor at half load, about **36 GB of memory**, and up to **580,000 GB of traffic out** in the worst case. Traffic out is very likely the largest line, and the one most worth reducing (section 7). Real concurrency peaks in the evening and falls at night, so the month's bill follows the average, not the peak; that ratio is unknown.
- **Database.** A purse write is one row update and one or two ledger rows. If each concurrent player makes one purse write a minute, 100,000 players is about 1,700 writes a second. _The rate per player is a guess; nothing has been measured against a database._

## 5. UNKNOWN: must be measured on real infrastructure before anybody promises a number

1. **The ceiling of one process.** Never reached here. Needs the bots on separate machines.
2. **Real traffic.** What share of players are moving, how often they chat, buy and sit. Needs production numbers.
3. **Latency and loss on real networks**, especially phones: reconnect storms after a mobile network drop.
4. **Many processes on many machines.** Two processes on one machine are measured (section 3a). A proxy or load balancer in front, a process dying, and anything across machines are not.
5. **The database** under purse writes: rows per second, lock waits, connection count.
6. **Deploys.** How long it takes to empty a process, and what players see.
7. **Join storms.** 1,000 players arriving in one minute after a post goes viral. The create limit (20 flats a minute per address) and the 250-flat cap were not tested under one.
8. **The phone.** Sixteen raccoons in a place is a frame budget, not a server one; the frame lanes own that number.
9. **Hosting limits**: websockets per instance, traffic allowances, connection idle timeouts on the host's proxy.
10. **Cost in money.** No price was checked.

## 6. The path, in stages

Each stage is built and measured before the next is started.

**Stage 0, now: one process.** Good for hundreds of concurrent players. Required before real players: a disk that survives restarts for purses (`PURSE_DIR`) or the Postgres store.

**Stage 1: one region, several processes.**

- Purses move to Postgres (`supabase/migrations/20261222120000_roomate_purse.sql`, written, never applied). The store interface does not change: read, and write if the version matches.
- Colyseus is given a shared presence and a shared matchmaking driver (its Redis presence and driver packages) so any process can find any room. **Built behind `REDIS_URL` and measured with two processes on this machine (section 3a).** A Redis for real players is an account the founder must open.
- A websocket must reach the process that holds its room. Either each process has its own public address and the matchmaker hands it out, or a proxy routes by process id. The first is what was measured, on localhost. On a real host this is still the piece most likely to hold surprises.
- The 250-flat cap becomes per process, and a full process is skipped by the matchmaker rather than refusing.
- A drain before deploy: a process stops taking new rooms, tells its players, and exits when empty or after a limit.
- Purse changes made on one process reach a player's room on another through presence publish and subscribe. Built with the switch; to be tested across two real processes.
- Metrics: tick time, loop delay, rooms, players, bytes, purse write time, exported to something that can alarm. Error tracking. Both need accounts.

**Stage 2: autoscaling.** Add processes on players per process and on tick time, remove them by draining. Needs stage 1's metrics and a host that can scale on a custom number.

**Stage 3: regions.** A player is matched to the nearest region. Flats are region-local; an invite carries the region. Purses stay in one database to begin with, with the game servers in other regions paying the distance on each purse write. Whether that is acceptable is unknown until measured.

**Stage 4: larger shared places.** Only if the design wants more than 16 in view. Then, and not before, interest management: each player is sent the players near them, not the room. Section 7.

## 7. Rooms, instances and what a player is sent

- **A flat is a small room.** Four players, everybody sees everybody. No interest management is needed or wanted.
- **A street or district is a shared instance with a cap.** Today 16. When full, a second copy opens. Friends should land in the same copy: matchmaking must prefer a copy a friend is in. Open.
- **State size.** One player is about a dozen fields. In the runs a moving player cost each watcher about 0.23 KB a second. A 16-player place is 3.5 KB a second each; a 64-player place sent whole would be about 14 KB a second each and 64 raccoons to draw, which a phone will not do.
- **Where bytes can be saved, in order of value:** send positions as smaller numbers (they are floating point today; 16-bit fixed point inside a room's bounds would do); patch standing players less often; in places only, send far players at a lower rate; and send nothing about players outside view. None is built. The first alone should cut movement bytes by more than half; that is an estimate until measured.
- **Patch rate.** 10 a second with 150 ms of interpolation on the client. Raising it costs bytes in proportion. Lowering it for places is the cheapest lever after number size.
- **What is not in a room:** the purse, owned things and the spin are HTTP or room messages into one service, so they do not grow room state.

## 8. Matchmaking, presence and the driver

- **Flats** are found by code through `POST /rooms` and `GET /rooms/:code`. With many processes the code lookup must go through the shared driver, and codes (four letters, 160,000 combinations) will run short somewhere above tens of thousands of open flats. Longer codes or codes per region will be needed. Open.
- **Places** are found by place id with `joinOrCreate`, filling one copy before opening the next.
- **Presence** today is in memory. The shared presence is what stage 1 adds.
- **Sessions.** A dropped socket has 60 seconds to return to the same process. With several processes the reconnect must be routed to that process. If the process is gone, the player rejoins by code into a new room and their purse is intact, because it is not in the room.

## 9. What would make any number here wrong

- A game design change that puts flatmates' minds on the server: that is real processor time per room, and none of it was measured.
- Voice. Live voice is peer to peer today; a relay for strict networks is traffic through our servers and is not in these figures.
- A room that does real work per tick (physics, crowds). Today's tick is almost empty: 0.01 to 0.1 ms.

## 10. How to repeat the measurement

```
tools/dev/heavy.sh tools/load/run.sh 2610 12 "25:0 100:0 240:0 0:10 0:40"
```

Arguments: port, seconds per run, and a list of `flats:places`. Each flat holds 4 bots and each place 16. Use ports 2610 to 2619. To measure a server's ceiling, run the bots from other machines with `tools/load/bots.ts --url <server>` and stay under about 900 bots per bot process. For two processes: `tools/dev/heavy.sh tools/load/run-two.sh 12 120 0` (seconds, flats per bot group, places per bot group); it needs `redis-server` on the machine and uses ports 2610, 2611 and 2617.

## 11. What is not built: one page (plan only, 22 December)

Sizes: S is days, M is a week or two, L is more. "Needs" names what must exist first. **Founder** marks what needs his account or money. Every item is behind a switch that is off, with tests against a real server, and its migration in the repo only.

| What                                                                                                                                                                                                                                                                                                | Size                    | Needs                                                                                                          | Founder                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **Jobs and rewards decided by the server.** A shift is an action the room times (`docs/team/action-contract.md`); pay goes through the purse with a key per shift, as chore pay does. Achievements are rows written by the server when a rule in `packages/sim` says so, never claimed by a client. | M                       | The action contract; the job rules moved from the client into `packages/sim` (economy lane)                    | No                                                                |
| **Messages that outlive a room** ("while you were out", the fridge board). One table of notes per home and per player, written by the room, read on join. Push to a phone that is closed is a different thing and is not planned.                                                                   | S for notes, L for push | Saved homes (built); for more than one process, Postgres                                                       | Postgres role for real players; push needs a push service account |
| **Invitations and friends.** A friend is a pair of purse ids, both sides agreed. An invite is a short-lived code for a flat that names its process. "Friends land in the same copy of a place" is matchmaking preferring a copy a friend is in.                                                     | M                       | Accounts (a guest's friends die with the browser); shared presence across processes (built behind `REDIS_URL`) | Redis and Postgres accounts                                       |
| **Regions and autoscaling.** Stages 2 and 3 in section 6.                                                                                                                                                                                                                                           | L                       | Stage 1 running on a real host with metrics                                                                    | Host, Redis, metrics accounts; money every month                  |
| **Cost per active player.** Cannot be honest before stage 1 runs on the real host: it is the host's price divided by the players one process held there. The method is section 10 run on that host; what is measured here is one machine shared with other work.                                    | S once hosted           | A hosted process and a price                                                                                   | The host's bill                                                   |
| **Monitoring and error tracking.** Tick time, loop delay, rooms, players, purse write time, exported; errors reported.                                                                                                                                                                              | S                       | Nothing in code                                                                                                | Two accounts                                                      |

### A world of many districts: what a room is

- **One room per place, as today.** A district, a shop interior, a home and a train carriage are each a room with a cap, found by place id. Thousands of places do not mean thousands of open rooms: a room exists only while somebody is in it, and section 3's numbers are per open room.
- **Handover is leave and join, not a moving boundary.** Walking through a door or over a district edge, the client joins the next place's room and leaves the last one once the next has answered, so there is never a moment in neither. The next room may be on another process; the matchmaker's answer already carries the address (section 3a).
- **What follows the player** is what is not in a room: the purse, owned things, the worn outfit, the home they belong to, friends. Needs must join that list (they are each client's own today). What does not follow: a seat, a hold, a place in a queue; those end when he leaves, as they do now.
- **A handover ticket stops a jump.** The room being left signs "this player left through exit E at time T"; the room being joined puts them at E's other side and nowhere else. Without it a client can name any spawn. Size S on top of the join that exists.
- **District edges.** A player near an edge does not see across it. If the design wants that, it is stage 4's interest management and is L. Until asked for, edges are placed where a view is closed (a tunnel, a bridge, a bend).
- **Friends in the same copy** and **16 in a place** stay as in section 7.
- Size of the whole: M, after the world lane fixes how places are named and joined.

### A driven car: who is right about where it is

The client drives and predicts, as it does on foot. The server does not simulate the car; it refuses what a car cannot do. The smallest rule that stops a teleport is the one the pose already has, with the car's own numbers:

1. A car is a thing in the room with one driver (a hold on its driver's seat, so two clients cannot drive one car).
2. While driving, the driver's pose is the car's. Each pose is checked as now: not further from the last accepted one than **the car's top speed from content × the time since, plus the slack**, and inside the place's bounds. A pose that fails is refused and the client is sent back to the last good one.
3. Top speed comes from the vehicle's row in content, not from the message. Today the check uses the fastest vehicle for everybody in a street (`MULTIPLAYER.maxPoseSpeed`), so a walker may move at car speed; with the seat known, a walker gets walking speed and a driver gets that car's.
4. Getting out puts the player at the car, within reach. The car stays where its last accepted pose left it and is in room state for everybody.
5. Not checked at first: walls and other cars (the server holds no street geometry). That is a second step, with the district's solids from content, and it is the same code as the enforced interiors.

The message wanted from `d22-drive`: nothing new for moving. The driver keeps sending the pose it sends now, and the car is named by the hold.

```ts
// in
claim   { requestId, objectId: carId, verb: 'drive' }      // take the wheel
pose    { x, z, facing, speed }                             // as now, 10 a second; it is the car's while driving
release { objectId: carId }                                 // get out
// out, in room state, for everybody
cars[carId] { modelId, x, z, facing, speed, driver /* session id or '' */ }
```

No velocity vector, no "I am at", no top speed and no car position apart from the driver's pose ever comes from the client. Passengers are holds on the other seats and send no pose while seated. Size M; needs the vehicle table in content with a top speed per model, and the drive lane's word on reverse and on being pushed.
