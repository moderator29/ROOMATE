# Lane: landing (t23-landing)

**Not for main until every section is 8.** And for main the hero has to move: the loop (4 to 6 seconds, same locked camera, whole frames, no sound) stays on the list. For the base it counts without it.

**If the page ever ships before the game, "Hold your phone however you like" comes out of the News.** Both go live from the same branch, and the story is only true with the game.

The rendered props the page is waiting for, and the list of what is still drawn flat, are in `landing-props.md`.

Owns `apps/client/src/site/**`. Built on the base at 394e5da2. The media lane keeps `media/landingPictures.ts`, `media/pictureRecord.json` and its test; the coordinator lent them to this lane once, for the new hero.

## Launch check: the News must be true on the day the page goes live

The page announces only what a player can already use. Each line is ticked by somebody playing the live site that day, not by reading code. "In the code" below compares `main` at 446bf559e (17 December) with this branch; nobody in this lane has looked at the live site or played these four.

| Story on the page                | True only if, on the live site                                                                    | In the code today                                                                                                                                                                                                                                            | Ticked |
| -------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| Hold your phone however you like | The game starts and plays upright, nothing asks for or locks a turn, and sideways still plays     | **Not true on `main`**: its manifest says landscape, `app/orientationLock.ts` locks it and `RotateCard.tsx` is there. This branch's manifest says any. Must ship first                                                                                       | [ ]    |
| Sleet comes to the city          | A sleet day comes round in normal play, with rain and snow falling together and wet, grey streets | Sleet is in the code on both; how often a player meets it was not checked                                                                                                                                                                                    | [ ]    |
| Seats at raccoon knee height     | On a train and on a plane, a seated raccoon has both feet on the floor                            | Planes: tested, every body in the cast, hips on the cushion and soles on the floor (`seatFit.test.ts`, 135 checks pass). Trains: the same cushion height and the same fitted clips, but no test of the bench itself. The story was reworded to say only that | [ ]    |
| The Boss Lady moves in           | She lives in Flat 3B in a new save, with her clipboard and her whistle                            | She is one of the four flatmates on both, and both things are drawn on her                                                                                                                                                                                   | [ ]    |

- [ ] The 07:30 picture shows Loft 3B. It may go live only when Loft 3B is the home a player walks into, because the page says: "This is your flat." The three things to tap are `FLAT_SPOTS` in `media/landingPictures.ts`, and their jokes are in `copy/`: change both if the picture shows other things.

**"Come back tomorrow" names no coins.** The six amounts come back when streak prizes reach the purse the player spends and the browser can read that they do. Until then the page does not say that a day is counted either: `keep_streak_day` does both, it is not live, and it pays the old account wallet.

The page's other money, each traced to the code that pays it on the player's device today (22 December): 320 in the pocket (`PURSE.start`), 250 in the jar, rent of 1,200 every seven days and 180 more when late (`ECONOMY`), 15 to 30 a chore into the jar and two paid laptop jobs a day, also into the jar (`packages/sim/src/economy/household.ts`). There is no other prize or gift on the page.

A story that is not true that day comes off the page (`copy/story.ts`), or waits. The dates are the days the work was done; if it reaches players later, the date must change to that day. "This week" drops off by itself after seven days.

**The guide's lines about coins** (`copy/docs.ts`, `copy/help.ts`: chores, the jar, goals, gifts) are to be traced to the code that pays them before main, as the landing's were.

## Length (22 December, 390x844)

24,444 px became 14,417: 29 screens to 17. The calendar tears itself in one screen instead of being scrolled through; the clips came off and went back on the same day, because the founder wants more of the game seen moving; the rota keeps four hours; a phone's stairwell stops at three floors, and a desk's still has four; the box under the hero is a desk's only.

On a phone held upright a section no longer leaves a clock bar's height of blank floor at its foot. `landing.spec.ts` holds instead that whatever a section opens on is clear of the bar, and so is the foot of the page.

## The page, scored on the brief's eight lines (22 December, 390x844 and 1440x900)

Lines: 1 first glance, 2 density, 3 materials, 4 alive, 5 motion, 6 interface, 7 only ROOMATE, 8 beside our best.
Scored by the lane from stills; motion is judged from the code and stepped frames, not from a phone. The lowest line is the score.

