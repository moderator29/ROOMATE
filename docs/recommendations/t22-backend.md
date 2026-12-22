# Backend recommendations (lane `t22-backend`, 22 December 2026)

Size: S under a day, M a few days, L a week or more. Status: built, next, or needs the founder.

| #   | What                                                                   | Why                                                              | Size | Status                                           |
| --- | ---------------------------------------------------------------------- | ---------------------------------------------------------------- | ---- | ------------------------------------------------ |
| 1   | One gate for every client message: allowance, zod, parsed value only   | A new handler cannot skip validation or the rate limit           | S    | built                                            |
| 2   | Shared holds: one player to a seat, bed or appliance, in room state    | Two players in one chair; other players can draw who is sitting  | M    | built on the server; `motion` sends the messages |
| 3   | Wall-checked poses, and a run's pace indoors                           | A rewritten client walked through walls at vehicle speed         | S    | built                                            |
| 4   | One server purse with an idempotent ledger and one-write purchases     | Money and items lived in the browser; three balances             | L    | server built; client mirror is `commerce`'s      |
| 5   | Move the flat's pocket money, tickets, stays and garage onto the purse | Still room memory; lost when the session ends; the rejoin faucet | M    | next                                             |
| 6   | Postgres purse store and migration with row level security             | Files serve one process only                                     | M    | next                                             |
| 7   | Worn items and profile on the server; the door reads them              | The dress code is judged on what the client says it wears        | M    | next                                             |
| 8   | The spin decided by the server only                                    | The device deals the rare raccoon                                | M    | next                                             |
| 9   | Guest purse into account purse on sign-up (`POST /purse/link`)         | A guest who signs up must keep what they earned                  | S    | next                                             |
| 10  | A reports table and a staff view                                       | Reports vanish when the room closes                              | S    | next                                             |
| 11  | The home id on the room, and each home's walls on the server           | Every flat is Flat 3B to the server                              | M    | next, with `world`                               |
| 12  | A furniture list per shared place on the server                        | Holds in a street cannot check distance or seat count            | M    | next, with `world`                               |
| 13  | Unique display names inside a room                                     | One player can take another's name                               | S    | next                                             |
| 14  | Flatmates simulated on the server for a shared flat                    | Two clients each run their own flatmates, so they disagree       | L    | next, after `motion`'s action system             |
| 15  | A drain before deploy: stop new joins, tell clients, hand rooms over   | A restart drops every room mid-play                              | M    | next, in the scale plan                          |
| 16  | Error tracking and a metrics endpoint on the game server               | Failures are a console line nobody reads                         | S    | needs the founder (an account and a key)         |
| 17  | A persistent disk for `PURSE_DIR` on the host, or Postgres             | Without it a restart forgets every purse                         | S    | needs the founder (host setting)                 |
