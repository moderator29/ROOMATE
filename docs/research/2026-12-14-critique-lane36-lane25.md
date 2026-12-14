# Critique: Lane 36 life screens and the Lane 25 identity family

Lane 9, 14 December 2026, late night. Docs only.

**What was judged:**

- Every shot in `docs/screens/lane36/`: 17 screens, 4 sizes where taken, 4 night shots,
  17 `before/` shots. Merged at `1ffa3b30`.
- Every shot in `docs/screens/lane25/`. These exist only on
  `origin/claude/cloud-c-identity-homes` at `0edafd69`; Cloud C is not merged yet.

**Judged against:**

- The founder's words of 14 December, in `docs/refs/chat-prompts/`:
  - `2026-12-14-frontend-transformation-camera-world-map.md` §5 (HUD and interface), §8
    (world map), §9 (shopping and vehicles).
  - `2026-12-14-sleeping-and-whole-frontend-promise.md`.
- `docs/research/QUALITY-BOARD.md`, the interface category.
- `docs/design/DESIGN-SYSTEM.md` §3 and §4. The one important key is off-white
  (`--c-gold` now holds `#f2f0eb`). Gold (`--c-earned`) is for things earned only. The
  place accent comes from `--theme-accent`.

**How to read it:**

- Each screen has: **Passes**, then **Send-backs**. Each send-back gives an owner, a
  concrete fix, and the rule it misses.
- Owners:
  - **L36:** life screens and places.
  - **L25:** icons, controls and motion.
  - **L35:** shell and settings.
  - **L5:** design system and inventory.
  - **L4:** phone.
  - **L8:** story.
  - **L30:** vehicles.
  - **L34:** Asset Gallery.
- Priority: **P1** blocks "industry standard" in a single glance. **P2** is visible on a
  second look. **P3** is polish.

This doc judges the pictures. It does not judge the code.

---

## 1. The verdict in one paragraph

**Lane 36: a clean, consistent move from the purple-and-gold look to the neutral base.**

- All 17 screens moved, at all four sizes. Copy is short and funny. Empty states exist.
- Three things keep it below the founder's bar:
  - **Every screen is an opaque black page.** The world is never visible. The founder's
    §5 says "The game world should remain visible".
  - **Cards lead with a line icon, not a picture from the game.**
  - **The fixture data contradicts itself.** "Food 82%" sits above "No food in". "Day
    1" on one screen, "Day 200" on the next.

**Lane 25: the HUD at 844x390 is now the right size and on the edges.**

- Four things fail:
  - **Only the 844x390 shots are new.** The 780x360, 1180x820 and 1440x900 shots are
    from 18:46, before the 19:00 ruling. They still show the purple HUD and the yellow
    Play key.
  - **The title screen has no important key.**
  - **The story title has "Skip" printed on top of "Tap to carry on".**
  - **The HUD shows through the story letterbox.**

---

**Rulings since (coordinator, after merge `a150837c`):** A-1 is ruled: side sheets over
the live world. A-4 is ruled: the crown coin in the gold disc is the only coin.

## 2. Send-backs that cover every Lane 36 screen

Fix these once in the shared page frame. Every screen then improves together.

