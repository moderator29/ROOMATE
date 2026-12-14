# Proof: two devices, one flat, two raccoons

What is actually proven about multiplayer, and how to reproduce it.

This file was `docs/DEMO.md`. The founder ended the demo framing on
2026-12-07 — _"we not building demo anymore we are building the actually
platform"_ — and the name was wrong anyway: this is a proof pack, a record
of what has been demonstrated against a real server, not a lesser build.
The standard it holds things to goes up with everything else.

> **Honest headline, 5 December 2026: the multiplayer works and is proven on
> two separate browsers against a real server. It is not yet on a URL you can
> open on a phone.** The client and the server both have everything they need
> to ship — Dockerfile, Railway config, Vercel config, environment variables —
> and are blocked on two pieces of account access nobody in this session can
> grant. They are listed at the bottom, each with the one person who can
> unblock it and the two or three clicks it takes.

---

## 1. What is proven, and how

Reproduce it in three commands:

```bash
pnpm --filter @roomate/server build && PORT=2567 pnpm --filter @roomate/server start
VITE_SERVER_URL=http://localhost:2567 pnpm --filter @roomate/client build
cd apps/client/dist && python3 -m http.server 4178   # then, in a third shell:
E2E_BASE_URL=http://localhost:4178 pnpm test:e2e multiplayer resilience
```

Run against a real Colyseus server (`apps/server`, the same build the
Dockerfile ships) and the real client, in two separate browser contexts with
their own storage, their own websocket and their own camera. The test is
`tests/e2e/multiplayer.spec.ts`; the screenshots below come straight out of it.

All seven tests pass against the **production build** of the client (the same
`pnpm build` output Vercel would serve), served as static files, with the real
game server on the other end. Run on 5 December 2026:

```
✓ two raccoons share one flat (2.5m)
✓ the invite link copies and the toast confirms (3.0s)
✓ the debug overlay stays hidden without the flag (280ms)
✓ a wrong code says so in words and offers a way on (3.5s)
✓ a reload comes back to the same flat (4.8s)
✓ five seconds with no network recovers by itself (15.2s)
✓ four raccoons fit, the fifth is turned away kindly (34.0s)
7 passed (3.5m)
```

What the first test actually does, step by step:

1. Browser one opens the game, presses Play, and lands in a flat with a
   four-letter code in the address bar (checked against the code alphabet).
2. Browser two opens that code and presses Play.
3. Both read **2 in the flat**.
4. Browser one sees a nameplate reading **Bo**; browser two sees **Ada**.
   `docs/screens/multiplayer/host-joined.png`,
   `docs/screens/multiplayer/guest-joined.png`
5. Browser one walks east. Browser two's view of that nameplate moves more
   than 30 pixels, measured, not eyeballed.
   `docs/screens/multiplayer/guest-sees-host-move.png`
6. Browser one walks to the kitchen — the fridge button is dead until the
   raccoon is within 1.2 m, which is also how a player knows — and opens the
   fridge. Browser two's button changes to **Close fridge** without anyone
   touching it. `docs/screens/multiplayer/host-fridge-open.png`,
   `docs/screens/multiplayer/guest-sees-fridge-open.png`
7. Neither browser logged a single console error for the whole run.

### What "two devices" means here, exactly

Two browser contexts on one machine, not two phones. They are genuinely
separate clients — separate sessions, separate sockets, separate renderers —
and the server treats them as two players, but they share a CPU and a software
renderer, so the frame rates below are the floor, not the experience. Nobody
should call this "two devices" until the live URL exists and the founder has
it open on a phone next to a laptop. That is one deploy away, not one feature
away.

---

## 2. The founder's steps, once it is live

1. Open the production URL on your phone.
2. Tap **Play**. You are in Flat 3B, and the address bar now ends in
   `?flat=` and four letters. That is your flat's code.
3. Tap **Invite**. The link is on your clipboard and a tick confirms it.
4. Send it to the second device, or type the four letters there.
5. The second device presses **Play** and lands in your flat. Both screens now
   say **2 in the flat**.
6. Walk with the joystick, bottom left. Watch your raccoon move on the other
   screen, smoothly, about a sixth of a second behind.
7. Walk to the kitchen. The **Open fridge** button wakes up when you are close
   enough. Press it; the fridge opens on both screens.

---

## 3. What happens when it is treated badly

`tests/e2e/resilience.spec.ts` covers the four ways a demo falls over.

```
✓ a wrong code says so in words and offers a way on
✓ a reload comes back to the same flat
✓ five seconds with no network recovers by itself
✓ four raccoons fit, the fifth is turned away kindly
```

- **A wrong code** gets "No flat with that code — check the four letters, or
  start a new flat of your own", and a button that opens one.
  `docs/screens/multiplayer/wrong-code.png`
