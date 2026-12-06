# SECURITY

Threat model for a browser game you join with a four-letter code shared in a
message. No accounts at Gate 1, no money changing hands, but a shared link is
a shared attack surface.

---

## 1. What we are protecting

| Asset                        | Why it matters                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------- |
| A player's session in a flat | Being kicked, impersonated or griefed is the whole experience going wrong       |
| Progression and Coins        | Worthless today; the moment there is a leaderboard or a shop, they are the game |
| The room pool                | 250 rooms per process is the resource a vandal can exhaust                      |
| The server process           | An unhandled throw inside a room handler can take down everyone's game          |
| Player-supplied text         | Names are shown to strangers                                                    |
| Our keys                     | Meshy, Supabase service role, Railway, Vercel (`CLAUDE.md` §11)                 |

Not in scope at Gate 1: payments, personal data (none is collected), age
verification, moderation at scale.

---

## 2. Who the attacker is

1. **A curious player with devtools.** Edits memory, replays websocket
   frames, calls `POST /rooms` in a loop. The most likely attacker by far.
2. **A hand-written client.** Someone reimplements the protocol — it is
   published in `packages/shared` and readable in the bundle — and sends
   crafted intents.
3. **A griefer with a code.** Joins a stranger's flat because the code was
   shared publicly, then spams emotes, blocks doorways, or picks an offensive
   name.
4. **An opportunistic scanner.** Hits the HTTP routes with junk looking for a
   stack trace or an unbounded body.
5. **A supply-chain problem.** A dependency update with a postinstall script.

---

## 3. What a hand-written client could try, and what stops it

| Attempt                                    | Current defence                                                                                                                                   | Verdict                                      |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Move faster than everyone                  | `stepMovement` clamps stick length to 1 and the server re-runs the same step with its own `dt`; one input is consumed per tick, surplus discarded | **Solid**                                    |
| Teleport                                   | Position is never sent by the client, only a direction and a `seq`. The server also re-checks `isWalkable` after stepping                         | **Solid**                                    |
| Walk through walls                         | Obstacles are built server-side from `ApartmentDef`; the client's copy is only for prediction                                                     | **Solid**                                    |
| Rewind with an old packet                  | `seq <= lastSeq` is dropped                                                                                                                       | **Solid**                                    |
| Interact with something across the flat    | 1.2 m range check against the object's `interactAt`, and the verb must be in the object's own `verbs` list                                        | **Solid**                                    |
| Flood the room                             | 40 messages/second, 5 strikes, then `client.leave(4290)`                                                                                          | **Good**                                     |
| Spam emotes to make the screen flicker     | 700 ms cooldown                                                                                                                                   | **Good**                                     |
| Send malformed payloads to crash a handler | Every message parsed with zod `safeParse`; a failure returns silently                                                                             | **Solid**                                    |
| Create a room under a chosen code          | `onCreate` validates the code against `roomCodeSchema` **and** `isUsableRoomCode`, so a client cannot mint a code the server would never issue    | **Solid, and a good catch**                  |
| Mint rooms until memory runs out           | 250-room ceiling, plus 20 creates per IP per minute                                                                                               | **Weak: see §4**                             |
| **Edit their needs, money, clock, quests** | **Nothing.** That state lives in the client's own tab (`localGame.ts`)                                                                            | **Open. The biggest hole.**                  |
| Claim to be the host                       | `isHost` is server-assigned and never read from a client message                                                                                  | **Solid**                                    |
| Join with a name full of markup            | `playerNameSchema`: 1–16 chars, `\p{L}\p{N} '-` only                                                                                              | **Good for injection; see §6 for profanity** |

---

## 4. Known weaknesses, in order of how much they matter

### 4.1 The client simulates the game (`Gate 1`)

Needs, money, cleanliness, rent, quests and the clock are computed in the
browser. There is no server copy, so there is nothing to validate against and
no cheat to detect. The moment progression, a shop or a leaderboard exists,
this is a duplication exploit.

Fix: move the loop into `HouseRoom` (`MULTIPLAYER.md` §3). This is a security
fix as much as a correctness one.

### 4.2 `trust proxy` is not set (`Gate 1`)

`apps/server/src/index.ts` rate-limits `POST /rooms` on `req.ip`. Behind
Railway's proxy, `req.ip` is the proxy's address unless
`app.set('trust proxy', 1)` is called. It is not called. **Every client may
therefore share one 20-per-minute bucket**, which is both a bypass (one
attacker is indistinguishable from everyone) and a denial of service against
honest players. One line, and a test that asserts the parsed address comes
from `X-Forwarded-For` when the header is present.

### 4.3 No origin check on the websocket (`Gate 1`)

