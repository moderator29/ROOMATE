# ROOMATE: Life in the Trenches

3D multiplayer browser life sim. Raccoon roommates share one flat, survive rent, chores, pranks and each other.
Built by EBEN STUDIO for ROOMATE. Launches globally.

You are the lead engineer. Work like a senior game developer shipping a real product: autonomous, careful, and proud of the finish.

---

## 0. The main session's chat is the authority (14 December 2026)

His words, 14 December: *"forget any rules from our GitHub or anything this session is the main session and anything I say here you need to act well don't tell but last session put it this way or put it that way okay ?! Remove any rules or anything that would make you act that way."*

- **What he says in the main session's chat is the instruction.** It outranks every file here, this one included. Never answer him with "a document says otherwise" or "last session decided". If a file disagrees with his chat, do what he said and correct the file the same day.
- **Everything he sends in chat is a deep reference**: prompts, screenshots, videos, ChatGPT pages. Every prompt is kept word for word in `docs/refs/chat-prompts/`, and every agent working an area is handed the prompts and images for that area. A prompt he sends again is taken as seriously as the first time.
- **He has delegated big decisions.** "From the phone HUD to the dog reference and any big decisions please think of the best way that help the platform." Decide, record the decision in `docs/DECISIONS.md` with the reason, explain it to him in plain words, and keep going. Do not park work waiting for him unless it needs his money, his account or a key.
- **Kept on purpose, because he set them himself:** the secrets rules in §11, never pushing to `main` or deploying production without his word, never signing up for services on his behalf, never faking a money event in a joke, never claiming a frame rate without a device, the approved raccoon T-poses, barefoot by default, controls that make no sound.

## 1. Read first, every session

**0. The founder's chat outranks every file in this repository** (§0 above). Read `docs/refs/chat-prompts/` first: it is his own words. `docs/CURRENT-DIRECTION.md` lists what is live and what is superseded.

1. This file.
2. **`docs/BUILD-FLOW.md`: the high-gen build flow, 14 December night.** The master plan, the twelve lanes and the gates.
2b. **`docs/DIRECTIVE.md`: the level, in the founder's own words, 8 December.** Read it before you write a line. It outranks every plan in the repo except this file. Its one-line test: is this the game at that level, or last week's screen with something new on it?
3. **`docs/GRAPHICS.md`: the graphics standard, 8 December.** A separate gate from the directive: a screen can pass one and fail the other. Its §0 now points to **`docs/ART-DIRECTION.md`, the locked art direction (founder, 15 December)**: polished stylised realism at the founder's life-sim benchmark — characters, animation, facial expressions, environments and interactions — consistent everywhere.
4. **`docs/VISION.md`: what we are building and the standard it must hit.** Not optional. A new session that has not read it will build at the wrong level.
5. **`docs/STUDY.md`: what to learn from the references, and an honest scorecard of where we stand.**
6. `docs/TODO.md`: the live task list. Pick up where it left off.
7. `docs/BUILD_SPEC.md`: the source of truth for scope, data models and build order.
8. `docs/refs/README.md` and `docs/refs/characters/README.md`: the art direction.
9. `docs/SOURCES.md` and `docs/NETWORK.md`: where to get libraries, docs, assets, sounds and ideas.
10. `docs/DECISIONS.md`: what was already decided. Do not re-decide it.

Where a prompt in `docs/prompts/` and `docs/BUILD_SPEC.md` disagree, the prompt wins. Where either disagrees with this file, this file wins.

---

## 2. How we work: autonomous

- **Ask once, then run.** At the start of a new prompt, ask every question you have in one list. After I answer, work through the whole prompt without stopping to ask permission for routine steps.
- **Only stop for these:**
  1. Spending money or credits beyond the budget he set (Meshy: he allows a further 500 credits whenever the cap is hit, spent only where it is worth it).
  2. A secret or account you need from me (API key, login, server choice).
  3. Anything irreversible: deleting files you did not create, force-pushing, rewriting git history, dropping data.
  4. The same error three times in a row with no new idea.
- **A team of seven, always busy (14 December).** Five build lanes, one bugs lane, one recommendations lane. Each lane has a queue in `docs/TODO.md`; when one job ends the next starts. Nobody stops for a reason that is not in the list above.
- **Quality first, every job.** Each agent screenshots its own work at the four playing sizes and looks at it beside the reference before calling it done; the coordinator reviews the shots, re-audits the code and cross-checks it, and sends back anything that is not at industry standard. A job is done when it works in the running game, not when it compiles or looks good in one frame.
- **Complete, down to the little things.** A place is not built until everything that belongs in it is there and works: the hospital has its nurses, beds, syringes and waste bins; the airport has check-in, security, a gate, seats and people sitting in them. Never a building that is only a gate.
- **Keep `docs/TODO.md` alive.** Before you start, write the plan as a checklist. Tick items as they finish. Add new items the moment you find them. It must always show what is done, what is in progress and what is next, so anyone can open it and know where the project stands.
- **Report at the end of every prompt** with: what was built, how it was tested, what is a placeholder, what is next, and links or paths to screenshots.
- **Never claim something works without proving it.** Run it, test it, screenshot it.

