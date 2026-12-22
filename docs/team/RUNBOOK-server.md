# Game server runbook (22 December 2026)

For whoever has to start, watch or stop the game server (`apps/server`). Every command is run from the repository root unless it says otherwise. Nothing here deploys anything.

## 1. Start one process

```sh
pnpm install
pnpm dev                                     # client and server (port 2567) together, both watching
PORT=2606 pnpm --filter @roomate/server dev  # the server alone, on a port of your choosing
```

Without a watcher, the way the load scripts do it:

```sh
cd apps/server && PORT=2606 node --import tsx src/index.ts
```

Built, the way the host runs it: `pnpm build`, then `node apps/server/dist/index.js`.

It is up when `curl -s http://localhost:2606/health` answers `"ok": true`.

**Stop it** with Ctrl-C or `kill <pid>` (never `kill -9` unless it will not go). On a stop signal the process drains: it opens no new rooms, tells every connected client `closing` with the seconds left, waits until its rooms are empty or `DRAIN_SECONDS` have passed, then exits. A second signal skips the wait. Players rejoin by their code; purses are already written.

## 2. Start two processes

Two processes need three things one does not: a Redis they both reach, a purse store two writers can share, and an address each that a browser can reach.

```sh
redis-server --port 2617 --save "" --appendonly no &

cd apps/server
PORT=2610 REDIS_URL=redis://localhost:2617 PUBLIC_ADDRESS=localhost:2610 PURSE_DIR=/tmp/roomate-purses \
  node --import tsx src/index.ts &
PORT=2611 REDIS_URL=redis://localhost:2617 PUBLIC_ADDRESS=localhost:2611 PURSE_DIR=/tmp/roomate-purses \
  node --import tsx src/index.ts &
```

- `REDIS_URL` is the switch. Unset, a process runs alone exactly as in section 1.
- On one machine a shared `PURSE_DIR` is safe (the file store locks). On two machines use `PURSE_DATABASE_URL`: files on two disks are two purses.
- A flat opened through either process can be joined through the other: the client is sent to the `PUBLIC_ADDRESS` of the process that holds the room.
- If a process dies, the other notices within `DEAD_PROCESS_CHECK_MS` and takes its rooms off the shared list. Those rooms are gone; a code that pointed at one answers 404.
- The proof is `apps/server/src/twoProcesses.test.ts` (it starts its own Redis and two servers; skipped where `redis-server` is not installed).

Not known, and not to be promised: two machines, a proxy in front, Redis going away. See `docs/team/SCALE-PLAN.md` section 5.

## 3. Environment variables

Every variable the server reads. None is required on a laptop. Secrets go in `.env` locally or in the host's secret settings, never in the repository.

