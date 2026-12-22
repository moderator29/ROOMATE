# Player journeys and where things live

Design lane, 22 December 2026. How a player moves through ROOMATE, where each journey is weak today, and the one navigation every screen hangs from. The look these screens are built in is `docs/design/SYSTEM.md`. Pictures of today's screens: `docs/screens/t22-design/before/` and `docs/screens/t22-design/remap/`.

## 1. Five places

Today the home screen has ten bottom tabs at 390 px wide (two of them cut to "The ..." and one to "Frie...") plus three rows above them, and two different profile screens. Ten is a list, not a navigation. From now on the game has **five places**, each one word, each with an icon over its word in the bottom bar (a side rail from 1000 px wide):

| Place      | What the player comes for                                  | What moves in (today's screens)                                                                                         |
| ---------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Flat**   | play; what today holds: the hour, rent, how the raccoon is | Home, Life (how you are, what tonight costs), the day bar, Play                                                         |
| **Me**     | who I am and what I own                                    | The Den and Profile (merged: one screen), Wardrobe, Bag (things), Stats, Badges, Create character (as "Change my look") |
| **City**   | where to go and what is on                                 | Map, Events, Work, Shop (as places on the map, and a list beside it)                                                    |
| **Wallet** | money in, money out                                        | The Jar, Send, Ask, The Stash, The Trail, Papers                                                                        |
| **Mates**  | the people                                                 | Friends (flatmates and players), Ranks, Play together, invites                                                          |

Settings and Help are not places. They are one gear at the top right of every place and of the phone, and in the pause sheet during play.

Rules:

- **Five, never six.** The kit's `Tabs` refuses a sixth item. A new feature goes inside the place it belongs to.
- **One word each, six letters or fewer**, so five fit at 360 px without scrolling or cutting.
- **A place opens on its most used thing**, not on a menu of its parts. Me opens on the raccoon on his stage; Wallet opens on the balance and what is owed; City opens on the map.
- **Inside a place, sections are `Tabs`** (five at most) or a `List`. Never a grid of tiles that are only links.
- **During play none of this is on screen.** The HUD (session A's HUD lane) has its own compact controls, and one key: the raccoon's phone. The phone's home screen is the five places (`docs/team/places-sheet-contract.md`). There is no second menu.
- **Messages and Notices live inside Mates**, as its first two sections; Nosy sits beside the gear. Mates never opens on an empty state: with nothing unread it opens on the flatmates you live with.

## 2. Names promise what opens

- A label is the name of the screen it opens, and that word is the screen's title. "Badges" does not open from a row called "Profile".
- A screen is named for what is on it today, not for what it may hold one day. A ladder with only the player on it is "My week", not "Leaderboard"; three computer flatmates are "Flatmates", and "Friends" appears when another player can be added.
- One thing has one name everywhere: the level is drawn one way (commerce owns its look), coins are always `Price`, the flat is always "the flat".
- **Den and Profile become one screen, "Me".** Top: the raccoon on the stage, name and handle, level. Then tabs: Look (wardrobe and change my look), Things (bag), Story (badges, stats, mileposts), Account (handle, sign-in, the line about you). The route `profile` goes; `den` becomes `me`.

## 3. Journey: first open to first night in the flat

| Step            | What the player sees today                                                    | What is wrong                                                             | What it becomes                                                                                                                                      |
| --------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open the link   | The landing page, then a dark title with a train and a line of the motto      | Two looks; the title shows no raccoon for seconds                         | Daylight loading with the mark and a real progress bar that names what is loading; the cast already on screen, as the landing hero has them          |
| Title           | Play, and three rows under it                                                 | The one action is a small grey key                                        | One gold key, "Play", over the flat with the cast in it; sign in is a quiet key                                                                      |
| Sign in or skip | A dark card of fields                                                         | Reads as a web form                                                       | A sheet on daylight: one field at a time, the raccoon beside it; "Play without an account" is always there                                           |
| Make a raccoon  | A dark panel: an empty strip, a name field, two grids of tiny icons, steppers | No raccoon on first paint; nothing is big; every choice is a form control | The raccoon large on his stage, turning to a drag; under him one row of choices at a time (Who, Name, Look), each a tap; the gold key says "Move in" |
| Move in         | A cut to the flat                                                             | No handover; the camera is just there                                     | The stage's raccoon walks off as the flat arrives behind him (the controls lane owns the camera move); a first line from a flatmate                  |
| First minute    | A HUD with everything on                                                      | Nothing says what to do first                                             | One prompt beside one object (the fridge, the bed), then the day bar ticks; the first chore pays and the earned moment plays                         |
| First night     | Sleep, then the next day                                                      | The day's end is not marked                                               | The day bar reaches night, the raccoon sleeps (motion lane), a short "Day 1" card: coins earned, rent in six days                                    |

Weak transitions to fix: title to creation (no shared element today: the raccoon should carry across), creation to flat (a cut), any wait with no words on it.

## 4. Journey: buying a thing and wearing it

Avenue or City, then a shop, a thing, the till, the wardrobe.

- **Find it:** the shop is a place on the map and a door on the street. Both open the same shop screen.
- **Look at it:** a card per thing with its real picture (`Thumb`) or, for clothes, the player's own raccoon wearing it on the stage (`RaccoonStage worn={[...]}`). The price is always in full.
- **Buy:** one gold key, "Buy". If the wallet is short the price is red before the press and the key says what is missing. The server decides; the key waits (`loading`) until it answers.
- **It worked:** the earned moment (`Earned kind="purchase"`) with the thing in it and one key: "Wear it" for clothes, "Put it in the flat" for furniture.
- **It failed:** a toast that says so plainly and that nothing was spent, with "Try again".
- **Wear it:** the wardrobe opens on the stage with the thing already on. Back returns to the shop, not to the top.
- **Later:** the thing is in Me, Things; the spend is in Wallet, The Trail. Both survive a reload (commerce and backend lanes).

Dead ends today: a wardrobe that says "Wearing 0" with no way to a shop from it; a shop whose plus key once promised coins. Every empty state gets the one action that fills it.

## 5. Journey: going outside

- **Leave:** the front door is an object with one prompt. No menu is needed to go out.
- **The street:** the HUD shows only what the street needs; the map key shows where the player is and what is open now.
- **Pick somewhere:** City, the map. A place's sheet says what it is, whether it is open, how far, and what it costs to get there. One gold key: "Go".
- **Travel:** a short transition that shows the trip (walk, bus, ride), never a blank screen; the day bar moves by the time it took.
- **Arrive:** at the door of the place, facing it.
- **Come home:** "Home" is always the first row of the map's list.

Weak today: the map is a list over a drawing; events list three places with a key that says "See the night" (name it for what it does: "Go tonight").

## 6. Journey: coming back the next day

- **Open:** straight to the Flat place, not to the title. The raccoon is where he was left; the day bar says what hour it is there.
- **What happened:** one card, not a feed: rent is closer, what a flatmate did, the streak. The streak counts up with the earned moment if it grew.
- **What to do:** one suggested thing, with its reward.
- **If the session ended** (ten idle days): the welcome sheet with the raccoon already on it and one field.

## 7. What each journey needs from another lane

| Need                                                                                                | Lane           |
| --------------------------------------------------------------------------------------------------- | -------------- |
| The places sheet opened from the HUD, and the pause sheet                                           | session A, HUD |
| The camera move from the creation stage into the flat                                               | controls       |
| The raccoon's walk-off and the first-day sleep                                                      | motion         |
| Purchases, wallet, the level's one drawing, renaming "Leaderboard" and "Friends" for what they hold | commerce       |
| A reload keeps the raccoon, his outfit and the day                                                  | backend        |
