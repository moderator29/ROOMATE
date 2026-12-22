# The transformation brief (22 December 2026)

Every agent in every session reads this first, then its own assignment. The founder's full words are in `docs/refs/chat-prompts/2026-12-22-living-universe-transformation.md`; read the first block (his own message) whole, and the sections for your area.

## What he said, in short

He rates the game and the site about 2 to 2.5 out of 10 and wants at least 8 in every area. "I don't even know if it's a game or nonsense ... too many bugs." "I want to enter the game after all this is done and I should be in awe." The biggest problem is how characters move and do things: walking, sitting, chores and above all sleeping, which must look like a real person sleeping. Then the look of every screen, the HUD and buttons, the first screens and character creation, the camera and zoom, the map and new places, and a clean-up of everything that looks machine-made. Mobile is where most people play, and tablet, desktop and Steam must be at the same level. It must not get slower.

## The bar

- A thing is done when it works in the running game, has been looked at in a picture at phone upright 390x844 first, and would not embarrass a shipped premium game. "Compiles" and "tests pass" are not done.
- Score your own work out of 10 in every report, with what stops it being higher. Under 8 means keep going.
- Connected or not finished: a button does a real thing, a purchase changes the wallet and survives a reload, a sitter fits the real chair, a door stops a body.
- Never slower: any change to what is drawn or run per frame comes with before and after numbers (draw calls, triangles, script time, bytes). No frame rate claims; there is no GPU here.
- Think for yourself. Find the weak things nobody listed, research how the best work is done (public repos, docs, talks; check licences; name no other game in any file outside `docs/refs`), decide, build, then say what you decided and why. Do not send lists of choices upward.
- Each lane writes its recommendations to `docs/recommendations/<lane>.md` as it goes: what, why, size, and "built", "next" or "needs the founder".

## Hard rules

- Never push `main`, merge to it, deploy, or create a Vercel preview. Branch pushes are safe: only `main` builds on Vercel (checked 22 Dec).
- Spend nothing. Meshy credits only with the coordinator's yes, for reusable hero pieces, after checking the balance. No paid assets, no sign-ups.
- Secrets never in the repo, logs or chat. The approved raccoon T-poses are finished, never replaced; barefoot by default; controls make no sound; raccoons are read, not heard.
- No history rewriting. Work in your own worktree and branch; push it often with honest messages.
- No emoji in the interface; one icon family (Lucide plus our own); global game, no real brands, countries or currencies.

## One look (decided 22 Dec; the design lane refines it, nobody forks it)

ROOMATE's interface is daylight and ink: flat confident colour, one wide grotesk for display and one clean text face, deep ink navy for surfaces and type, warm gold for the one important action and anything earned. No purple haze, no glass cards, no hairline frames, no letterspaced capitals, no pill badges on everything. In the game the HUD is compact ink controls with light icons; glow is kept for the active or earned thing only. Visual size goes down, touch targets stay 44 px. Controls live on the edges; the middle is the game. The landing page's tokens (`apps/client/src/styles/identity.css`, section "The public site", on `d21-landing`) are the starting point for the shared tokens.

## Who owns what

Session A (coordinator, session_01M1K9uuaKHvrp84dH6QVZQj). Branches `d21-*`:

- `frame`: cost of a frame, phone quality tier. `load`: download, start-up, memory.
- `upright`, now the HUD lane: gameplay HUD, top status, objectives, task list, joystick and action tray, sheets, pause, e2e at all sizes.
- `bodies`: doors, collision, seat contract, cabins, traffic stopping for bodies, camera through walls.
- `landing`, `media`: the site, its pictures, docs and legal pages.
- `slop`: independent auditor across everything; may reject work in any lane.
- `films`: paused on the founder's word; its work is kept.

Session B (second cloud session). Branches `t22-*`:

- `motion`: how raccoons move and act: locomotion blending, starts, stops, turns, gait per personality, idle life, the action system (approach, align, act, exit, interrupt), chores, and sleep.
- `world`: buildings and places: home types (bungalow, duplex), avenue shops, a richer map, the airport, street life.
- `design`: shared tokens and components, icon family, title, loading, sign-in, character creation, onboarding.
- `commerce`: shops, wardrobe, inventory, wallet, streak and progression screens, wired to real state.
- `controls`: camera framing, zoom, transitions, input lifecycle (the "moves by itself" report), game feel.
- `backend`: server authority, persistence, multiplayer sync, reconnection, and an honest scale plan with measurements.

Seams: `bodies` owns where a seat or door is and what blocks; `motion` owns how the body gets there and what it does. `upright` owns HUD layout; `design` owns tokens and shared components and hands them over early; `controls` owns the camera rig. Two lanes that need the same file agree by message first and keep the edit small. Total active agents across both sessions never passes 17.

## Working together

- Base branch for everyone: `claude/blissful-cray-scx7vo` (local name `fix-21dec` in session A). The coordinator merges lanes into it after looking at the pictures; lanes merge it back often.
- Sessions talk by session message and through this folder: `docs/team/REGISTER.md` lists every agent, branch and state. Session B's lead keeps its half current and pushes it on `t22-lead`.
- Report to your lead: what changed, before and after, picture paths, tests, your score out of 10, what is not done, what you need from another lane. Under 400 words.