| Variable                                       | Default | What it does                                                                                                                                                                                                                           |
| ---------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                                         | `2567`  | The port for HTTP and websockets.                                                                                                                                                                                                      |
| `NODE_ENV`                                     | unset   | `production` turns off the localhost origins, the load-test switches (`ROOM_CREATES_PER_MINUTE`, `/health?reset=1`) and makes a missing purse store an error line.                                                                     |
| `ALLOWED_ORIGINS`                              | empty   | Comma-separated origins the browser may call from, besides localhost in development.                                                                                                                                                   |
| `ALLOWED_ORIGIN_PATTERNS`                      | empty   | Comma-separated origin patterns, for preview addresses.                                                                                                                                                                                |
| `TRUST_PROXY_HOPS`                             | `1`     | How many proxies sit in front, so rate limits see the player's address and not the proxy's.                                                                                                                                            |
| `PURSE_DATABASE_URL`                           | empty   | Postgres connection string for the purse's own least-privilege login role (a member of `roomate_game`). Never the service-role key. Wins over `PURSE_DIR`.                                                                             |
| `PURSE_DIR`                                    | empty   | A directory on a disk that outlives the process; one file per purse. With neither this nor the one above, purses are in memory and a restart forgets them.                                                                             |
| `PURSE_CLAIM_OPEN`                             | off     | `1` opens the one-time claim of a browser's old save. Off until the lead says.                                                                                                                                                         |
| `PURSE_SERVER_CHORES`                          | off     | `1`: the room pays the chores it watches and refuses the device's own ask. Off: the device asks. Never both.                                                                                                                           |
| `PURSE_SERVER_HOUSEHOLD`                       | off     | `1`: the room's jar and cleanliness are the flat's, the room pays the day bonus for a day it saw end clean, and the device's own ask is refused. Off: the room keeps notes only. Never both.                                           |
| `ROOM_SERVER_FLATMATES`                        | off     | `1`: a flat's room simulates its flatmates once for everybody in it (`state.flatmates`), and warms that code when the process starts. Off: each device runs its own.                                                                   |
| `ROOM_SERVER_DEVICES`                          | off     | `1`: a flat's room keeps what each fan, AC and television is set to (`state.devices`), and with a saved home, between rooms. Off: each device keeps its own.                                                                           |
| `PURSE_SERVER_COINS`                           | off     | `1`: the server settles work, and in time everything else a player is paid or charged for. Off: refused with `not-open` and the device settles it. Ignored in production, with the other money switches, until `COIN_PATHS` is closed. |
| `PURSE_SEND_COIN`                              | off     | `1`: Coin may move between players, as a send or a priced gift. Off: both are refused before a purse is read. The client's buttons are `VITE_SEND_COIN`.                                                                               |
| `REDIS_URL`                                    | empty   | Set, the process shares presence and the room list with others through that Redis.                                                                                                                                                     |
| `PUBLIC_ADDRESS`                               | empty   | Host and port a browser reaches this process on. Needed with `REDIS_URL`.                                                                                                                                                              |
| `DRAIN_SECONDS`                                | `15`    | How long a stopping process waits after telling clients it is closing.                                                                                                                                                                 |
| `DEAD_PROCESS_CHECK_MS`                        | `15000` | How often a process checks that its peers are alive. Only with `REDIS_URL`.                                                                                                                                                            |
| `ROOM_CREATES_PER_MINUTE`                      | unset   | Raises the per-address limit on opening flats, for the load tool. Ignored in production.                                                                                                                                               |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`            | empty   | The project's public address and public key, used only to check who a signed-in player is. Without them everybody is a guest.                                                                                                          |
| `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` | empty   | A relay for live voice, handed to clients. Without them voice works only where two players can reach each other directly.                                                                                                              |

## 4. What `/health` means

`GET /health` answers 200 with the fields below, or 503 `{ "ok": false }` when the room list cannot be read (with two processes: Redis is not answering).

| Field                                     | Meaning                                                                                                                                                                                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `rooms`, `places`, `players`              | Flats, shared places and connected players **across every process**, from the shared room list. The player figure can lag by a few seconds.                                                                                                            |
| `here.rooms`, `here.players`              | What **this process** holds, counted from its own rooms. With one process it should match the totals.                                                                                                                                                  |
| `draining`                                | `true` once this process has been told to stop. Send it no new players.                                                                                                                                                                                |
| `switches`                                | What this process was started with: where purses are kept (`memory`, `files` or `postgres`) and whether each switch is on. Names and on or off only, never a value. With nothing set, everything is off and purses are in memory (`defaults.test.ts`). |
| `maxPlayersPerRoom`                       | The cap on one flat.                                                                                                                                                                                                                                   |
| `uptimeSeconds`, `at`                     | How long this process has been up, and its clock.                                                                                                                                                                                                      |
| `tick.ticks`, `tick.meanMs`, `tick.maxMs` | Room ticks since the window began, and what one cost. A mean that climbs towards the tick interval means the process is full.                                                                                                                          |
| `loopDelayMs.mean`, `.max`                | How late the event loop is running. The first number to rise under load.                                                                                                                                                                               |
| `cpuMs.user`, `.system`                   | Processor time used since the process started. Read it twice and subtract to get cores used.                                                                                                                                                           |
| `memoryMb.rss`, `.heapUsed`               | Memory held.                                                                                                                                                                                                                                           |

Outside production, `/health?reset=1` answers and then starts a new measuring window for `tick` and `loopDelayMs`.

`GET /rooms/<code>` says whether a flat exists; its `here` is `true` when this process holds it.

## 5. Read a purse

With `PURSE_DIR`, a purse is `<PURSE_DIR>/<player id>.json`. The id starts `u_` for an account, `g_` for a guest and `s_` for a visit that ends with the session. A `.lock` file beside it exists only during a write; one left behind by a dead process is taken over after a few seconds.

```sh
jq '{version, openedAt, claimedLocal, lines: (.marks | length), onceKeys, owed}' "$PURSE_DIR/g_example.json"
jq '.till' "$PURSE_DIR/g_example.json"      # coins, owned things and the receipt book
jq '.marks[-5:]' "$PURSE_DIR/g_example.json"  # the last five ledger lines: intent id, type, when
```

- `version` goes up by one on every write. Two writers cannot both win: the second is refused and tries again from the new version.
- `marks` has one entry per ledger line, in order, with the intent id that made it. The same intent id never makes a second line.
- `onceKeys` are once-only earnings already paid (a chore on a purse day, a day's bonus).
- `owed` is Coin taken from this purse for another and not yet written there. It should be empty a moment after a gift; an entry that stays means the other write is being retried.
- `secretHash` (guests) is a hash, not the secret. Do not paste a purse file anywhere public all the same.

Never edit a purse file by hand while the server runs. With Postgres the same record is read by `select * from purse_read('<player id>')` as the purse's role; the tables have row level security with no policies, so nothing else can read them.

### A household

With `PURSE_DIR`, a flat's household between rooms is `<PURSE_DIR>/homes/h_<owner's purse id>.json`:

