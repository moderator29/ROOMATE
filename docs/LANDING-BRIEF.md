# The landing page: creative direction and plan (Lane 6, 16 December 2026)

The founder's brief is the first pasted document in
`docs/refs/chat-prompts/2026-12-16-landing-and-city-transformation.md`. His
words to this lane the same day win where they differ (the FAQ he first
dropped is back, at the coordinator's word later that day), a clean
Privacy Policy and Terms of Service, a **detailed How to Play guide**, docs a
bit detailed but not long, and the whole thing **clean, sharp, futuristic and
lovely**, with more motion ideas than the brief lists.

## 1. What exists today (the audit)

| Area           | Where                                                                                            | What it is                                                                                                                   | What we do with it                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| First screen   | `welcome/FrontDoor.tsx`, `welcome/TitleScene.tsx`                                                | The game's title: a live seafront at golden hour with three real raccoons, intro captions, "tap to start", a landscape menu. | Kept. It is the game's own title and stays the first screen of the game. The landing sits in front of it for web visitors. |
| Routing        | `state/router.ts`, `app/Router.tsx`                                                              | A hash router (`#home`, `#play`, ...) mounted at `/`.                                                                        | Kept. The site decides on the _path_ before the hash router mounts.                                                        |
| Wordmark       | `ui/Wordmark.tsx`, `public/brand/*.svg`                                                          | Rounded gold caps with an ink outline and a carved wood banner.                                                              | Replaced across the brand by a refined mark (section 3).                                                                   |
| Fonts          | `styles/fonts.css`                                                                               | Baloo 2 (display), Nunito (text), system face (v2 body).                                                                     | The site adds one display face and one text face (section 4). The game keeps its own.                                      |
| Tokens         | `styles/tokens.css`, `styles/identity.css`                                                       | Neutral charcoal interface, identity night violet and identity gold for the logo and loading only, earned gold for money.    | The site is a brand surface, so it is drawn in the identity colours. New `--site-*` tokens live in `identity.css`.         |
| Accounts       | `auth/session.ts`, `auth/AccountCard.tsx`                                                        | Supabase email and password: sign up, sign in, reset, confirm. Guests play without an account.                               | Reused as is. Sign in and Create account on the landing open the real card.                                                |
| Characters     | `packages/content/src/characters.ts`, `public/assets/raccoon/*.glb`, `public/assets/portraits/*` | 22 approved raccoons, 0.3 to 0.6 MB each, idle and gesture clips, rendered portraits.                                        | The showcase uses the real GLBs and clips; portraits are the instant still and the fallback.                               |
| Docs and legal | none player-facing                                                                               | `screens/help/HelpScreen.tsx` is in-game help and support tickets.                                                           | New pages: How to Play, Privacy, Terms, Community Rules. Support routes to the real in-game help.                          |

## 2. The idea: the front door to a city that is already up

ROOMATE's landing is **one evening in the city, told as a short film you
scroll**. It opens at dusk on a real street from the game with our raccoons on
it and the windows coming on; it ends at night with the lights in the flats
going out one by one over the footer. Each section is a scene, not a card
grid. The crown is the through-line: it draws itself in the first second,
catches light when something important happens, and becomes the curtain the
player passes through into the game.

**The tone.** Premium chrome, funny words. The interface is sharp and quiet
(hairlines, numbered chapters, a mono caption face, generous dark space, one
gold key); the copy and the raccoons supply the chaos. "Slow is smooth.
Smooth is fast." is in the motion, said once in words near the end.

**Headline.** _A whole city of roommate problems._ Chosen from the founder's
four directions because it says the genre (life sim), the scale (a city) and
the joke (roommates) in six words, and it reads anywhere in the world.

## 3. The mark

- **The crown**: three peaks, the middle one tallest with a round jewel, a
  band with a notch cut under the jewel. Drawn on a 24-unit grid so it holds
  at 16 px. Not a stock crown: the notch is the "roommate" one, the gap
  where somebody took the last slice.
- **The wordmark**: ROOMATE in heavy geometric caps, tight tracking, drawn as
  paths (never live text, so it is the same on every device). The crown sits
  on the first O, tilted two degrees: the Boss wearing it a bit too proudly.
- **Versions**: full (crown on wordmark), compact (crown and RMT monogram in
  a rounded square, the app icon), crown alone (favicon, loader), mono light,
  mono dark. One SVG source per version in `public/brand/`.
- **Motion**: the crown strokes on, fills, and a single light pass runs across
  the gold. On hover the light pass runs once more. It never spins or loops.

## 4. Type

Compared Sora, Manrope, Geist, Plus Jakarta Sans, Inter Tight, Space Grotesk
and Outfit on one specimen sheet (`docs/screens/landing/type-specimen.png`).
All are SIL Open Font License 1.1, self-hosted, latin subset, variable
weight.

- **Display: Sora.** The widest, most engineered capitals of the set; it
  reads futuristic without going cold, and its round O carries the crown.
- **Text: Manrope.** Calm, very readable at 14 to 17 px, smaller than the
  others for the range it covers.
- **Captions: Sora at 14 px, tracked caps** for chapter labels and
  numbers, instead of a third family.

## 5. Page map

`/` is the landing for a browser visitor. The installed app (`display-mode:
standalone`), any `#route`, and any dev query go straight to the game, so no
existing link or test changes meaning. `/play` is the game's own address.

| Path       | Page                                       |
| ---------- | ------------------------------------------ |
| `/`        | The landing (sections below)               |
| `/guide`   | How to Play: the detailed guide            |
| `/privacy` | Privacy Policy (marked for legal review)   |
| `/terms`   | Terms of Service (marked for legal review) |
| `/rules`   | Community Rules                            |
| `/faq`     | Questions and answers                      |
| `/play`    | The game                                   |

Landing sections, in scroll order:

1. **Hero.** Live street at dusk (lazy 3D, real raccoons, a passing car, lit
   windows); headline; Play now (gold), Create account, Sign in. Returning
   players see Continue as the gold key.
2. **Ticker.** A slow ribbon of real comedy lines from the game.
3. **The raccoons.** A stage with one raccoon at a time on a turntable, the
   rest on a rail of portraits; pick one and they react with their own clip.
   Name, line, personality.
4. **The world.** Five chapters pinned as you scroll: the flat, the street,
   the market, the airport, the coast. Real game frames with clip reveals and
   depth parallax.
5. **The map.** The districts on a stylised plan; tap a district for a
   preview. Labelled as a look at the map, not navigation.
6. **How it plays.** Four beats, each tagged Live or Coming, never pretending.
7. **Together.** Households, friends, chat, what multiplayer really is today.
8. **Final call.** "Your room is ready." The crown curtain into the game.
9. **Footer.** Lights going out in the skyline as you arrive.

## 6. Motion language

Built on the identity tokens (`--motion-*`, `--ease-*`), with three site
curves added in `identity.css`. Every effect has a reason, nothing loops
forever except the living scene, and `prefers-reduced-motion` turns every
reveal into a plain fade or nothing.

From the brief: crown reveal, wordmark appearance, city fade-up, characters
entering, headline timing, the gold key's one attention cue, section entrances,
parallax, image reveals, hover and press states, loading and account entry.

Added by this lane:

1. **The city keeps your time.** The hero's light follows the visitor's own
   hour: morning, day, dusk or night.
2. **Rent meter.** A thin gold line in the navigation fills as you scroll.
3. **Chapter counters.** Section numbers tick from 00 to their own number as
   they arrive.
4. **Caption decode.** Small tracked labels resolve letter by letter, once.
5. **Magnetic gold key** on desktop: Play now leans a few pixels toward the
   pointer.
6. **Light pass on hover** over the crown and the gold key.
7. **Look at me.** In the showcase the chosen raccoon turns toward the pointer
   on desktop.
8. **Crown curtain.** Play now grows into a full-screen night veil with the
   crown in the middle, which is the game's boot screen: no white flash, no
   jump.
9. **Lights out.** Windows in the footer skyline switch off one by one.
10. **Ticker pause** under the pointer or focus, so a line can be read.

## 7. Performance and access

- The landing is its own chunk; it never loads the game's screens or the
  311 KB content chunk for its first paint. three.js and the GLBs load after
  the first paint, only when WebGL 2 is there and the section is near.
- Every 3D moment has a still (webp) under it, so the page is whole with no
  WebGL, on a slow phone, or with reduced motion.
- First load target: the landing's first screen under 1.5 MB with the hero
  scene, well inside the 8 MB budget.
- Keyboard: every control reachable, visible focus, skip link. Text contrast
  4.5:1 or better. Touch targets 44 px.
- Works in portrait on a phone (decision, 16 Dec): the landing scrolls and
  reflows; only the game asks to be turned.

## 8. Legal

Written from what the code actually does (accounts, saves, multiplayer,
chat, support tickets, the AI helper, local storage). Each page says
"Draft for legal review" at the top until a lawyer signs it off. No invented
addresses, company numbers, compliance claims or social accounts.

## 9. Slices

1. Brief, decisions, routing, brand mark and tokens, fonts, hero with still.
2. Live hero scene (lazy 3D, real raccoons, time of day).
3. Raccoon showcase.
4. World chapters and the map.
5. How it plays, Together, final call, footer.
6. Account entry polish and the crown curtain into the game.
7. How to Play guide.
8. Privacy, Terms, Community Rules.
9. Performance, accessibility, four-size screenshots, re-audit.

## 10. Where it stands

Built and committed on `landing-16dec`: the mark and crown line, the framed
night-street hero (live raccoons, rim light, contact shadow, a looping star,
a passing car, still fallback), the slim navigation and side sheet, and every
landing section (ticker, season, the game, world explorer with status
badges, characters panel, gameplay clips, six pillars, what's coming, news,
FAQ block, community, final call, footer). Reading pages: How to Play, FAQ,
Community Rules, Privacy, Terms, sharing one scene header, a contents rail
and a read-next footer.

## Next

Done: collections page; e2e game specs at `/play`; tablet stills; the hero's
next-gen pass; every arrow on the site replaced by a plain chevron, with a
guard test (`site/noArrows.test.ts`).

Committed but not yet seen in a still (WIP commit after 2c261037): the
background brightness fix (higher exposure, a night fill on every tier,
lighter vignette, tilt-shift cut to the far street, a second car and a
second walker, a warm ground bounce under the star, the city fading up from
dark), the short-screen camera tipped down to drop the canopy, and the
character rail sliding in. Shoot 1440, 844 and 390 first and tune from there.

1. Verify the background fix above against image 1 (bright, sharp, alive).
   Done in code, waiting for stills: the early access list (`packages/waitlist`,
   `api/waitlist.ts`, migration file only; needs `RESEND_API_KEY` and
   `WAITLIST_FROM`), "Move in as" on a playable raccoon's card (saved with
   lane 7's `auth/pendingRaccoon.ts`, carried by sign-up), the city sound key
   in the top bar (off until pressed), and the Film 4 slot (`heroLoop.ts`:
   fill in the three files and the loop replaces the live street).

2. Restyle the account card to the website brand, once lane 7's new card
   is merged (restyling the old one would only conflict with it).
3. Refresh the fallback stills (`/media/hero-still*`) from the new framing.
4. Check the sound key and "Move in as" at 844x390 and 780x360.
5. Rerun the hardening and pixel-ratio e2e tests on a quiet machine, then
   a fresh re-audit.
6. Legal review of Privacy, Terms and Community Rules before launch.