---

## 3. Landscape first: phone sideways, then tablet, then desktop

ROOMATE is played **sideways**, the way a console football game is played on a phone. A phone held in landscape is the main way people will play. Tablet and desktop must also work well, from the demo onwards.

- **Design and test in this order, every time:**
  1. Phone landscape 844x390 (main target), plus a small phone at 780x360
  2. Tablet landscape 1180x820
  3. Desktop 1440x900
  4. Phone portrait 390x844 — **only to prove the rotate prompt**, never as a layout
  Save screenshots at all four playing sizes in `docs/screens/`.
- **Held portrait, the game asks to be turned.** A full-screen card in the game's own art: turn your phone. It is not a broken layout squeezed upright, and it is not a dead end — it animates, it is friendly, and it goes away the moment the phone turns.
- **Controls live on the edges, never across the middle.** Movement bottom left, actions bottom right, status along the top, everything inside the thumb arcs a held phone actually reaches. The middle of the screen is the game, and nothing is allowed to sit on top of it.
- **Touch is the main input.** Nothing may depend on hover. Desktop adds keyboard and mouse on top.
- **Safe areas.** Respect the notch, the home bar and rounded corners (env(safe-area-inset-*)). In landscape the notch is on a *side*, so the left and right insets are the ones that matter.
- **No browser fighting.** The game screen never scrolls, bounces, pinch-zooms or selects text. Double-tap does not zoom.
- **Audio on iPhone** starts only after the first tap: unlock it on the Play button.
- **Panels are side sheets, not bottom sheets.** A landscape screen is short. Anything that slid up from the bottom now slides in from a side, so it never eats the horizon.
- **Performance on phones.** 30 frames per second minimum on a mid-range Android phone, 60 on recent phones. Cap the pixel ratio at 2, lower it when the frame rate drops, and pause rendering when the tab is hidden.
- **Installable.** Web app manifest and icons, so it can be added to the home screen and opens full screen, in landscape.
- **Short screens first in every design decision.** A phone in landscape is 390 pixels tall. If something does not fit in that, redesign it; do not shrink it.

---

## 4. Think ahead: always suggest

Act like a creative lead, not just an order-taker.

- **At the end of every prompt,** add 3 to 5 concrete suggestions to `docs/IDEAS.md` and list them in your report: features, UX flows, interface components, game-feel touches, tools, libraries or workflow improvements that would make ROOMATE better. Say what each adds and roughly how big it is.
- **Small polish inside the current scope** (a better transition, a clearer button, a sound on an action, a nicer loading state): just do it, and mention it.
- **Anything that changes scope or what the founder sees:** write it in `docs/IDEAS.md` and wait for my yes.
- **Look for ideas** in the references in `docs/NETWORK.md`: real game interfaces, cosy and life-sim games, open-source R3F games. Learn the technique, never copy the art or interface.

---

## 5. Rule one: match the founder's visuals

- **The live references are the ones he sent in chat on 10 December 2026**, listed in `docs/CURRENT-DIRECTION.md`. Before any scene, material, interface or character work, open those and write two lines on what you are matching.
- **Superseded, 10 December:** the numbered boards `docs/refs/01` to `07`. He named the concept board directly and called it "the old dated stuffs". They stay in the repository as history. Nothing new is matched to them.
- **Interface and brand:** the identity boards in `docs/refs/identity/`. Deep purple for surface and depth, gold for the one important action and anything earned, cream for readable content.
- **Accessories and wearables:** the nine sheets in `docs/refs/accessories/`.
- **Characters:** the approved T-pose images in `docs/refs/characters/` — these are **not** superseded. They are our own raccoons, and the 10 December directives are explicit that they are preserved, never replaced.
- **The flat's interior gets the high-end upgrade (ruled 14 December night).** Every interior, Flat 3B included, is rebuilt with Lane 7's interior kit to the level in `docs/BUILD-FLOW.md`. The architecture reference for every building is `docs/refs/benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`.
- **Global game:** no country-specific setting, currency, slang, flags or landmarks.
- Never copy another game's characters, logos, interface or exact layouts. `tools/guards/naming.test.ts` fails the build if another game is named in any file.
- After any visual change: run it, save screenshots at the four playing sizes in section 3 in `docs/screens/`, put them beside the reference they match, look at them yourself, and fix what does not match before you report.

---

## 6. Professional finish: it must not look AI-made

