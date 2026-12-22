# Slop audit: what in ROOMATE reads as machine-made

Lane `slop`, 22 December 2026. Base audited: `fix-21dec` at `21307696`. Checklist: `SLOP-FIELD-GUIDE.md`.

How it was done: every routed screen and site page opened at 390x844 in the dev build as a seeded player, pictures saved in `docs/audit/shots/`; the code scanned with three throwaway scripts (an import graph for unreferenced files and exports, a pattern scan for quiet catches, empty handlers and assertion-free tests, and CSS counts with grep); every finding below was checked by hand against the file or the picture it cites. Counts are from the scripts on this commit.

Two limits, stated plainly. The machine has no GPU and one shared render queue, so the 3D section rests on fewer of my own stills than I wanted and says where it borrows another lane's. And the base is behind the lanes: where a lane's branch already fixes a finding, the finding says so.

## The short version

The code is not where this product reads as generated. There is no `any`, no empty catch, no stray log, every server message is parsed, and colour is on tokens. Somebody enforced that with lint and guards and it worked.

It reads as generated in three other ways:

1. **Everything was added and nothing was chosen.** Thirty-six routed screens, ten tabs on the home screen, two profile screens, two economies, three ways to draw the level, three ways to draw a raccoon. Each piece is tidy. Nobody removed the piece it replaced.
2. **The interface is a dark web dashboard laid over a game.** The same card, label and outline button on every screen, with no art, no character and no primary action.
3. **Breadth before depth.** An airport, a mall, a coast, a railway, a winter set, a lake resort, a hospital and a club exist, while the first minute (title, create, home, the flat's hall) has empty boxes and placeholder objects.

## Findings, ranked by how soon a player or the founder notices

Score is how much it costs the first impression, 5 being worst.

### 1. Menus are a dashboard, not a game (5)

- Evidence: `shots/jar-390.jpg`, `work-390.jpg`, `life-390.jpg`, `events-390.jpg`, `friends-390.jpg`, `leaderboard-390.jpg`, `den-390.jpg`, `profile-390.jpg`. Put any two side by side: top bar, grey card inside grey card, a capitals label with wide tracking, an outline button.
- Counts in `apps/client/src` CSS: 78 `text-transform: uppercase`, 128 `letter-spacing`, 52 `backdrop-filter` in 29 files, 143 gradients in 60 files, 216 raw `<button>` in 119 files beside the shared `Button`.
- No screen has a gold primary action. The brand rule is gold for the one important action; the only gold in the menus is the coin.
- Why it reads as generated: it is the median dark web app (guide section 1, rows 1 to 4, 6, 7). The founder's words for it: "a collection of web interfaces wrapped around a 3D scene".
- Fix: the One look in `docs/team/TRANSFORMATION.md`, applied as components not as a recolour. One primary action per screen in gold; sentence-case headings; cards only for things you can act on; the raccoon or the place on every screen that is about them.
- Owner: design (tokens and components), then upright and commerce screen by screen.

### 2. Three looks in one product (5)

- Evidence: charcoal menus (`home-390.jpg`), a light paper map and wardrobe (`map-390.jpg`, `docs/screens/d21-upright/before/wardrobe-390x844.jpg`), a purple-navy loading screen (`welcome-390.jpg`) and a purple glass landing (`landing-390.jpg`, replaced on `d21-landing`).
- Why: each surface was restyled in its own session. The art direction says one look everywhere, and "not a dark console menu".
- Fix: one surface system from the landing's tokens. The loading screen is the cheapest place to start, since everybody sees it.
- Owner: design.

### 3. The home screen breaks at phone size (5)

- Evidence: `shots/home-390.jpg`. The headline wraps one or two words a line ("Flat / 3B is / still / standing.") in a 70 px column because the wordmark and the motto sit on top of the same card; the motto in capitals runs through the headline; ten bottom tabs truncate to "Frie…", "The …" (twice), "Eve…"; the coin has a different icon here than in the shop.
- Why: laid out wide and never looked at upright. Ten equal destinations is a menu of everything (guide section 4).
- Fix: one hero with the raccoon and Play in gold; four destinations; the rest one level down.
- Owner: design, upright.

### 4. Three different raccoons (5)

- Evidence: the 3D furred model in play; a flat 2D cartoon paper doll in the wardrobe (`docs/screens/d21-upright/before/wardrobe-390x844.jpg`); an empty black rectangle where the portrait belongs in the Den (`shots/den-390.jpg`); an empty strip in character creation before any raccoon appears (`docs/screens/d21-upright/before/create-390x844.jpg`).
- Why: the wardrobe doll breaks "never cartoon" and is not the approved character. A blank box on a profile is the placeholder-avatar tell.
- Fix: one way to show a raccoon outside the scene (the baked portrait, or the live preview with the portrait as its loading state) used on every screen.
- Owner: commerce (wardrobe), design (create, den).

### 5. Shop pictures are stand-ins by rule (4)

- Evidence: `shots/shop-390.jpg`: "Instant noodles" and "Biscuit tin" show the same bowl. `apps/client/src/thumbs/standIns.ts:37-61` maps every food icon and six of seven food tags to `BOWL` or `BOTTLE`.
- Why: a recoloured stand-in in place of the object (guide section 3, row 1). A shop is its pictures.
- Fix: a picture per item, or no picture and a clean line icon until there is one. Never a wrong picture.
- Owner: commerce.

### 6. Play money lives in the browser, and there are two economies (4)

- Evidence: `apps/client/src/state/purse.ts:1-14` names "purse A" (local, what ships) and "purse B" (the server wallet, off). `state/jar.ts` keeps the ledger in localStorage. `lib/wallet.ts` and `lib/economy.ts` are the server wallet, read only on account screens. `lib/coin.ts:1-14` records that the two use different scales (hundredths locally, whole Coin in the database). My seeded profile set 4,000 coins with one line of script.
- Why: a duplicate system with the older one live (guide section 2, row 2), and it breaks the project's own rule that the server decides. No claim about many players or a fair economy holds while the balance is a number the player can edit.
- Fix: one server-owned purse; the local one becomes an offline cache that the server reconciles. Until then, say nothing in public about fairness or scale.
- Owner: backend, commerce.

### 7. Labels that promise one thing and open another (4)

- "Leaderboard, See who's the best" opens a personal ladder with no other player on it (`shots/leaderboard-390.jpg`).
- "Friends" lists the three computer flatmates. Two of them carry the same line, "Notices every mug you leave out. Every one." (`packages/content/src/relationships.ts:190`, one line per temperament, two flatmates share the temperament), with the same badge and the same bar (`shots/friends-390.jpg`).
- Route `profile` is titled "Badges" and holds account, skills and nickname. The Den is a second profile. Level is drawn three ways: "Lv. 1, 0 / 120 XP" on home, "Level 1, Experience 0%" on profile, a ring with "1" and "0 of 120 to the next" in the Den.
- The Den, signed in as Maple, says "No handle yet" and "Nothing said about themselves yet", written about the player in the third person.
- Why: guide section 4, rows 2 and 7.
- Fix: name screens for what is there ("Ranks", "Flatmates", "You"); merge profile and Den; one level component.
- Owner: commerce, design.

### 8. Copy that fills space or talks like a developer (3)

- `shots/life-390.jpg`: "Nothing wrong with you. Fed, rested, and no worse than usual. Holding up fine. Nothing is working against you today." Four lines for "you are fine".
- HUD action chips when unavailable: "Nothing of theirs.", "Paws empty." (`docs/screens/d21-upright/after/flat-390x844.jpg`). A disabled control should say what would enable it or not be drawn.
- Help: "Help cannot send from this build. This build has no account server" (`shots/help-390.jpg`).
- Almost every screen opens with a sentence explaining the screen ("What they make of you, from the days you have shared.", "Six tiers. You climb by living here properly.").
- Fix: delete any line the screen works without; one voice; the funny line once per screen, not on every row.
- Owner: upright, commerce; the strings are in `packages/content`.

### 9. The map panel covers the map (3)

- Evidence: `shots/map-390.jpg`. The list takes 280 of 390 px; the search field is cut to "Search p" by two controls placed over it; the map behind is beige dashed rectangles.
- Fix: bottom sheet upright (the project's own rule), map first.
- Owner: controls or design, whoever takes the map.

### 10. The first minute in 3D is the weakest minute (4)

The hall, the first street frame, sleeping and sitting. Ranked list with pictures in the 3D section below.

### 11. Leftovers from decisions that were reversed (2)

- The public FAQ told players the game asks them to turn the phone (`apps/client/src/site/copy/faq.ts:57`). Fixed on `d21-landing`.
- 51 end-to-end tests in 32 files skipped the upright phone, 48 of them because "the rotate card" covers it; the card was removed on 21 December. Six remain on `d21-upright`. Until that merges, the main target has almost no automated cover.
- Comments still describe the rotate card (`hud/hud.module.css:1722`, `auth/account.module.css:265`, `scene/cameraLadder.test.ts:43`).
- Owner: upright (tests), whoever touches each file.

### 12. A second spin back end that nothing calls (2)

- `apps/client/src/lib/spin.ts` (152 lines, server commit and reveal) is imported only by its own test. The screen uses `screens/spin/spinService.ts`, which deals on the device and performs the commit-and-reveal ceremony against a secret the same device generated. The screen does say the phone dealt it.
- Why: a ceremony the system does not back, and a dead abstraction (the `SpinService` interface has one live implementation).
- Fix: wire the server spin or delete it; on the device, drop the proof step.
- Owner: commerce, backend.

### 13. Tests that are picture scripts (2)

- 85 of 168 files in `tests/e2e` are named for a lane or end in `-shots`. Twelve tests contain no assertion (for example `tests/e2e/url-shot.spec.ts:20`, `tests/e2e/review-harness.spec.ts:29`, `tests/e2e/overnight-shots.spec.ts:122`). They are useful tools and they make the suite slow and its green meaningless.
- Fix: move picture scripts to `tools/stills/`; `tests/e2e` keeps behaviour only.
- Owner: nobody yet; I will take it once the lanes that are editing specs have merged.

### 14. Comments that narrate history (1 for players, 3 for the next engineer)

- 647 comments in 376 files name a lane or a wave ("Lane 24's copilot", "Until Lane 3's gym clips land"); 789 name a date, a decision or the founder; 61 source files are more than half comment (`packages/content/src/staging.ts` is 85 per cent).
- Why: guide section 2, row 5. The lanes those comments name no longer exist.
- Fix: present-tense "why" only. Do it file by file as files are touched, not as one sweep, or every lane's merge conflicts.
- Owner: everyone; a guard on new "Lane N" comments is cheap.

### 15. Thirty-six hand-written storage stores (1)

- 39 `getItem` sites, one small file per store under `state/`, each with its own parse, its own "storage refused" catch and its own clear. One shared helper exists and is barely used.
- Fix: one `stored(key, schema, fallback)` helper. Worth doing together with finding 6, since most of these stores are the local purse's satellites.
- Owner: backend with commerce.

### 16. Volume nobody reads (1)

- `docs/` is 391 Markdown files and 131,739 lines; `docs/TODO.md` is 10,161 lines; `docs/screens` is 5,498 files and 451 MB. The brief has to tell agents not to read the queue.
- Fix: archive everything before 15 December into one folder with an index; one live queue under 300 lines.
- Owner: coordinator.

## The 3D side

Stills: `shots/play-390.jpg` and `shots/street-390.jpg` are the game as a new player gets it, upright. `shots/flat-living-a-1280.jpg`, `flat-living-b-1280.jpg` and `flat-kitchen-1280.jpg` are the flat through the dev room camera, which stands where a player's camera can. Sleep and sitting are judged from the motion and bodies lanes' own "before" sheets (`docs/screens/t22-motion/audit/sleep-before-quarter-390x844.jpg` on `t22-motion`, `docs/screens/d21-bodies/sit-boss-before-after.jpg` on `d21-bodies`). The bedrooms, the bathroom and more of the street were queued and given up to the shared render queue; they are the next thing this lane shoots.

A fair word first. The method is geometry written in code (430 box and 234 cylinder geometries in 93 `world/` and `scene/` files, 22 model loads), and that is not by itself the fault. The staged living room on `d21-media` (`apps/client/public/media/landing/flat-wide.webp`), the beach kiosk and the airport desks hold up at their hero angles; I would score them 5 to 6. The fault is what the player's own camera sees in the first minute, which nobody staged.

### The worst ten, flat and first street

| #   | What                                                                                                                                                                                           | Picture                                                                     | Why it reads as generated                                                                           | Fix                                                                                                                               | Lane                      |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| 1   | The hall coat stand: a turned pole carrying one flat green box and two tan slabs as "coats"                                                                                                    | `play-390.jpg`, `flat-living-b-1280.jpg`                                    | Recoloured boxes standing in for cloth. It is the first object a new player faces, at arm's length  | One modelled coat and a bag with folds, or an empty stand                                                                         | world                     |
| 2   | The first street frame: the camera looks at kerb and tarmac, the player's raccoon is not in the picture, the shop is a box with coloured rectangles for stock, and the HUD says "Nobody about" | `street-390.jpg`                                                            | A place that is a front, shown from an angle nobody chose, and empty                                | Frame the raccoon and the shop door on arrival; real shelf dressing behind the glass; two or three people on the first street     | controls (framing), world |
| 3   | Sleep: he sits on the edge, pops upright, then is replaced by a lump under a duvet with his sunglasses still on, and gets up by standing on the mattress                                       | motion lane's sheet                                                         | A clip triggered at a position; no lie-down, no contact with pillow, no change of state on the face | Already the motion lane's first job. Hold it to: approach, sit, swing legs, lie, settle, glasses off, breath; and the reverse     | motion                    |
| 4   | Sitting: seat height now fits (bodies lane), but the pose is one block on every seat, legs straight out with no bend at the knee, same on sofa, chair, stool and bench                         | bodies lane's sheet                                                         | One pose reused; nothing connects feet to floor or back to backrest                                 | Knee bend with feet planted; two or three seat families (low sofa, chair, perch)                                                  | motion, bodies            |
| 5   | The television stands on the floor by the window, leaning, with a wire outline for a stand, and shows a flat vector sunset                                                                     | `flat-living-b-1280.jpg`                                                    | Floating prop; a picture style from another product                                                 | On its console or wall; screen content rendered from the game (a still of the city, the weather)                                  | world                     |
| 6   | The view from every window: flat-shaded grey hills and a box house, no street, no neighbours                                                                                                   | `flat-living-b-1280.jpg`                                                    | A void where the city the game is about should be                                                   | A baked still of the real street outside Flat 3B at each time of day                                                              | world                     |
| 7   | Laptops and mugs on the floor and against the skirting: a laptop on a tray at floor level by a door, another on the floor, a mug on the rug, one that reads as stuck to the wall beside a door | `flat-living-a-1280.jpg`, `flat-kitchen-1280.jpg`, `flat-living-b-1280.jpg` | Placement by coordinates; mess with no story (who works on the floor by a door?)                    | Mess belongs on surfaces and tells who left it; a placement test that every small prop rests on a surface that makes sense for it | world                     |
| 8   | Doors: identical flat orange slabs, a black bar for a handle, no frame depth, no panels, three in a row on one wall                                                                            | `flat-living-a-1280.jpg`, `flat-kitchen-1280.jpg`                           | The same box three times                                                                            | One modelled door with a frame, a lever handle and a threshold; a name or a mark per room                                         | world, bodies             |
| 9   | The blue stool and the slippers: an octagonal prism with stripes, half on the doormat; slippers as two blobs on slabs                                                                          | `play-390.jpg`, `flat-living-b-1280.jpg`                                    | Faceted primitives beside smooth furniture; one finish level broken                                 | Replace or remove; nothing sits half on a mat                                                                                     | world                     |
| 10  | Dust and crumbs: square white sprites hanging in the kitchen air, brown dots on the hall floor                                                                                                 | `flat-kitchen-1280.jpg`, `play-390.jpg`                                     | Square particles read as rendering errors                                                           | Soft round sprites that fade with distance, or none                                                                               | frame, world              |

Also seen in the same frames, for the HUD lane: the comedy choice panel sat in the middle of the screen with every option cut off ("Admit it a…", "Call it a d…", "Ask who …"), so the player could not read what they were choosing (`play-390.jpg`); `d21-upright` has moved it to the bottom edge, and the labels should be checked there at 360 wide. On the street the place label "Late Shelf" is cut off under the joystick (`street-390.jpg`).

And the scope point: `world/` holds 781 files across some twenty places. The founder's own gate in the art direction was one finished flat with three raccoons in a comedy beat before any city. The ten rows above are all inside that gate.

## What is clean, so nobody spends time on it

- No `any`, no `@ts-ignore`; three justified lint disables in tests.
- No empty catch. The hundred quiet catches all handle a refused localStorage or a best-effort texture load, and each says so.
- Every `onMessage` in `apps/server/src/rooms` parses its payload with zod.
- Six raw hex colours outside `styles/`; type sizes are on the scale.
- The 38 empty `onClick` handlers are all in the dev gallery and film harnesses, not in the game.
- No "coming soon", lorem or TODO string reaches a screen.

## Cleaned up in this lane

- Deleted, nothing imported them: `render/SkyLight.tsx`, `scene/duet/useDuet.ts`, `world/recs/InteriorModules.tsx`, `world/vehicle/design/nearPool.ts`, `screens/together/` (two files and a test).
- Removed 27 exports with no user anywhere in the repo, and the imports and one helper they alone kept alive: in `audio/` (4), `lib/economy.ts` (the unused client `sendCoin`), `map/standing.ts`, `net/connection.ts`, `screens/transit`, `screens/work`, `state/` (2), `world/` (13), `packages/content/src/homes/build.ts` (2).
- Later, on the coordinator's yes: the unused `PortalPrompt` component and its stylesheet are gone; its one live helper, `noteAdds`, is now `world/place/portalNote.ts`.
- A guard, `tools/guards/exports.test.ts`: a value exported from `packages/content`, `packages/sim` or `packages/shared` must be read by some source file that is not a test. The 240 that fail today are listed in `tools/guards/exports.allow.json`, and that list may only shrink: a new unused export fails, and so does a listed name once it is used or deleted, until its line is removed. Checked both ways by adding a probe export and a stale entry.

## Agreed, pending merge

Both accepted by the coordinator on 22 December; neither starts until the lanes have merged, because both touch files the lanes are editing.

**The 240 unused package exports.**

1. A function nobody calls goes, with its test.
2. A data table stays only if the owning lane names its consumer inside this transformation; otherwise it goes. World signs off on city, homes and leisure; commerce on catalogue; motion on clips.
3. Deletions go in batches of about thirty per folder, each with a typecheck of that package and a matching cut to `exports.allow.json`.
4. The job is done when the allowlist is empty and the file is deleted.

**Picture scripts in `tests/e2e`.** Split by what a test does, not by its file name: only five spec files have no assertion at all, and most lane-named specs mix assertions with screenshots.

1. Tests that only take pictures move to `tools/stills/` under their own Playwright config, outside `pnpm test:e2e`.
2. Mixed specs keep their assertions and lose their wait-then-screenshot pairs.
3. Files named for a lane are renamed for the feature they cover.
4. Three commits, in that order.

## Handed to lanes

| Finding    | Lane                 |
| ---------- | -------------------- |
| 1, 2, 3    | design, then upright |
| 4, 5, 7    | commerce, design     |
| 6, 12, 15  | backend, commerce    |
| 8          | upright, commerce    |
| 9          | controls or design   |
| 10         | world                |
| 11         | upright              |
| 13, 14, 16 | slop and coordinator |