| Hour  | Section                   | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   | Score | What holds it down                                                                                        |
| ----- | ------------------------- | --- | --- | --- | --- | --- | --- | --- | --- | ----- | --------------------------------------------------------------------------------------------------------- |
| 07:00 | Hero                      | 9   | 8   | 8   | 6   | 8   | 8   | 9   | 9   | 6     | Life: seven flakes and a glance of parallax. The coordinator counts it as 8 for the base, before the loop |
| 07:30 | The flat                  | 8   | 7   | 7   | 7   | 8   | 8   | 8   | 7   | 7     | The room behind the glass is the old flat; the Bill-Payer's chair arm is flat grey                        |
| 08:30 | The flatmates             | 8   | 6   | 7   | 6   | 8   | 7   | 7   | 7   | 6     | A cut-out on empty snow; on a phone the keys and the words drift apart                                    |
| 10:00 | A day, in theory (before) | 5   | 3   | 3   | 4   | 7   | 7   | 5   | 4   | **3** | Said "the rota on the fridge" and showed a list: no fridge, no rota                                       |
| 10:00 | A day, in theory (now)    | 8   | 8   | 7   | 8   | 8   | 8   | 9   | 7   | 7     | The arm is still a drawing; the real one is ordered                                                       |
| 12:00 | The city                  | 8   | 8   | 7   | 6   | 7   | 6   | 8   | 7   | 6     | The second gold key is gone; the island is cut by the phone's edge                                        |
| 15:00 | Things that happen        | 7   | 6   | 6   | 7   | 7   | 7   | 6   | 5   | 5     | Older, greyer clips; the phone crop loses the joke                                                        |
| 18:00 | Rent day (before)         | 7   | 5   | 5   | 6   | 8   | 6   | 8   | 6   | 5     | Tiny cast on flat orange; "coins each" floats loose                                                       |
| 18:00 | Rent day (now)            | 9   | 8   | 7   | 8   | 9   | 8   | 9   | 8   | 7     | The jar, table and wall are drawn, and the cast were lit for another room: both ordered                   |
| 20:00 | What is coming            | 8   | 7   | 8   | 6   | 7   | 8   | 8   | 7   | 6     | Ten equal windows; nobody moves in them until tapped                                                      |
| 21:00 | Tomorrow                  | 8   | 7   | 7   | 7   | 9   | 8   | 9   | 8   | 7     | One of the strong ones                                                                                    |
| 22:00 | News (before)             | 6   | 5   | 6   | 4   | 6   | 7   | 5   | 5   | 4     | A plain list beside a picture of phones on the re-shoot list                                              |
| 22:00 | News, upright             | 8   | 8   | 8   | 8   | 8   | 8   | 8   | 8   | 8     | Weakest: first glance, the darkest part of the page; it is long                                           |
| 22:00 | News, wide (rebuilt)      | 8   | 8   | 7   | 8   | 8   | 8   | 9   | 8   | 7     | Drawn things are smoother and plainer than the fridge's; the stairs' concrete is one flat grey            |
| 23:30 | Early access              | 7   | 5   | 7   | 5   | 7   | 7   | 8   | 7   | 5     | Good idea, bare plate; four flat discs for bells                                                          |
| 03:00 | Questions                 | 8   | 6   | 7   | 5   | 7   | 7   | 7   | 7   | 5     | One pose, much empty dark                                                                                 |
| 07:00 | Move in                   | 9   | 7   | 8   | 6   | 8   | 8   | 9   | 8   | 6     | The same still as the top, so it waits for the same frame                                                 |

## The page as one day of one flat (plan, 22 December, for the 8.5)

One thread: the shopping. He ate the breakfast, so he is sent for more, and it goes round the whole house before it gets home.

