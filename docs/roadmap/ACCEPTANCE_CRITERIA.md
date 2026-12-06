# Acceptance criteria

What has to be true before a gate is called done. Each line is a test somebody
can run, not an opinion. "Proven" means someone ran it and looked at the result.

## Gate 1 — the Clean Demo

### Reachable

- [ ] The game is on a URL a founder can open on their own phone
- [ ] Added to a home screen it opens full screen
- [ ] The two-device demo works between two real devices on that URL

### The founder's gate

- [ ] The character test shows all three raccoons, idle, walk and run, from
      four angles, and turns under a finger
- [ ] Two devices join one flat by code, both raccoons visible, both moving
      smoothly, neither teleporting
- [ ] A reload mid-session comes back to the same flat
- [ ] Losing signal for five seconds recovers without a tap
- [ ] A wrong code says so in words and offers a way on
- [ ] A fifth player is turned away kindly

### Quality — CLAUDE.md sections 3, 5, 6

- [ ] Every screen shot at 390x844, 360x780, 820x1180, 1180x820, 1440x900,
      and looked at
- [ ] **30 fps or better on a mid-range Android, measured on a device** — not
      in a container, not in software rasterisation
- [ ] First load under 8 MB _(3.6 MB today)_
- [ ] Each raccoon under 12,000 triangles _(10,550 / 10,371 / 10,335)_
- [ ] No emoji, no debug text, no filler copy on any screen a player reaches
- [ ] Touch targets 44px or more, text 14px or more
- [ ] Reduced motion and 200% text both usable
- [ ] Zero console errors on every screen

### Engineering

- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` all green
- [ ] No `any`, no `@ts-ignore`, no unexplained `!`
- [ ] No `Math.random`, `Date.now` or timers in `packages/sim`
- [ ] Every client message validated with zod on the server
- [ ] A fresh re-audit run, and every finding fixed or written down with a reason

### Proof pack

- [ ] Screenshots at all five sizes, beside the reference each one matches
- [ ] The multiplayer run, with real measured latency from the live host
- [ ] The device frame-rate measurement, with the device named
- [ ] A written list of what is a placeholder and what is locked on purpose

## Gate 2 — out the front door

- [ ] Two locations resident on a phone without dropping below the frame target
- [ ] Walking from the flat to the grocery and back, no loading screen
- [ ] Food bought outside, carried home, cooked, and it feeds a raccoon
- [ ] Ambient raccoons on the street with somewhere to be
- [ ] Everything in Gate 1 still true