| #    | P   | Owner     | Send-back                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Rule it misses                                                                                |
| ---- | --- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| A-1  | P1  | L35 + L36 | **The world disappears.** Every screen is a full page on `#0d0e10`. At 844x390 and 780x360, open list screens (Shop, Bag, Work, Jar, Life, Events, Papers, Trail, Stash, Send, Larder) as a **right side sheet**, at most 62% of the width, over the dimmed live world. Keep full pages only for the map and the forecourt showroom. Tablet and desktop may widen the sheet. They must not blank the world.                                                                           | Founder §5 "The game world should remain visible"; CLAUDE.md §3 "Panels are side sheets"      |
| A-2  | P1  | L36 + L34 | **Cards lead with an icon.** Shop, Bag, Larder and Work cards open with a Lucide line icon in a box. Give each item a rendered thumbnail of the real game object: the noodles pot, the lamp, the cap, the market hall. Use a soft studio light on charcoal, the way the forecourt already does for vehicles. Use the Asset Gallery's render path (L34). Keep Lucide for controls only.                                                                                                | QUALITY-BOARD interface: "Cards lead with a picture from the game, not an icon"               |
| A-3  | P1  | L36       | **Fixtures contradict themselves, so the proof is not believable.** <br>• Larder: "Food 82%" above "No food in" and "Nothing in the kitchen".<br>• Friends: the bar is about half full, but says "No shared days yet".<br>• Day counters: Events says Day 1, Trail says Day 200.<br>• Clocks: Work says 00:00, the HUD says 14:02.<br>• Rent: Events shows "Rent day 1,200" beside "Pay the Rent … 250".<br>Use one seeded save for every shot, at one day, one hour and one balance. | CLAUDE.md §2 "A job is done when it works in the running game"; founder: "every little thing" |
| A-4  | P1  | L25       | **Three coin glyphs.** <br>• A crown coin in a gold disc: Shop, Jar, Stash, Send.<br>• A small crown coin: card prices.<br>• A ring-and-link glyph: the forecourt header and price chips, the HUD wallet, the story "Pay it" chip.<br>Pick one coin and draw it on the Lucide grid at 18 px. Replace all of them.                                                                                                                                                                     | Founder §5 "Consistent iconography"; DESIGN-SYSTEM "one icon family"                          |
| A-5  | P1  | L35       | **Two shells.** <br>• Shop, Bag, Events, Ranks, Map, Place and Friends have the Home/Friends/Stats/Shop/Ranks rail.<br>• Work, Jar, Life, Papers, Send, Stash, Trail, Larder, Kerb and Forecourt do not.<br>• The rail also takes about 88 px (10%) of an 844 px width.<br>Decide one rule. My recommendation: no rail on a phone; the back key and the phone are the navigation; the rail only from 1180 px wide.                                                                    | Founder §5 "Every component must have a reason to occupy screen space"                        |
| A-6  | P2  | L5 + L36  | **Status chips use the key's face.** "Opens later today", "06:00", "10 days left", "Open" and "Done" are filled off-white or green pills. They are as loud as the one important key, which is the only thing allowed that off-white face. Make status chips outline or tinted (`--c-night-lift` fill, `--c-night-edge` rule). Green stays for done, red for owed.                                                                                                                     | DESIGN-SYSTEM §3: off-white face is "the one important key"                                   |
| A-7  | P2  | L36       | **No place accent on place screens.** Kerb, Forecourt and Shop are places (market, kerb, forecourt), but their selected chip and header carry no `--theme-accent`. Add the 3 px accent rule on the selected chip and under the place header.                                                                                                                                                                                                                                          | DESIGN-SYSTEM §4: the accent marks "a place header … a category chip"                         |
| A-8  | P2  | L36       | **The wallet moves around.** It sits in the header on Work and Forecourt, in a "To spend" card on Shop, in an "In the jar" card on Jar, and nowhere on Life (which has a cost). Put the balance in the header's right slot on every money screen, the same size every time. Cards may repeat it.                                                                                                                                                                                      | Founder §5 "Clear text hierarchy … consistent interaction states"                             |
| A-9  | P2  | L36       | **Filter chips wrap into blocks at 780x360.** Shop's chips take three rows; Bag's take four rows plus a button. That pushes the summary card's content off the screen. Make filters one horizontal scroll row with an edge fade, under the header.                                                                                                                                                                                                                                    | CLAUDE.md §3 "If something does not fit in that, redesign it; do not shrink it"               |
| A-10 | P2  | L36       | **Content cut mid-line at the fold.** "You will try anyw…" and "Hides the floor and most of the evid…" are cut with no fade or scroll cue. Add a 24 px bottom fade on every scroll area, and let a card snap so the fold falls between cards.                                                                                                                                                                                                                                         | Founder §5 "Cleaner containers"                                                               |
| A-11 | P2  | L36       | **Desktop and tablet waste the space.** Life at 1180x820 leaves the bottom half empty. Shop at 1440x900 sets 14 px type in a field of black. From 1180 px, use the space: a detail pane beside the list (item picture, facts, action), not a stretched phone layout.                                                                                                                                                                                                                  | Founder §5 "Avoid … excessive whitespace"                                                     |
| A-12 | P2  | L36       | **Only the default state is proven.** No shot shows a loading state, a failure with retry, the buy confirm, the "bought" toast, or a disabled reason. Add these to `lane36-shots.spec.ts`: one buy flow (confirm, success, not enough coins), one failure, one loading.                                                                                                                                                                                                               | Founder (late night): "every … toast, loading state, empty state, error state and transition" |
| A-13 | P3  | L36       | **The night shots prove nothing.** `jar-night`, `kerb-night`, `shop-night` and `work-night` are pixel-for-pixel the day shots, because the page is opaque. Once A-1 lands, the world behind the sheet is the night proof. Until then, drop the night shots, or the founder reads them as "night was not done".                                                                                                                                                                        | Founder (late night): screenshots are "evidence for agents, not progress"                     |

