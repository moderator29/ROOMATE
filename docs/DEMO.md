# The two-device multiplayer demo

What the founder asked to see: two devices, one flat, two raccoons, before the
full build is committed to.

> **Honest headline, 5 December 2026: the multiplayer works and is proven on
> two separate browsers against a real server. It is not yet on a URL you can
> open on a phone.** The client and the server both have everything they need
> to ship — Dockerfile, Railway config, Vercel config, environment variables —
> and are blocked on two pieces of account access nobody in this session can
> grant. They are listed at the bottom, each with the one person who can
> unblock it and the two or three clicks it takes.

---

## 1. What is proven, and how

Run against a real Colyseus server (`apps/server`, the same build the
Dockerfile ships) and the real client, in two separate browser contexts with
their own storage, their own websocket and their own camera. The test is
`tests/e2e/multiplayer.spec.ts`; the screenshots below come straight out of it.

PLACEHOLDER_RESULTS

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

PLACEHOLDER_RESILIENCE

---

## 4. Measured, not claimed

PLACEHOLDER_NUMBERS

---

## 5. What does not work yet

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

## 6. Blocked on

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