| Hour     | Scene                                                      | What moves                                                 | What a touch does                               | The joke                                                       | What it leaves behind                    | Footage, and is its place in the base                                                            |
| -------- | ---------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 07:00    | Hero                                                       | Flakes, a glance; later a loop                             | Scrolls on                                      | He is sent out with the box still in his paw                   | The empty box                            | Here. Base                                                                                       |
| 07:30    | The flat                                                   | The four at breakfast, steam, the light crossing the floor | Three spots answer                              | Four bowls, one breakfast                                      | The shopping list on the fridge          | To film: today's flat. Base                                                                      |
| 08:30    | The Landlord's file                                        | His paw turns the page; each photo breathes                | Pull a flatmate's card out; he stamps it        | He keeps notes on everyone, and they are all correct           | Your own card, blank                     | Portraits of the game's cast. Base. Replaces "The flatmates"                                     |
| 10:00    | The fridge                                                 | As now                                                     | Notes lift, the arm steals                      | The rota is a work of fiction                                  | The list again, with "eggs" underlined   | As now. Base                                                                                     |
| 11:00    | **The race**                                               | He walks home along Market Row with the shopping           | Hold to hurry: it all flies. Let go: he arrives | The one who hurries is overtaken by the Boss Lady, who is not  | One box of eggs on the Landlord's step   | To film: Market Row and Number 14's door. Base. The dropping is acted; the game has no such rule |
| 12:00    | The city                                                   | As now                                                     | Pick a place                                    |                                                                | A coffee cup, for later                  | As now. Base                                                                                     |
| 13:00    | The drive                                                  | The street goes by the glass                               | Drag to steer the view                          | Four in the car, none of them has the map                      | The car, parked badly                    | To film. Lead says not in the base: off the page                                                 |
| 14:00    | The cafe                                                   | Steam, the queue                                           | Tap the counter                                 | One coffee, four spoons                                        | The bill, to the flat                    | To film from t23-areas. Off the page                                                             |
| 15:00    | The wind up                                                | Two of them in the hall                                    | Tap: "Look behind you. No reason."              | There was a reason                                             | Somebody's shoe in the fridge            | To film: the flat's "Wind up". Base                                                              |
| 16:30    | Cooking                                                    | The pan, the smoke                                         | Hold to stir, slowly                            | Fast stirring is redecorating                                  | One burnt pan                            | To film from t23-games2. Off the page                                                            |
| 18:00    | Rent day                                                   | As built                                                   | Ask each one                                    | It is always you                                               | An empty jar                             | Built; props and light to film. Base                                                             |
| 20:00    | Market Row at night                                        | The lamps come on one by one, windows after them           | Tap a window: who is up                         | The Landlord's window is the last one lit, and he has the eggs | The light under his door                 | To film. Base                                                                                    |
| 21:00 on | Coming, Tomorrow, News, Early access, Questions, Your turn | As now, then the night scene                               | As now                                          |                                                                | The eggs come back at 03:00, in the bowl | The last one on the evening picture, to film                                                     |

Between scenes: the thing one leaves behind is what crosses into the next, once, eased. With less motion it is simply there.

Weight: a scene's footage is fetched when it is one screen away and let go when it is two away; its poster is the only thing before that. Nothing is added to the first load. Budget: 900 KB a scene upright, 1.5 MB wide.

## Plan

- [x] Audit, whole page, two sizes
- [x] 10:00 rebuilt: the fridge
- [x] Hero ready to hold the new still, swapped by time of day
- [x] 22:00 news: the stairwell, upright and wide
- [x] Hero: the headline tells the story, the line stands in the sky with it, Sign in and Menu on ink
- [x] 18:00 rebuilt: the kitchen table, the bill, the jar and four who duck. Its number no longer shifts the layout
- [ ] Swap the drawn arm for the real one (`RaccoonArm.tsx` alone) and judge the pair
- [ ] The 5s: early access and questions, as one night scene
- [ ] Then the 6s: flatmates, city (one gold key), what is coming

## Decisions