---

## 3. Lane 36, screen by screen

**Notes:**

- The 844x390 shot is the one judged. Other sizes are mentioned only where they differ.
- **Before → after:** the before shots (`before/*.png`) are the purple-and-gold set.
  The move to neutral is complete on every screen. **Pass.**

### Shop (`shop-*`)

- **Passes:**
  - Stock count, "To spend" and owned state ("Owned" with a tick).
  - Honest prices, and the ×3 held count on the card.
  - Funny copy.
  - Desktop goes to a 3-column grid.
- **Send-backs:**
  - **P1 L36+L34:** item thumbnails (A-2). This is the first screen the founder will
    judge against founder §9 "a better shopping and vehicle presentation".
  - **P2 L36:** tapping a card should open a detail sheet with a picture, three facts
    and a price, and the off-white **Buy** as the one key. Today every card carries its
    own outlined Buy, so the screen has no hierarchy. Keep a quick-buy only for
    consumables.
  - **P2 L36:** A-9 (filters) and A-10 (the cut).

### Bag (`inventory-*`)

- **Passes:**
  - The grouping: In your bag, On your raccoon, For the flat, Put away.
  - "Open the wardrobe" as the one key.
  - "Used in the flat" and "Worn" status lines.
- **Send-backs:**
  - **P2 L36:** the headline says "Items 8" while the filter says "In your bag 2". The
    first counts units, the second counts kinds. Say "8 things, 4 kinds", or count one
    way everywhere.
  - **P2 L36:** the filters wrap to four rows plus a button at 780x360 (A-9).
  - **P1 L36+L34:** thumbnails (A-2). A cap reads far better as a cap than as a line
    icon.

### Work (`work-*`)

- **Passes:**
  - Shift cards carry place, hours, length and pay.
  - "Not here. It happens at Market hall." is honest.
- **Send-backs:**
  - **P1 L36:** a disabled "Start the shift" looks the same as an enabled outlined key.
    Use the system's disabled state (0.45 opacity plus a short reason), and give the card
    one live key. When the player is not there, that key is **"Take me there"**, which
    hands off to the map route.
  - **P2 L36:** "What the job is" is a bare text link of low weight beside an outlined
    button. Make it the card's tap target (the whole card opens detail) and drop the
    link.
  - **P2 L36:** "The time 00:00 / Nothing open this minute" fills a whole card with one
    fact. Fold it into the header ("00:00 · nothing open") and give the space to shifts.
  - **P2 L5:** the "Opens later today" and "06:00" chips (A-6).

### The Jar (`jar-*`)

- **Passes:**
  - The best money screen in the set.
  - One balance and "34 days at what you spend".
  - Send is the off-white key; Ask, Stash and Trail are secondary.
  - What you owe (Pay / Decline) and Waiting on (Take it back).
  - The red count badge only on what is owed.
