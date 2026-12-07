Prompt 02: Build the Stage 0 demo. Paste after the three models are done.

```text
Build the Stage 0 demo, autonomously, from start to deployed link. This is what the founder sees before he funds the full game, so how it looks matters as much as whether it works.

THE GOAL
One public link where:
1. On a phone first (and also on iPad and desktop), the founder picks one of three raccoons (Boss, Bill-Payer, Freeloader) and walks around a room that looks like his green apartment references.
2. A second phone opens the same link with a room code and both raccoons are in the same room, moving in real time.
3. Tapping the fridge opens it, light spills on the floor, and the raccoon reaches in.

Follow CLAUDE.md for everything. Use the models in apps/client/public/assets/raccoon/. Follow docs/BUILD_SPEC.md "Start here: the Stage 0 demo" for scope and pass checks. This prompt replaces the step-by-step stopping in the spec: work through all steps without waiting for me, keep docs/TODO.md updated, and only stop for the reasons in CLAUDE.md section 2.

STEPS

1. Visual target. From the references, write docs/VISUAL_TARGET.md: 8 to 10 palette colours as hex (walls, floor, trim, wood, fabric, plant green, accent, shadow tint), wall and floor treatment, camera angle and height, field of view, light setup (sky colour, sun direction, ambient level), prop list, and the type and interface style from the concept boards. Record the palette in docs/DECISIONS.md.

2. Scaffold. pnpm monorepo exactly as in "Repo structure": apps/client, apps/server, packages/sim, packages/content, packages/shared. Strict TypeScript, ESLint, Prettier, vitest, Playwright, .env.example, a root `pnpm dev` that runs client and server together. GitHub Actions running typecheck, lint and tests on every push.

3. The room. The kitchen and living area of Flat 3B, built from a data file in packages/content. Walls, floor, window, fridge, cooker, sink, counter, table and chairs, sofa, TV on a stand, rug, two or three plants, a lamp, a wall picture. Use CC0 props from docs/SOURCES.md recoloured to the palette, or clean simple meshes where nothing fits. Near walls cut low so the camera sees in. Soft daylight with gentle shadows. Must read as references 03 to 06 at a glance.

4. Characters. CharacterRig with CapsuleRig as fallback and GlbRig for the three models. Animation blending between idle, walk and run with a short crossfade. A start screen in the concept board style: ROOMATE logo text, "Pick your raccoon" with the three characters turning on pedestals, a name field, and a Play button.

5. Movement. Joystick on touch (bottom left), WASD and arrows on desktop, tap or click to walk to a spot. Smooth acceleration and stop, facing the direction of travel, collision with walls and furniture, walk speed and run speed (hold to run). Camera follows smoothly, never clips through walls, two zoom levels.

6. Multiplayer. Colyseus room in apps/server. Create a room and get a 4-letter code plus a share link; join from the link or by typing the code. Up to 4 players. The server owns positions and validates every message with zod; the client predicts its own movement and interpolates others at 10 updates per second. Nameplates over each raccoon with the character's name and the player's name. Leaving and rejoining puts you back in. Show a small "2 in the room" counter.

7. The fridge, plus one emote. Tap the fridge: door swings open, interior light on, warm light spills on the floor, the raccoon plays a reach, the door closes after a few seconds. Everyone in the room sees it. An emote button that pops a "!" mark above the raccoon for everyone. Sounds: footsteps, fridge open and close, emote pop, one soft background loop, with a mute button that remembers its setting.

8. Polish. Loading screen with a progress bar and the ROOMATE name. Friendly errors for "room not found", "room full" and "can't reach server", each with a retry. Mobile first: perfect on a phone in portrait, then iPad (portrait and landscape), then desktop, per CLAUDE.md section 3. A "Copy invite link" button. An "Open in your browser" notice when opened inside social apps.

9. Ship it. Client to Vercel. Server to Railway, deployed from this GitHub repo: add a railway.json (or Dockerfile) for apps/server with the build and start commands, a /health route, and the port from Railway's PORT variable, so every push to main redeploys. If RAILWAY_TOKEN is set, use the Railway CLI to set variables and read logs; otherwise tell me the exact clicks to connect the repo in the Railway dashboard. One environment variable, VITE_SERVER_URL. Test the live link yourself with two Playwright browsers in different contexts joining the same room, moving and opening the fridge. Debug overlay behind ?debug=1 only: frames per second, ping, players, triangle count.

10. Proof pack. docs/PROOF.md with: the live link, how to join from two phones in three lines, screenshots of every screen at all five sizes (phone, small phone, iPad portrait and landscape, desktop) beside the reference they match, measured load size, frame rate and ping, and an honest list of what is real and what is placeholder. Also a 20 to 30 second screen recording of two browsers in the same room, if your tools can make one.

QUALITY BAR
- Every step ends green: typecheck, lint, tests, screenshots checked, zero console errors.
- Budgets: first load under 8 MB, 30 fps or better in Chrome's mid-tier mobile emulation, models under 12,000 triangles.
- Run the re-audit from CLAUDE.md section 9 after steps 3, 6 and 10, and fix what it finds.

LEAVE OUT
Meters, events, rent, chores, shop, saving, accounts, Supabase, Sentry, PostHog and computer roommates. They come after the founder approves. Keep every file in its final folder so none of this is thrown away.

When you finish, give me the link, the proof pack path, and a short message I can send the founder with the link.
```