- **The section is the fridge.** The copy already said the rota was on one. Page art only, so the picture rules cannot be broken; no food cut-outs from the shop are placed on the drawn shelves, because that would be compositing.
- **Notes instead of "In practice".** Each flatmate the game houses in 3B signs their own; a test holds the four names to `FLATMATES`.
- **The bottom door opens** because the game's does: "Open the fridge. Stare. Close it." is a real action, and a test holds the page to it.
- **The hero's snow is gone,** and with it the drawn flakes, the finger trail, the hop-in and the landlord on rent day: each was drawn or placed on the photograph. The rent line stays, under it.
- **News has no pictures.** Three of its four were on the re-shoot list. Each story has a drawn thing on its landing instead.
- **"Go there" became "Find it in the game"**: the key opens the game, not the place.
- **No gold in the fridge section** but the crown: the figures are ink, ringed in orange.
- **Not the chaos curve.** `motion.test.ts` keeps it to named comedy files, so the overshoot is written in the keyframes instead.
- "Earn something." became "Earn money." so it can be crossed out in one stroke at 360 px.

- **The line is above the headline, not on the road.** The low sun lights the road, and it is worth more than one line of small type. Above, not below, because the skyline's windows light up at night.
- **Sign in and Menu stand on the dock's ink** over the picture, at every size and hour. The gradient that used to be laid over the photograph behind them is gone.
- **The dock never changes size.** The greeting and Play swap in one slot.
- **News on a desk is a building,** four floors each as wide as the page. Upright it stays as it was, with a heavier rail.

- **What moves by itself at 10:00:** every note stirs in the draught, one weak magnet slips and springs back, and light flickers behind a door nobody shut. All off with reduced motion.

## The new hero still: what the page needs of it

One whole frame per light, nothing drawn on it. The words stand in the sky, Play alone on the road, so no calm road is needed. Camera, cast and box locked across the four lights. Per cent of the picture, from its top left; grey is 0 to 255.

|                                      | Upright 1:2, 1200x2400    | Wide 16:9, 2880x1620   |
| ------------------------------------ | ------------------------- | ---------------------- |
| Sky behind the line (4.5 to 1)       | x 22 to 78, y 11 to 34    | x 37 to 66, y 7 to 23  |
| Sky behind the headline (3 to 1)     | x 9 to 91, y 16 to 44     | x 35 to 68, y 10 to 40 |
| Ear tops no higher than              | y 44.5                    | y 39                   |
| Faces, hands and the box, all inside | x 7 to 93, y 45 to 66     | x 31 to 89, y 39 to 78 |
| Really covered: Play                 | y 77 to 92, nearly full   | x 4 to 30, y 78 to 97  |
| Really covered: the dock             | y 87 to 98.5, nearly full | x 51 to 98, y 81 to 99 |

- **Morning and afternoon** are written over in ink: nothing darker than grey 129 behind the line, or about 100 behind the headline.
- **Evening and night** are written over in snow: nothing lighter than grey 113 behind the line, or about 143 behind the headline. No lit window, lamp or moon behind the line.
- **A sky between grey 114 and 128 fails with either type.** At dusk keep the glow low, under the line's sky.
- `landing/heroContrast.test.ts` reads every pixel of both areas, in each light's own type. The morning on the page passes at all six sizes it is kept in, and nothing is excused.
- **Night is not proven.** The type was seen to turn light over two old game frames standing in for a night hero; no real one exists.
- The layout never assumes spilled cereal, a bowl or footprints in the still.
- `HERO_LIGHTS` in `media/landingPictures.ts` holds the lights, each in three widths a shape. **A retake is a change of files only** (`hero-morning-tall-{640,828,1200}.webp`, `hero-morning-wide-{1280,1920,2880}.webp`) as long as the four stand where they do; if they move, `HERO_SPOTS` moves with them.
- The preload in `index.html` asks for the one size this screen will draw, and `heroPreload.test.ts` runs that script to hold it to the page. It must ask for the visitor's own light when there is more than one.
- How the picture was made is media's page, `docs/design/HERO-STILLS.md` on d21-media, and `pictureRecord.json`. It is staged, so nothing on the site calls it a screenshot or footage (`copy/pictureWords.test.ts`).
- The headline's claim is the game's own: flatmates raid the fridge (`raid`), and "Your pasta is gone. The lid is still warm." is an event (`leftovers-gone`). The mouthful, the bowl and the prints are set pieces and are not promised anywhere.
- An hour with no frame shows the morning and is greeted as morning, so the words never name a light the picture has not got.

## Picture requests