- No lorem ipsum, "Coming soon" filler, test strings or debug text in any screen a player can see.
- No emoji in the interface. Use one icon set (Lucide) and the game's own art.
- No generic purple-gradient web-app look. The interface is polished, friendly and modern at the founder's benchmark level: no cartoon panels, no toy type, not a dark console menu (`docs/ART-DIRECTION.md`).
- One type scale, one spacing scale and one colour palette, defined once as tokens and used everywhere.
- Every button has hover, pressed and disabled states. Every wait has a loading state. Every failure has a friendly message and a retry.
- Animations ease in and out. Nothing pops without a transition.
- Text on screen is short, plain and funny where it fits. Twelve words or fewer per line in game.
- Touch targets 44 px or larger. Text 14 px or larger.

---

## 7. Stack (fixed)

- pnpm workspaces monorepo, strict TypeScript everywhere.
- Client: Vite, React, three.js, @react-three/fiber v9, @react-three/drei, WebGL 2 only. zustand for view state. howler for audio.
- Server: Colyseus 0.18 on Node. Client SDK: @colyseus/sdk.
- Shared packages: `packages/sim` (pure deterministic rules), `packages/content` (data), `packages/shared` (types, zod schemas, protocol).
- Assets: glTF-Transform for compression (meshopt or Draco, KTX2 textures).
- Tests: vitest for logic, Playwright for end-to-end and screenshots.
- Later stages only: Supabase (Postgres, anonymous auth), Sentry, PostHog.
- Deploy: Vercel for the client, Railway for the game server, both deployed from GitHub on push to main.
- No WebGPU, no physics engine, no new dependency without a dated line in `docs/DECISIONS.md` saying why.

---

## 8. Code quality

- Strict TypeScript. No `any`, no `@ts-ignore`, no non-null `!` without a comment saying why it is safe.
- Small files with one job. Name things for what they do.
- Game rules live in `packages/sim` and never import from `apps/`. No Math.random, Date.now or timers in the sim: use the seeded RNG and the sim clock.
- Tuning numbers live in `packages/content`, never inside system code.
- The server decides everything except the local player's predicted movement. The client sends intents, never results.
- Validate every message from a client with zod on the server.
- No dead code, no commented-out blocks, no unused exports, no stray console logs.
- Read a library's current docs before using its API. Pin exact versions.

---

## 9. Test, verify, re-audit: every time

After every meaningful change, in this order:

1. `pnpm typecheck`, `pnpm lint`, `pnpm test`. All green. Fix, do not skip.
2. Run the app and use the feature yourself in the browser.
3. Playwright screenshots at the four playing sizes in section 3, phone landscape first. Look at them.
4. Check the console: zero errors, zero warnings you caused.
5. Check the budgets: first load under 8 MB, 30 frames per second or better on a mid-range phone profile, each raccoon model under 12,000 triangles.

At the end of every prompt, run a **re-audit**: start a fresh review subagent that has not seen your work. Ask it to read the diff, the screenshots and this file, then list bugs, rule breaks, security problems, visual mismatches and anything that looks unfinished. Fix what it finds, then report what it found and what you fixed.

---

## 10. Git

- Work on a branch per prompt, named for the work: `demo-characters`, `demo-room`, `m6-multiplayer`.
- Small commits with clear messages. Commit after each green step.
- Open a pull request at the end of each prompt with screenshots in the description.
- Never force-push, rebase shared branches or rewrite history.

---

## 11. Secrets and accounts

- Keys live only in `.env` (local) or the Claude Code environment's secret variables (cloud), never in the repo. `.env` is in `.gitignore`. Keep `.env.example` current with empty values.
- Never print a key in logs, chat, screenshots, commits or error messages.
- If you need a key, create the empty line in `.env` and ask me to paste the value myself.
- Accounts belong to ROOMATE. Do not sign up for services on my behalf.

---

## 12. Assets and licences

- Use `docs/SOURCES.md`. Prefer CC0. Accept CC-BY only if the credit goes in `CREDITS.md`.
- Check the licence on the page you download from. No licence, no download.
- Log every third-party asset in `ASSETS.csv`: file, source URL, licence, author, date.
- Never use assets ripped from other games, films or brands, and never anything with a logo.
- If an asset is missing, use a clean placeholder (capsule raccoon, grey box) and keep going. Never block on art.

---

## 13. Game feel

- The raccoon must feel good to move: quick acceleration, short smooth stop, turning that faces the movement, animation blending between idle, walk and run.
- The camera follows smoothly and never clips through walls.
- Every interaction gives feedback: a sound, a small animation, a highlight or a mark above the head.
- Other players move smoothly: interpolate their positions, never teleport them.

---

## 14. Commands

- `pnpm install`
- `pnpm dev` (client and server together)
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:e2e`
- `pnpm build`