- **A reload** goes straight back into the same flat, same code, and the
  roommate count stays at two: the old session is held for a minute so the
  player can come back to the same raccoon, and the counter only counts who is
  actually connected.
- **Five seconds with no network** shows a sliding "Reconnecting" banner, and
  the connection comes back by itself, into the same flat, with no tap needed.
  `docs/screens/multiplayer/offline.png`,
  `docs/screens/multiplayer/recovered.png`
- **Four raccoons** all see "4 in the flat". The fifth is told "That flat is
  full — four raccoons is the limit", not an error code.
  `docs/screens/multiplayer/four-raccoons.png`,
  `docs/screens/multiplayer/flat-full.png`

---

## 4. Measured, not claimed

Measured on this build, on the machine that built it. Where a number says
nothing useful about a phone, it says so.

| What                                   | Measured                                                                                 | Budget                      |
| -------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------- |
| First load, no compression             | **2.08 MB** (JavaScript 1.54 MB, one raccoon model 354 KB, fonts 106 KB, CSS 68 KB)      | 8 MB                        |
| First load, as Vercel serves it        | JavaScript and CSS gzip to **522 KB**, so roughly **1.0 MB** over the wire               | 8 MB                        |
| All nine sounds                        | **92 KB**                                                                                | —                           |
| Round trip to the server               | **58–81 ms** over localhost, one client, measured by the client's own ping               | —                           |
| Round trip with two clients on one CPU | **330–470 ms**, which is the software renderer stealing the main thread, not the network | —                           |
| Frame rate, one client                 | **15–17 fps**                                                                            | 30 fps on a mid-range phone |
| Frame rate, two clients on one CPU     | **3–4 fps**                                                                              | —                           |

**About the frame rate.** This container has no GPU: Chromium renders through
SwiftShader, in software, on a CPU shared with the other agents building this
game. A 2021 mid-range phone has a real GPU and will not be in that company.
These numbers are a floor and nothing more — **the 30 fps target is not
verified, and cannot be until the build is on a real device.** That is one of
the things the live URL is for.

**About the ping.** The server was on the same machine, so 58 ms is the
browser and the server's own tick, not a network. On Railway, add the trip to
the data centre.

---

## 5. The security fixes, checked

Run locally with `NODE_ENV=production` against the compiled server, on
5 December 2026. The same checks belong on the Railway URL the moment it
exists; `docs/DEPLOY.md` section 1 has them as steps 9 and 10.

| Check                                             | Result                                                 |
| ------------------------------------------------- | ------------------------------------------------------ |
| `GET /health`                                     | `{"ok":true,"rooms":0,"players":0,...}`                |
| `GET /boom` (no such route)                       | `{"error":"No such route."}` — no stack, no file paths |
| `GET /rooms/NOPE` (bad code)                      | `{"error":"A room code is four letters."}`             |
| Websocket upgrade, `Origin: https://evil.example` | `403 Forbidden`, socket closed                         |
| Websocket upgrade, allowed origin                 | `101 Switching Protocols`                              |
| Colyseus's own matchmaking route, foreign origin  | `Access-Control-Allow-Origin: null`                    |

Behind that: `trust proxy` is one hop, not `true`, so a client cannot spoof
`X-Forwarded-For` and get its own rate-limit bucket; the room-creation route
is capped at twenty a minute per address; room codes come from the platform's
cryptographic random source; a client that floods is disconnected after five
over-budget seconds; and the server refuses to open a room under a code it
would never have issued.

---

## 6. What does not work yet

- **No live URL.** Everything below the surface is ready; the deploy is
  blocked on account access (section 6).
- **No accounts and no saving.** Names and raccoons live in the browser for
  the length of a session. The Supabase project (anonymous sign-in, profiles,
  row level security) is written as a migration and waiting for approval.
- **One flat, one place.** Flat 3B is the only location, and `locationId` is
  carried in the room's metadata so a second place costs nothing later.
- **The fridge is the only shared object so far.** The protocol carries every
  verb in the interaction catalogue, so the rest is content work, not network
  work.
- **No voice, no chat.** Emotes only.
- **Four raccoons per flat.** The fifth is turned away with a line, not an
  error code.

---

## 7. Blocked on

1. **Vercel cannot see GitHub.** The `roomate` project exists on the ROOMATE
   personal account with its environment variable and protection already set,
   but the account has no GitHub login connection, so no repository can be
   linked and nothing can build. Two clicks in Vercel → Account Settings →
   Authentication → connect GitHub. Alternatively put a `VERCEL_TOKEN` in this
   environment and the client can be deployed from here.
2. **Railway has no token.** `RAILWAY_TOKEN` is not in this environment.
   Either follow the dashboard steps in `docs/DEPLOY.md` section 1, or add the
   token here.

No account has been created on anyone's behalf, and no key has been printed,
logged or committed.