**The Freeloader's real arm (option A, ruled 22 December).** Page art on the drawn fridge; never captioned as a game scene. 1200x700 canvas, pot lid at x 150 to 450 and y 290, foot at y 515; the arm enters from the right. GRIP first. Wording for `pictureRecord.json`: "The Freeloader's arm, rendered by the game's own model and cut out along its outline, used as page art on the drawn fridge. Not a scene from the game. Nothing painted on it; proportions kept."

No longer used by the page: `landing/hero-*-empty`, `landing/hero-*-cast`, `landing/news-bosslady`, `landing/news-upright`, `landing/news-upright-tall`, and the fields `HERO_SCENE`, `HERO_CAST` and `CAST_PIECES`. They are media's to remove.

## Honest state

- Not felt on a phone; no frame rate claimed.
- News type against the wall behind it, worst pixel: 6.10 at 360x740, 5.78 at 390x844, 8.81 at 844x390, 8.39 at 820x1180, 4.84 at 1180x820, 5.20 at 1440x900, 5.96 at 1920x1080. Three of the sizes are held by `landing.spec.ts`.
- Layout shift over one scroll of the page, asking one flatmate for the rent on the way: 0.000 at 390x844, 360x740, 844x390, 820x1180, 1180x820 and 1440x900. The same script on the commit before gives 0.015 to 0.071 on the phones and tablets, from Rent day's old number.
- "Play opens the game" was run under the render lock on f32d1c50d and passes, with the other 19 landing tests, typecheck, lint, the build and 525 site and tool tests.
- First load before any scrolling, compressed, production build, against the base at 6e21bb95 measured the same way: 390x844 758 KB (was 1,036), 360x740 705 (1,036), 1440x900 855 (1,316), 1440x900 at pixel ratio 2 962 (1,316). Upright fetches one upright hero and no wide one. The flat's two pictures, off screen, are 231 KB of it upright: the next thing to take out.
- The change from one light to the next was proved with a stand-in second frame in a private run, because there is only one real frame today. That stand-in is not in the branch.
- `heroPreload.test.ts` was changed to match the one picture the hero now asks for.
- The page is taller than on the base: 24,420 px at 390 wide, about 3,400 px more, most of it the news and the fridge.

## The eight views of the live page

`npx tsx tools/stills/live-shots.ts <address> <folder>` makes all sixteen pictures (390x844 and 1440x900, pixel ratio 2) in about three minutes, each as a new visitor. `--only race-drop,fridge` makes some of them. A view that never comes is named, and the command fails.

All are at `/`. "To the top" means the section's top edge at the top of the screen.

| File              | Reach it                          | Press, and wait                                                                                                | Must be in it                                                                                     |
| ----------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `hero`            | The top of the page               | Nothing, 3.5 s                                                                                                 | The headline, all four of them, the spilled cereal, the gold Play ROOMATE                         |
| `file-freeloader` | `#s-characters` to the top        | Nothing, 2.6 s: the stamp is down and he has looked up                                                         | The Freeloader's page, LATE, the Landlord's face                                                  |
| `file-empty-page` | `#s-characters` to the top        | The right arrow seven times, then 2 s                                                                          | "Nobody yet", "I leave the hall light on.", the Landlord nearly kind                              |
| `fridge`          | Its handle 27% down (16% desktop) | Open the fridge, then 1.4 s. Later the pot is taken                                                            | "Mine" on the Boss Lady's shelf, "Yours" still there, the floor                                   |
| `race-drop`       | `#s-race` to the top              | Hold "Hold to hurry" about 2 s, until he slips, then 0.4 s                                                     | Him off his feet, the eggs, milk, bread and cereal in the air                                     |
| `race-home`       | `#s-race` to the top              | Nothing. He walks for 14 s, then 2.6 s                                                                         | "Slow is smooth. Smooth is fast.", all the shopping, the Boss Lady at the door                    |
| `city-map`        | `#s-world` to the top             | Nothing, 4 s                                                                                                   | The whole snow model with its signs, and Fairlight Square                                         |
| `rent-landlord`   | `#s-together` to the top          | Tap the Freeloader, the Boss, the Bill-Payer and the Boss Lady, a second apart. The Landlord is up 2.3 s later | "So it is you. It is always you.", four pairs of eyes behind the table, 1200, the Landlord's hand |