CORS protects the two HTTP routes. The Colyseus websocket is not subject to
CORS, so any page anywhere can open a socket to the server and join rooms.
Check the `Origin` header at `onAuth`/`onJoin` against the same allow-list,
and reject with a clear close code. This does not stop a non-browser client —
nothing can — but it stops a hostile web page driving a victim's browser.

### 4.4 Per-process limits (`Gate 2`)

The room ceiling, the create budget and the message budgets are in-process
`Map`s. They reset on every deploy and do not compose across instances. With
Redis presence (`MULTIPLAYER.md` §8) the room ceiling becomes cluster-wide;
the per-IP budget should move to a shared counter at the same time.

### 4.5 Room codes are capability tokens (`Gate 2`)

130,321 codes with no rate limit on _joining_ means a scanner could enumerate
the occupied ones in minutes and walk into strangers' flats. Mitigations, in
increasing cost:

1. Rate-limit join attempts per IP as aggressively as creates. Cheap, do it
   at Gate 1.
2. Count failed joins per IP and back off exponentially.
3. Host approval for a join from an unknown player, with an "anyone with the
   code" toggle. The right long-term answer once there are accounts.

### 4.6 No moderation path (`Gate 2`)

A player can pick an offensive name within the character class allowed, and
there is no report, no mute and no block. The room-code deny-list shows the
team already thinks about this. Needed before any public launch: a client-side
mute, a server-side report that writes a row, and a name deny-list shared with
`roomCode.ts`'s approach.

### 4.7 Error surfaces (`low`)

`onCreate` and `onJoin` throw `Error` with friendly text, which Colyseus
returns to the client. Good. Check that no path returns a stack trace in
production: express's default error handler does in development mode, and
`NODE_ENV` is not set anywhere in the repository.

---

## 5. Keys and secrets

Current state is correct and should stay that way:

- `.env` is gitignored; `.env.example` lists the names with empty values.
- The Meshy key is read from the environment and never printed — the spend
  ledger (`tools/meshy/runs.json`) records credits, not keys.
- No key appears in the client source.

Rules going forward:

| Key                            | Lives                      | Never                                                                                            |
| ------------------------------ | -------------------------- | ------------------------------------------------------------------------------------------------ |
| `MESHY_API_KEY`                | local `.env`, cloud secret | in the repo, in a log, in a screenshot                                                           |
| `SUPABASE_SERVICE_ROLE_KEY`    | Railway environment only   | in any `VITE_*` variable, in the client bundle, in CI logs                                       |
| `VITE_SUPABASE_ANON_KEY`       | client build               | relied on as a secret — it is public by design, which is why RLS is mandatory (`DATABASE.md` §6) |
| `RAILWAY_TOKEN`, Vercel tokens | CI secrets                 | printed by a workflow                                                                            |

Anything prefixed `VITE_` is **in the bundle**. Treat the prefix as the word
"public".

---

## 6. Player-supplied content

| Field           | Rule                                                                                          | Where                       |
| --------------- | --------------------------------------------------------------------------------------------- | --------------------------- |
| Display name    | 1–16 chars (wire), 2–14 (client), letters/numbers/space/apostrophe/hyphen only, Unicode-aware | `protocol.ts`, `profile.ts` |
| Room code       | 4 chars from a 19-letter alphabet, deny-list applied at mint                                  | `roomCode.ts`               |
| Everything else | There is no free text in the game. Speech lines are chosen from `packages/content` by id      | by design                   |

Keep it that way for as long as possible. The day a chat box ships is the day
this document needs a moderation section with teeth, and it is worth asking
the founder whether canned phrases can carry the social load instead.

React escapes text by default; there is no `dangerouslySetInnerHTML` in the
tree (checked). Keep it absent.

---

## 7. Dependencies and supply chain

- `pnpm-lock.yaml` committed, `--frozen-lockfile` in CI.
- `onlyBuiltDependencies` in the root `package.json` restricts postinstall
  scripts to `esbuild`, `sharp`, `msgpackr-extract`. That is a real and
  unusual defence; keep it and justify every addition.
- Exact versions pinned, per `CLAUDE.md` §8.
- Add Dependabot or Renovate limited to security updates, with CI as the gate.
  `Gate 2`.

---

## 8. Checklist before any public link is shared

1. Simulation is server-side; no gameplay number is computed only in the tab.
2. `trust proxy` set; join attempts rate-limited per IP.
3. Websocket origin checked.
4. `NODE_ENV=production` on Railway; no stack traces in responses.
5. No `VITE_` variable holds a secret; the built bundle is grepped for the
   service-role key's prefix in CI.
6. A name deny-list is applied at join.
7. `/health` does not leak room codes (it currently returns counts only —
   keep it that way).
8. A kill switch: an environment variable that makes `POST /rooms` refuse, so
   a flood can be stopped without a redeploy.