```sh
jq '{version, household, clock, lease, payments: (.paidIn | length)}' "$PURSE_DIR/homes/h_g_example.json"
```

- `household.balance` is the rent jar. `clock` is the flat's own sim time, which stands still while nobody is home.
- `lease` names the room keeping the household and when its claim runs out. `null` means no room has it. A lease in the past is a room that died; the next room takes the home without help.
- `paidIn` lists payments already counted into the jar, as `purse id:intent id`. A purse line of type `jar` or `rent` whose id is not there has not been counted: it will be when that player next walks into the flat.

With Postgres the same record is `select public.home_read('h_g_example')`.

## 6. Run the load tool

Small and short, on a shared machine, through the heavy-job slots. Ports 2610 to 2619 are kept for it.

```sh
# One process. Arguments: port, seconds, "flats:places ..." (one fresh server per scenario).
tools/dev/heavy.sh tools/load/run.sh 2610 15 "100:0 0:10"

# Two processes and a throwaway Redis. Arguments: seconds, flats per bot group, places per bot group.
tools/dev/heavy.sh tools/load/run-two.sh 12 60 0

# The bots alone, against a server already running:
node --import tsx tools/load/bots.ts --url http://localhost:2610 --flats 50 --per 4 --places 0 --seconds 20
```

Each flat gets `--per` bots; each place gets sixteen. The result is JSON: joins asked and failed, bytes down per player per second, and the server's own `tick`, `loopDelayMs` and processor time over the run. What the numbers have been so far, and what they do not show, is `docs/team/SCALE-PLAN.md` sections 3 and 3a. Never point it at a server players are on.

## 7. When something is wrong

| What you see                                    | Likely cause                                                             | What to do                                                                                           |
| ----------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| "purses are in memory" in the log in production | Neither purse variable is set                                            | Set `PURSE_DATABASE_URL` or `PURSE_DIR` and restart. What was earned since the start is lost.        |
| A purse request answers 503                     | The store could not be written in time (a stuck lock, the database away) | Check the disk or the database; the client retries with the same intent id and is not charged twice. |
| `/health` answers 503                           | Redis is not answering                                                   | Restore Redis. Rooms already open keep running on their process.                                     |
| A client is closed with code 4290               | It sent more messages than its allowance                                 | Nothing: that is the limit working. If it is a real player, look for a client bug.                   |
| Joins refused while `draining` is true          | The process is stopping                                                  | Start its replacement; players rejoin by code.                                                       |