- **Send-backs:**
  - **P3 L36:** "for The taxi, Tuesday" and "for Your half of the bulb" have stray
    capitals mid-sentence. Make them "for the taxi, Tuesday" and "for your half of the
    bulb".
  - **P3 L36:** "Saving for … Open a goal" sits apart from Stash; join them (one row,
    with the goal's progress bar).

### Life (`life-*`)

- **Passes:**
  - "Nothing wrong with you" and "Holding up fine" are good plain copy.
  - The Tonight split (Just you / Bill-Payer / Both of them) totals honestly.
  - "Go out" is the one key.
- **Send-backs:**
  - **P2 L36:** at 1180x820 half the screen is empty (A-11).
  - **P2 L36:** "Tonight" needs a picture of the place it goes to: the Long Room's
    neon, the night theme accent. Today it is a receipt.
  - **P3 L36:** the "What is catching up with you" block carries an empty-state icon
    beside a full sentence. Drop the icon or make it the state glyph.

### Friends (`friends-*`)

- **Passes:**
  - "What moves them" is a clear rule list with thumbs and the "Wins you over" / "Costs
    you" columns.
  - The Bill-Payer card has a portrait.
- **Send-backs:**
  - **P1 L36:** the bar and "No shared days yet" contradict each other (A-3).
  - **P2 L36:** only one roommate shows at 844x390. The second card is below the fold.
    Put both roommates side by side; they are the reason the screen exists.
  - **P3 L36:** "Civil" is a green pill. Relationship tiers should use one tinted scale
    (cold → warm), not the green used for "done".

### Events (`events-*`)

- **Passes:**
  - A week strip with the rent day marked.
  - Job cards with Done and Open.
  - "Rent day: The landlord does not forget, and does not knock twice."
- **Send-backs:**
  - **P1 L36:** "Pay the Rent · Due day 7 · 250" sits beside "Rent day 1,200". The
    player cannot tell reward from cost. Label it: "Reward 250" with the earned gold.
    The rent figure keeps the money glyph.
  - **P2 L36:** the rent-day cell is the only gold-orange outlined cell. Rent is a
    cost, not something earned, so use the alert red or the theme accent.

### Ranks (`leaderboard-*`)

- **Passes:**
  - The empty state (trophy, "No scores yet", "Play a day" as the one key).
  - The tier ladder with gold grades (correct use of earned gold).
- **Send-backs:**
  - **P2 L36:** "Spare Keyholder" in the header chip is the player's tier, but nothing
    says so. Write "You: Spare Keyholder" and highlight that row in the ladder.
  - **P3 L36:** the empty-state circle is a dashed ring; the Larder uses the same ring.
    That is fine, but give it the one empty-state motion from L25's family.

### Papers (`papers-*`)

- **Passes:**
  - "1 lapsed. The office can renew it." is a clear lead.
  - Each paper says what it unlocks.
- **Send-backs:**
  - **P1 L36:** the lapsed paper is not on screen at 844x390. Sort lapsed first, with
    a "Renew" key on its card.
  - **P2 L5:** the "40 days left" (green) and "10 days left" (off-white) chips (A-6).
    Days-left should go amber as it nears zero, not white.

### Send (`send-*`)

- **Passes:**
  - Handle validation copy ("Three to twenty letters…").
  - The disabled "Send it" until filled.
  - "Left after 799".
- **Send-backs:**
  - **P2 L36:** "Who you deal with: tinroof" is a chip, but it does not read as
    tappable to fill the handle. Show recent people as avatar chips with names, and a
    tap fills the field.
  - **P2 L36:** on a phone, amounts want a number pad and quick-amount chips (10, 50,
    100, half), not a free text box.

### The Stash (`stash-*`)

- **Passes:**
  - Put by / Take out.
  - The 0/24 name counter.
  - Empty goal copy.
- **Send-backs:**
  - **P2 L36:** "Put by" is a filled grey key at rest (disabled), and "Take out" is
    outlined (enabled). They read the wrong way round. Use the system disabled state
    and a reason ("Type an amount").
  - **P2 L36:** "Something to save for" puts two form fields on the screen at once, the
    rest below the fold. Make it a small sheet behind "Name a goal", so the Stash opens
    on the balance and goal.

### The Trail (`trail-*`)

- **Passes:**
  - All / In / Out.
  - In / Out / Net that add up (960 − 161 = 799).
  - Day groups, with times and notes.
- **Send-backs:**
  - **P3 L36:** the day header total repeats the only row's amount. Show the day total
    only when a day has two or more rows.
  - **P1 L36:** "Day 200" (A-3).

### The Larder (`larder-*`)

- **Passes:**
  - Stock / Cook / List tabs.
  - Shelf and chiller capacity ("0 of 14 used").
  - Empty state.
- **Send-backs:**
  - **P1 L36:** "Food 82%" with "No food in" (A-3). If 82% is the raccoon's hunger
    need, label it "You: fed 82%". If it is stock, it cannot be 82% when the shelves are
    empty.
  - **P2 L36:** the empty state's key ("Go to the shop" with the route) is below the
    fold at 844x390. Lift it.

### The Kerb (`kerb-*`)

- **Passes:**
  - Place cards with good one-line identities ("Cheapest food in the city. Bring your
    own bag.").
- **Send-backs:**
  - **P1 L36:** this is the screen the founder called "functional as a starting point,
    but … repetitive and basic" (founder §8). Each destination needs:
    - a picture,
    - distance and time,
    - the ways there with their fares,
    - open or shut.
      Then one "Go" key. Today the cards are text only, and "Pick how" is not visible
      until a pick.
  - **P2 L36:** the right card says the same thing twice ("Pick somewhere. Pick how." /
    "Pick somewhere first, then pick how."). Use that space for the selected
    destination's panel.

### The Short Lease, the forecourt (`forecourt-844x390`)

- **Passes:**
  - The only Lane 36 screen with real pictures.
  - "Short by 401." is honest and useful.
  - Bikes / Cars / Vans.
- **Send-backs:**
  - **P1 L36+L30:** founder §9 says vehicle cards "look like basic placeholder
    illustrations … create … visually strong 3D vehicle previews". These thumbnails are
    flat renders on beige. Stage them as the board's `veh/ref-cruiser-bike-grand-tourer.jpg`
    does: three-quarter view, a floor shadow, a dark set. "Look it over" opens the 3D
    showroom (the L30 vehicle viewer).
  - **P2 L30:** the "Bicycle" thumbnail reads as a motor scooter. Check that the asset
    matches the row.
  - **P2 L25:** the price chips use the ring-and-link coin (A-4).
  - Single size only. Shoot all four sizes.

### Map (`map-844x390`)

- **Passes:**
  - World / City / District / Building levels.
  - "Go, free" with walk time.
- **Send-backs:**
  - **P1 L36:** this is a list, not a map. Founder §8 asks for district boundaries,
    streets, landmarks, player location, friends and events, with distinctive icons,
    and a selected-place panel with image, distance, time, methods, cost, opening and
    one navigation key (`docs/design/MAP.md`). The Building level may stay a list of
    floors. City and District must be drawn.
  - **P2 L36:** a bare "1" under the house icon on "Ground floor" means nothing. Use
    "Floor 1" or drop it.
  - Single size only. Shoot all four sizes.

### Put it down (`place-844x390`)

- **Passes:**
  - Item → room → nudge → confirm is the right order.
- **Send-backs:**
  - **P1 L36:** furniture is placed from a form with no view of the room. Put the
    picker as a slim edge strip over the live 3D room, with a ghost of the item where it
    will go and the arrows as on-world handles. This is the flat-edit loop the founder's
    "A home should feel personal" depends on.
  - **P1 L5:** "Nowhere yet" and "0 standing in the flat" fail contrast (about 2:1 on
    charcoal). The minimum is `--c-cream-soft` (7.8:1).
  - **P2 L36:** the room chips run off the right edge with no fade (Bedroom B is cut).
    The full-width "Put it here" bar runs across the bottom middle. Move it to the
    bottom-right action slot (CLAUDE.md §3: controls on the edges).
  - Single size only. Shoot all four sizes.

---

## 4. The Lane 25 identity family, screen by screen

| #   | P   | Owner | Send-back                                                                                                                                                                                                                                                                                                                            |
| --- | --- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| B-1 | P1  | L25   | **Only 844x390 was reshot after 19:00.** `title-`, `game-` and `phone-` at 780x360, 1180x820 and 1440x900 are from commit `7586d1f5` (18:46). They show the purple HUD, the yellow Play and the purple phone. Either the v2 kit is not applied at those sizes, or the shots are stale. Re-shoot all four sizes and say which it was. |

### Title (`title-844x390`)

- **Passes:**
  - The wordmark in the identity colours, correctly limited to the wordmark
    (DESIGN-SYSTEM `--c-identity-*`).
  - "Survive. Decide. Repeat." with the drawn underline.
  - Settings and Leaderboard as secondary tiles.
- **Send-backs:**
  - **P1 L25:** **Play** and **Create character** are the same dark outlined bar. Play
    is the one important key and takes the off-white face.
  - **P1 L25:** the right half is an empty blur. `before-title` had the raccoon there.
    Put the player's own raccoon back on the right, idling, lit like the menu (the
    founder's T-pose raccoons are preserved, never replaced). That is the game's face
    on its first screen.
  - **P3 L25:** "SETTINGS" and "LEADERBOARD" are tracked uppercase, while the rest of
    the family is sentence case. Pick one.

### Game HUD (`game-844x390`, `v2-game-844x390`)

- **Passes:**
  - A compact pill HUD on the top edge.
  - The quest pill is down to one line.
  - The hide-HUD key exists (QUALITY-BOARD).
  - Actions are bottom-right, the joystick bottom-left, and the middle is clear.
  - The HUD looks under the 10% budget at 844x390.
- **Send-backs:**
  - **P1 L25:** "With The Freeloader" shows Hello, two dimmed icon-only keys and Wind
    up. The dimmed keys have no label and no reason. Label every pair action, or hide
    the ones that are not available and say why on long-press.
  - **P2 L25:** the joystick base has a visible dot dither (also in `v2-game`). It
    reads as a rendering fault. Use a flat glass plate at the system opacity.
  - **P2 (camera owner):** the occlusion fade on the foreground table and sofa is a
    coarse stipple. It reads as noise at phone size. Fade with a smoother dither or an
    alpha ramp.
  - **P3 L25:** "Go" is now icon-only (a paper plane). On its own it does not say
    "travel". Keep the short label at 844 and up.
  - Not L25's, but the scene is the toy flat. The founder judges the HUD over it.
    Retake once the L7 interior kit lands.

### Phone (`phone-844x390`, `v2-phone-844x390`)

- **Passes:**
  - A true right side sheet over the dimmed world.
  - Sections Social / Money / Out / You.
  - The badge on Messages.
  - Time and wallet in the sheet header.
- **Send-backs:**
  - **P2 L4:** "The Short Lease" wraps to two lines in a three-up row. Use a short
    label ("Vehicles") or a two-up row for that section.
  - **P2 L4:** the sheet runs nearly full height with empty space under "You". Either
    size the sheet to its content and anchor it to the top-right, or use the space
    (today's quest, the next bill).
  - **P2 L25:** the wallet uses the ring-and-link coin (A-4).

### Story title (`story-title-844x390`)

- **Passes:**
  - The chapter card: "Chapter 1 / Mirek's Tab" plus one line of setup.
  - The NPCs are present and staged.
- **Send-backs:**
  - **P1 L8+L25:** **"Skip" is printed on top of "Tap to carry on"** at the top left
    ("Tskipto carry on"). Give Skip its own key in the top-right corner of the letterbox.
    Put "Tap to carry on" at the bottom centre of the lower bar.
  - **P1 L8:** the HUD (pills, quest "Go to The Late Shelf", joystick, Go key) shows
    through and is clipped by the letterbox bars. Fade the whole HUD out over 300 ms when
    a story beat starts, and back in when it ends.

### Story offer (`story-offer-844x390`)

- **Passes:**
  - The chapter pill and the offline pill sit in the HUD row.
  - The world stays playable.
- **Send-backs:**
  - **P1 L8:** the place label at the bottom-left is cut off the screen ("e Late
    Shelf") and sits under the joystick. Move it to the top, under the quest pill, or
    drop it.
  - **P2 L25:** the offline pill is now icon-only (wifi-off plus refresh). Say
    "Offline" in words once, then collapse.
  - **P2 (characters):** the player raccoon clips through the stall counter. The
    staging point is inside the mesh.

### Story decision (`story-decision-844x390`)

- **Passes:**
  - A dialogue box with portrait and name, bottom-left.
  - Three short choices on the right.
  - The cost chip on "Pay it".
- **Send-backs:**
  - **P1 L8:** the HUD shows under the letterbox again, clipped by the top bar.
  - **P2 L8:** the joystick ghost is visible behind the dialogue box. Hide the joystick
    during a decision.
  - **P2 L25:** three equal choices are right for a decision: none is "the one key".
    But the money choice should carry the coin chip in the one coin glyph (A-4).

### Flow frames (`flow-frames-844x390`)

- **Pass:** a useful strip for reviewers.
- **Send-back:** it shows the shop in the old purple shell. That proves the flow ran on
  the old look. Re-run the flow after Cloud C merges, or label the strip as "before".

---

## 5. What to send first

These are the ones the founder will see in the first second:

1. **A-1:** side sheets over the live world (L35 + L36).
2. **A-3:** one coherent fixture save for every shot (L36).
3. **B-1:** re-shoot Lane 25 at all four sizes (L25).
4. **Story title:** Skip on top of "Tap to carry on", and the HUD under the letterbox
   (L8 + L25).
5. **A-2:** game pictures on cards, starting with Shop and Bag (L36 + L34).
6. **A-4:** one coin glyph (L25).
7. **Map and Kerb:** drawn as a map, with a destination panel (L36), per founder §8.
8. **Put it down:** placement over the live room (L36).
