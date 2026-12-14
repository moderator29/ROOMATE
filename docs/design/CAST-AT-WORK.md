# The cast at work: where everybody works, when, and in what

**Lane 22, 14 December 2026, late night.** The founder, in the main session:
_"all our characters should have a place of what they do work you get like a
hospital lady character is in hospital a boss/ landlord should not only be a
landlord you get can be other things the crypto bros should have you know all
the crypto stuffs in his house setup etc ... And he can also do real works
build construction sites with characters that would fit there and more others
stuffs like court that a layer is in there"_
(`docs/refs/chat-prompts/2026-12-14-frontend-transformation-camera-world-map.md`, line 7).

This file is the design. The data is `packages/content/src/atwork/`, the
rules are `packages/sim/src/atwork/`, and `CAST-COSTUMES.md` is the costume
list it builds on. Where the two disagree, this file is newer.

---

## 1. The idea in one paragraph

Every person in ROOMATE has a **workplace**, a **post** inside it, and a
**rota**: the days and hours they stand at that post, in their **work
costume**. A rota is data; where somebody is at any minute is a pure function
of the rota and the sim clock, so a nurse at the Mend is on the ward at three
in the morning on every device and on the server. Off shift, they are gone
from the workplace and back in their own look. The player sees none of this
machinery: they see a hospital that is staffed at night, a building site that
goes quiet at five, a court that sits at ten, and the same faces behind the
same counters on the same days. _"It should be sim but no one should notice
it at all."_

## 2. What exists today, and what this changes

| Today                                                                                           | After Lane 22                                                                                                             |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Keepers stand behind their counters at every hour, open or shut                                 | Each keeper works the venue's own hours (`city/venues.ts`), and is gone when it is shut                                   |
| The Mend has five staff drawn at all hours; nobody works nights; the Night Nurse is never there | The Mend is staffed round the clock by fourteen people, nurses on twelve-hour shifts; the Night Nurse runs the night desk |
| The 19 cast raccoons have no workplace except the three flatmates' household "work" goal        | Every cast raccoon has a main job, most have a side job, each at a named workplace with a rota                            |
| No construction site crew, no court staff                                                       | Plot Seven's crew of eight and the Hearing House's six, with rotas, posts, breaks and costumes                            |
| Work costume pieces exist (`work/kit.ts`) but nobody is wearing them on a rota                  | The rota says which costume a shift wears; the costume goes on at the start of the shift and comes off at the end         |
| Staff positions are hand-placed per scene                                                       | Every post names a proper anchor: a staff spot, a seat's sit anchor, or a walked round. Never a bed, never a table        |

## 3. The rules (pure, in `packages/sim/src/atwork/`)

1. **A shift belongs to the day it starts.** A night shift from 19:00 to 07:00
   on a Thursday is on Thursday's rota, and still running at 03:00 on Friday.
2. **The week** is the sim week Lane 13 already uses (`NIGHT_WEEK`): Monday
   first, move-in day (sim day 1) is a Friday. One week in the game, not two.
3. **On the way in.** For `AT_WORK.commuteMinutes` before a shift a worker is
   _commuting_: in their own clothes, heading for the workplace. Lane 17's
   crowd may put them on the pavement, but only inside its own street
   density cap, never on top of it (the founder, 14 December: _"don't make
   it crowded in street ... make it organized neat street"_). Off shift, a
   worker is gone: nobody waits about. Keepers stand at their counters and
   doors on proper anchors, never loitering on the pavement; the only work
   posts on a pavement are single and purposeful (the Musician's busking
   pitch, the Freeloader's flyers by the club queue), one person at one
   marked spot.
4. **On post.** From the start to the end of the shift the worker is at their
   post, in their costume. A **break** is data on the shift: for those minutes
   they are at the workplace's break post (the site cabin, the staff room),
   costume still on.
5. **Costume over own look.** A costume fills only the slots it names; every
   other slot is the character's own. Footwear only where the ruling allows it
   (safety boots on the building site, clogs for the Night Nurse on shift).
6. **Cover.** A post marked _cover_ is never empty while it is open. The rota
   is checked for it, a quarter of an hour at a time, across a whole week.
7. **One body, one place.** A cast raccoon appears once in the rota. A worker
   never has two shifts that overlap. Two staff on one model at one workplace
   at one time must differ in build, so two of one model never read as one.
8. **Proper anchors.** A standing post stands on a staff spot clear of every
   piece of furniture; a sitting post names a seat and its _sit_ anchor;
   nobody at work is ever placed on a bed (lie anchors are Lane 3's, for
   patients and sleepers only). The founder's photo of the Boss standing on a
   ward bed (`docs/refs/founder-bugs/2026-12-14/boss-standing-on-ward-bed.jpg`)
   is the test case.
9. **The player is never moved by the rota.** The character the player plays
   keeps their own time. The rota moves the AI flatmates and everybody else,
   and later tells the player "your shift at Plot Seven starts at seven".

## 4. The playable cast: workplace, rota, side job

Hours are 24-hour sim hours. **Built** means the place stands in the game
today; **planned** names the lane that builds it. Posts at planned places are
listed so the building lane leaves room for them.

| Character              | Main job, workplace, rota                                                                                                     | Side job                                                                                                             | Costume on shift                                                              | Props at the post                                                                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **The Boss**           | Property developer. Developer's office, Tower Quay (planned, Lane 10 shell, Lane 7 interior): Mon–Fri 08–12                   | Site visits at Plot Seven, Tue and Thu 14–16. Owns the car wash on the Old Lanes corner: collects on Saturdays 10–12 | Office: own look. Site: `site-visitor` (white hard hat, hi-vis, boots)        | Office: a big desk, the scale model of Plot Seven, rolled plans, a gold pen. Car wash: the cash tin                                      |
| **The Landlord**       | Runs Keyhole Lettings, Market Row (planned): Mon–Sat 09–17, lunch 13–14 in the back office                                    | Rent rounds at Number 14 on Fridays (rent day), 17:30–19, after the office shuts                                     | Own suit, `staff-pass` (lanyard)                                              | A desk with a rent ledger, a key cabinet with hooks, listings in the window, a measuring tape                                            |
| **The Bill-Payer**     | Accounts clerk, Ledger House office floor, Tower Quay (planned): Mon–Fri 08:30–17, lunch 13–14 at the canteen                 | Keeps the Late Shelf's books, Saturdays 09–11, in its back room                                                      | Own look (his lanyard is drawn on him)                                        | A desk, two screens, a calculator, a cardigan on the chair back, a filing cabinet                                                        |
| **The Freeloader**     | Odd jobs from the board at Market Hall: Tue, Thu, Sat 14–17                                                                   | Hands out flyers on Lantern Parade for the clubs, Fri 20–22                                                          | `porter-tabard`                                                               | The odd-jobs board, a crate trolley, a broom; a flyer satchel                                                                            |
| **The Crypto Degen**   | Trades from home: a trading desk in his Larkhill duplex (planned): every night 21–02, and 06–09 on the days he is not on site | Labourer at Plot Seven, Mon and Wed 07–15, with the crew's breaks                                                    | Desk: own look. Site: `site-crew` (yellow hard hat, hi-vis, tool belt, boots) | Desk: six screens on arms, a gaming chair, a cold-wallet safe, a mining rig with fans and blue light, two ring lights, energy-drink cans |
| **The Night Owl**      | Hosts the late show at Night Air, the radio studio above The Long Night (planned): Wed–Sun 23–03                              | —                                                                                                                    | `staff-pass` (lanyard)                                                        | A desk microphone on an arm, a mixing desk, an on-air light, a mug, a sofa for guests                                                    |
| **The Gym Bro**        | Personal trainer at the gym (planned, Lane 18): Mon–Sat 06–10 and 17–20                                                       | Door security at The Deep End (Lane 13), Fri and Sat 22–04                                                           | Gym: `staff-pass` (lanyard). Door: `door-security`                            | Gym: a clipboard, a whistle, the weights rack. Door: a rope line, a guest-list tablet                                                    |
| **The Delivery Rider** | Rider from the dispatch point behind the Noodle place (planned, Lane 11): Tue–Sun 11–15 and 18–22                             | —                                                                                                                    | Own look (the jacket and helmet are his)                                      | A dispatch screen, a rack of insulated boxes, the scooter bay                                                                            |
| **The Shopkeeper**     | The family shop under her home in the Old Lanes, The Open Door (planned, Lane 11): Mon–Sat 07–13 and 15–19                    | —                                                                                                                    | Own look (the pinafore is hers)                                               | A counter with a till, a price gun, a newspaper rack, a fridge of drinks, sweets in jars                                                 |
| **The Cook**           | Head cook at the Noodle place (planned, Lane 11): Tue–Sun 11–22, break 15–16                                                  | —                                                                                                                    | `kitchen` (white apron) over his whites                                       | A wok station, a stockpot, a pass with tickets on a rail, a tea towel                                                                    |
| **The Server**         | Waits tables and runs the bar at The Long Night (built): Wed–Sun 17–01                                                        | Weekend breakfasts at the café on Fairlight Square (planned, Lane 11), Sat–Sun 08–12                                 | Own look (waistcoat and apron are hers)                                       | A round tray, a notepad, the bar's taps                                                                                                  |
| **The Caretaker**      | Caretaker of Number 14 (built): Mon–Fri 07–15, rounds of the lift, boiler room and bins                                       | Sweeps Fairlight Square for the council, Sun 08–10                                                                   | Own look, plus `caretaker-belt` (tool belt)                                   | A toolbox, a key ring, a torch, the boiler room's gauges, the bin store                                                                  |
| **The Meter Man**      | Reads meters door to door, Number 14 and Market Row (built): Mon–Fri 09–15                                                    | —                                                                                                                    | Own look                                                                      | A handheld reader with a screen, a torch, the meter cupboards on each landing                                                            |
| **The Night Nurse**    | The Mend's night desk (built): Mon–Thu 19–07                                                                                  | —                                                                                                                    | `mend-night` (lanyard, clogs) over her scrubs                                 | The reception desk, the queue screen, a fob watch, a cardigan on the chair                                                               |
| **The Student**        | Ringtail Academy (planned, `SCHOOL.md`): Mon–Fri 09–15                                                                        | Saturday job stacking shelves at The Green Crate (built), 09–13                                                      | Academy: `staff-pass` (lanyard). Grocer: `trade-apron`                        | A desk in a classroom, a school bag; at the grocer, crates and a shelf                                                                   |
| **The Influencer**     | Content from her home studio (planned, `HOMES.md`): every day 11–14                                                           | Hosts nights at Thin Air (Lane 13), Fri 20–23                                                                        | Own look                                                                      | A ring light, a backdrop, a phone on a selfie stick, a softbox                                                                           |
| **The Musician**       | Plays The Long Night's stage (built): Thu–Sat 21–23                                                                           | Busks on Market Row (built), Sat 11–15                                                                               | Own look                                                                      | A guitar, a mic stand, an open case for coins                                                                                            |
| **The Tech Bro**       | Startup founder at Hatch, a co-working floor in Tower Quay (planned): Mon–Fri 10–19                                           | Teaches Ringtail Academy's evening class, Tue 19–21                                                                  | `staff-pass` (lanyard)                                                        | A standing desk, a laptop, a whiteboard of arrows, a beanbag nobody uses                                                                 |
| **The Banker**         | The bank branch (planned, Lane 11's bank brand): Mon–Fri 09–17                                                                | Car finance at The Short Lease (built), Sat 10–13                                                                    | `staff-pass` (lanyard)                                                        | A desk with a screen, a slim briefcase, a pen on a chain                                                                                 |

The flatmates' rotas sit inside their household schedules (`roommates.ts`):
the Boss works inside his 07–12 and 13–18 work bands, the Bill-Payer inside
08–13 and 14–19, and the Freeloader only in the afternoon and evening. No
flatmate is ever on shift in the hours their schedule keeps for sleep; a test
sweeps the week for it (`sim/src/atwork/rota.test.ts`).

## 5. The keepers

A keeper is the venue's owner and works its hours, every day (they all say so
at some length). The hours are the venue's own, read from `city/venues.ts`, so
a keeper and a shut door can never disagree. Market stall keepers work the
market's hours.

| Keeper | Workplace             | Hours (every day) | Costume        | Body (`CROWD_CASTING_KEEPERS`) |
| ------ | --------------------- | ----------------- | -------------- | ------------------------------ |
| Pell   | The dry goods stall   | 06–16             | `trade-apron`  | Shopkeeper                     |
| Juno   | The coffee cart       | 06–16             | `trade-apron`  | Cook                           |
| Rask   | The household stall   | 06–16             | `trade-apron`  | Caretaker                      |
| Vell   | The second-hand table | 06–16             | `trade-apron`  | Shopkeeper (a different build) |
| Mirek  | The Late Shelf        | 07–23             | `trade-apron`  | Shopkeeper                     |
| Orla   | The Green Crate       | 08–20             | `trade-apron`  | Cook                           |
| Tam    | Second Thread         | 08–13             | `trade-apron`  | Server                         |
| Bruno  | Nail and Bucket       | 07–18             | `service-coat` | Caretaker                      |
| Noor   | The Long Room         | 10–18             | `trade-apron`  | Bill-Payer                     |
| Dace   | The Short Lease       | 09–19             | own blazer     | Boss                           |

The full keeper costumes in `CAST-COSTUMES.md` §4.1 (a flat cap for Pell,
half-moon glasses for Mirek, a tape measure for Tam) wait for the founder's
art; the apron and coat are on sockets now.

## 6. The Mend, round the clock

The Mend never shuts. Five posts; three of them are **cover** posts.

| Post            | Anchor                                    | Open   | Cover |
| --------------- | ----------------------------------------- | ------ | ----- |
| Front desk      | Staff spot `mend-nurse`, behind the desk  | Always | Yes   |
| Pharmacy        | Staff spot `mend-pharmacist`              | 08–22  | Yes   |
| Ward nurse      | The ward round (`MEND_ROUNDS.nurse`)      | Always | Yes   |
| Ward doctor     | The doctor's round (`MEND_ROUNDS.doctor`) | 08–20  | Yes   |
| Reception floor | The lobby round (`MEND_ROUNDS.lobby`)     | 08–20  | No    |

Twelve-hour nursing shifts, as hospitals run them, four on and three off:

| Who             | Post            | Days    | Hours | Costume      |
| --------------- | --------------- | ------- | ----- | ------------ |
| Wren            | Front desk      | Mon–Thu | 07–19 | `mend-desk`  |
| Tansy           | Front desk      | Fri–Sun | 07–19 | `mend-desk`  |
| The Night Nurse | Front desk      | Mon–Thu | 19–07 | `mend-night` |
| Rue             | Front desk      | Fri–Sun | 19–07 | `mend-desk`  |
| Pip             | Ward nurse      | Mon–Thu | 07–19 | `mend-desk`  |
| Moss            | Ward nurse      | Fri–Sun | 07–19 | `mend-desk`  |
| Fen             | Ward nurse      | Mon–Thu | 19–07 | `mend-desk`  |
| Bay             | Ward nurse      | Fri–Sun | 19–07 | `mend-desk`  |
| Dr Lark         | Ward doctor     | Mon–Thu | 08–20 | `mend-day`   |
| Dr Hale         | Ward doctor     | Fri–Sun | 08–20 | `mend-day`   |
| Odo             | Pharmacy        | Mon–Fri | 08–15 | `mend-day`   |
| Ivy             | Pharmacy        | Mon–Fri | 15–22 | `mend-day`   |
| Kit             | Pharmacy        | Sat–Sun | 08–22 | `mend-day`   |
| Sol             | Reception floor | Mon–Fri | 08–20 | `mend-desk`  |

Bodies: the Mend has always drawn its people from the cast models at their own
builds (Pip and Sol are the nurse model at 0.93 and 1.06); the new staff follow
the same rule and the rota test makes sure no two of one model at one build are
on at once. A cover post is never left for a break: the desk eats at the desk.

## 7. Plot Seven, the construction site

The Boss's development: a twelve-storey block going up in Tower Quay. The
structure (hoarding, scaffold, crane, mixer, half-built frame, site cabin) is
Lane 10's. The people are ours.

**Site hours:** Mon–Fri 07–17, Sat 08–13. Tea at 10:00 for 20 minutes, lunch
12:30–13:00, in the cabin. The crane stops for lunch; the gate never does.

| Post         | Posture | What happens there                                                  | Cover          |
| ------------ | ------- | ------------------------------------------------------------------- | -------------- |
| Gate         | Stand   | Signs people in, hands out hard hats, waves the mixer lorry through | Site hours     |
| Site cabin   | Sit     | The foreman's desk: plans, the radio, the kettle. The break post    | No             |
| Crane cab    | Sit     | Lifts the steel                                                     | No             |
| Mixer        | Stand   | Shovels, stirs, tips                                                | No             |
| Scaffold     | Walk    | Two on the boards, bricks and a level                               | No (two posts) |
| Barrow run   | Walk    | Gate to mixer to frame, and back                                    | No             |
| Night patrol | Walk    | Torch round the hoarding                                            | 18–06 nightly  |

| Who              | Post         | Days     | Hours | Costume         |
| ---------------- | ------------ | -------- | ----- | --------------- |
| Hollis (foreman) | Site cabin   | Mon–Fri  | 07–17 | `site-foreman`  |
|                  |              | Sat      | 08–13 |                 |
| Teo              | Gate         | Mon–Fri  | 07–17 | `site-crew`     |
|                  |              | Sat      | 08–13 |                 |
| Lofty            | Crane cab    | Mon–Fri  | 07–16 | `site-crew`     |
| Dunn             | Mixer        | Mon–Sat  | site  | `site-crew`     |
| Pike             | Scaffold A   | Mon–Fri  | 07–16 | `site-crew`     |
| Mags             | Scaffold B   | Mon–Fri  | 07–16 | `site-crew`     |
| The Crypto Degen | Barrow run   | Mon, Wed | 07–15 | `site-crew`     |
| Nell             | Night patrol | Mon–Thu  | 18–06 | `site-security` |
| Jett             | Night patrol | Fri–Sun  | 18–06 | `site-security` |
| The Boss         | (visitor)    | Tue, Thu | 14–16 | `site-visitor`  |

**The player's job** (queue item 4): sign in at the gate, take a hat, hi-vis
and boots, and work the barrow run or the mixer for a shift. It is a `haul`
shift on the existing work board (`content/work/jobs.ts`), paid through the
real wallet only after the shift is done, with the site's own beats: load,
wheel, tip, don't hit the foreman. It needs the site to be built and placed
(Lane 10, Lane 2) and the barrow and shovel clips (Lane 3).

## 8. The Hearing House: the courtroom and small claims

A civic building in Tower Quay (shell by Lane 10); **the courtroom inside is
Lane 22's** (queue item 5). It hears small claims only: the life sim's own
disputes, about rent and deposits and the shared bills. No crime, no prison.

**Sittings:** Mon–Fri. The counter opens 09–17; the court sits 10–12:30 and
14–16.

| Post               | Posture | Anchor in the room                              | Cover           |
| ------------------ | ------- | ----------------------------------------------- | --------------- |
| Bench              | Sit     | The judge's chair, raised, under the civic mark | During sittings |
| Clerk's desk       | Sit     | Below the bench, facing the room                | During sittings |
| Filing counter     | Stand   | In the hall: where a claim is filed             | 09–10, 16–17    |
| Usher              | Walk    | Door to witness box to the gallery              | No              |
| Claimant's table   | Stand   | Left lectern                                    | No              |
| Respondent's table | Stand   | Right lectern                                   | No              |
| Door               | Stand   | The security arch at the entrance               | 09–17           |
| Chambers           | Sit     | The judge's room: the break post                | No              |

| Who               | Post               | Days          | Hours                                    | Costume         |
| ----------------- | ------------------ | ------------- | ---------------------------------------- | --------------- |
| Judge Avery       | Bench              | Mon–Fri       | 10–16, lunch 12:30–14 in chambers        | `court-bench`   |
| Lowe (clerk)      | Counter, then desk | Mon–Fri       | 09–10 counter, 10–16 desk, 16–17 counter | `court-clerk`   |
| Tobin (usher)     | Usher              | Mon–Fri       | 09:30–16:30                              | `court-usher`   |
| Ms Quill (lawyer) | Claimant's table   | Mon, Wed, Fri | 09:30–16                                 | `court-counsel` |
| Mr Penn (lawyer)  | Respondent's table | Tue, Thu      | 09:30–16                                 | `court-counsel` |
| Marsh (security)  | Door               | Mon–Fri       | 08:30–17:30                              | `door-security` |

**Small claims, step by step** (rules in `packages/sim`, queue item 5):

1. **Why go.** A deposit not returned when a tenancy ended; rent paid twice;
   a flatmate's share of a bill never paid; a landlord's deduction you think
   is wrong.
2. **File** at the counter with the clerk: pick the claim, the other party and
   the amount (never more than the ledger shows is owed). A filing fee is
   debited from the wallet, and the claim is announced only after the debit
   succeeded.
3. **Listed.** The clerk gives a hearing slot in the next sitting. The phone
   gets the date.
4. **Hearing.** The usher calls the name; claimant and respondent stand at
   their tables; the judge reads the ledger (the real one: rent paid,
   deposits, bills split); either side may hire the duty lawyer for a fee, who
   adds the one argument the ledger supports.
5. **Decision.** Pure and deterministic from the ledger: upheld in full,
   in part, or dismissed. Money moves through the wallet only on an upheld
   claim, as a transfer from the other party, with the fee returned to the
   winner. A joke never disguises an amount.
6. **The store.** Claims are saved through a zod-checked store; every client
   message is an intent (`fileClaim`, `attendHearing`) with a request id, and
   a repeated request moves no money.

## 8b. Every building works: Ledger House and the mall

The founder: _"make sure all malls etc etc have lifts and stuffs n
skyscrapers with stuffs"_. A tower and a mall are staffed by the hour, the
same way as the Mend.

**Ledger House** (a 30-storey office tower in Tower Quay; shell Lane 10,
lobby and floors Lane 7). Open always; the floors work Monday to Friday.

| Post        | What happens                                  | Open                | Cover |
| ----------- | --------------------------------------------- | ------------------- | ----- |
| Reception   | Signs visitors in, hands out passes           | Mon–Fri 07:30–18:30 | Yes   |
| Lobby gates | Security at the speed gates beside the lifts  | Always              | Yes   |
| Desks       | Office workers, forty seats across the floors | Mon–Fri 07:00–20:00 | No    |
| Canteen     | The break post: lunch 13:00–14:00             | Always              | No    |

| Who                                           | Post        | Days             | Hours                     | Costume         |
| --------------------------------------------- | ----------- | ---------------- | ------------------------- | --------------- |
| Ines                                          | Reception   | Mon–Fri          | 07:30–13:00               | `staff-pass`    |
| Paz                                           | Reception   | Mon–Fri          | 13:00–18:30               | `staff-pass`    |
| Grant, Ola                                    | Lobby gates | Mon–Thu, Fri–Sun | 07–19                     | `door-security` |
| Vik, Hart                                     | Lobby gates | Mon–Thu, Fri–Sun | 19–07                     | `door-security` |
| Ada, Bo, Cy, Dee, Eli, Fay and the Bill-Payer | Desks       | Mon–Fri          | staggered, 07:30 to 18:30 | `staff-pass`    |

The floors fill from half past seven and are empty by seven; the lobby is
never unguarded. Lifts are Lane 10's and Lane 7's; the people in them are
the people on these rotas arriving and leaving.

**The mall** (Lane 20 inside Lane 11's plaza complex; its name follows
`MALL.md` when it lands). Trades every day 10:00–22:00; staff from an hour
before to an hour after.

| Post             | Open               | Cover              |
| ---------------- | ------------------ | ------------------ |
| Information desk | 10–22              | Yes                |
| Security round   | 10–22              | Yes, two at a time |
| Cleaning round   | 10–22              | Yes, two at a time |
| Loading bay      | 07–22 (deliveries) | No                 |
| Staff room       | break post         | No                 |

Security and cleaners work in pairs on an early (09–16) and a late (16–23)
shift, one set of pairs Monday to Thursday and another Friday to Sunday:
sixteen people. Iris and Jun split the information desk; Kai runs the
loading bay in the mornings. Tested: two security and two cleaners on the
floor at ten, three and nine o'clock every day of the week
(`sim/src/atwork/rota.test.ts`, "every building works").

**What Lane 22 needs from Lane 20 to put the mall's people in normal play**
(Lane 9's critique, P1 L20+L22: "nobody is in the mall at 13:00"):

1. The mall's id, name, address and trading hours in content, so
   `workplaces.ts` points at the real place instead of `the-mall` and
   10:00–22:00.
2. Its `InteriorDef` with an object of kind `staff` behind the information desk
   (the desk is a cover post), and one inside the security office by the main
   entrance.
3. Two security rounds as stops clear of furniture: the entrances on G, and the
   galleries on 1 and 2 by the escalators; two cleaning rounds: the food court
   on 2, and the toilet cores. The rota already puts two of each on the floor
   whenever the mall trades.
4. A staff room off the service corridor (the break post) and the loading-bay
   path for the morning porter.
5. A `PlaceCrowdDef` for the shoppers (Lane 20 or Lane 17, inside the
   pedestrian-street cap of 10 to 20 per 50 m by day): with it, `staffCrowd`
   adds the staff from the rota and `PlacePeople` draws everyone, as at the
   Mend. Shop staff behind the units' counters follow Lane 11's brands.

## 9. Venues as they land

Lane 22 staffs every venue the moment its lane builds it, from the venue's own
staff list and hours:

- **Nightlife (Lane 13)**: `NIGHT_VENUES[].staff` already lists every role and
  count (door host, cloakroom, bar crew, lift host, box office, grill cook...).
  Each role becomes rota rows from an hour before opening to half an hour after
  close, in the costume for the role (`door-security`, `kitchen`, `trade-apron`).
- **Restaurants and shops (Lane 11)**: the brand bible gives staff roles, a
  uniform and opening hours per brand. Cooks get `kitchen`, cashiers a counter
  costume in the brand's colours (the colour is the brand's; the cut is ours).
- **Hotels, airport, school, police and fire (Lanes 1, 10, 14)**: the same,
  from `HOTELS.md`, `AIRPORT.md` and `SCHOOL.md`.

## 10. Costumes added to `work/kit.ts`

All are issued kit on sockets, no print and no badge. Every piece but the
gown reuses an existing kit cut; the gown is one new cut (`gown`: closed,
A-line, knee length, a white band at the collar for the judge).

**How kit is fitted (item 2, 14 December, revised after review).** A vest is a
garment, not a tube (`scene/vestShell.ts`): a little drape at the hem, narrow
at the shoulders, a V at the front, cut away under the arms, a thin shell with
an inside face, reflective bands on the same curve and flat straps over the
shoulders. Boots are shaped like a foot in a boot (rounded upper, padded
collar, an oval sole flat on the floor) and stop at the ankle. Aprons, coats
and gowns are curved panels round the measured trunk, never flat boards; the trunk is
measured down to the hip joint and its depth across everything in that slice
of the body, so a coat goes over the Shopkeeper's pinafore rather than inside
it. A belt is round on the hips on every rig (a second, looser measurement
finds the hips the Boss, the Gym Bro and the Cook share with their thighs).
A boot stretches evenly within 0.85 to 1.3 of its size. Shots:
`docs/screens/at-work/` (the cast at work, every costume on six raccoons, and
the T-pose comparisons, each at the four sizes).

| Costume          | Pieces                                             | Worn by                                                  |
| ---------------- | -------------------------------------------------- | -------------------------------------------------------- |
| `site-visitor`   | white hard hat, hi-vis, safety boots               | The Boss and anybody signed in at the gate               |
| `site-security`  | security tabard, safety boots                      | Plot Seven's night patrol                                |
| `door-security`  | security tabard, lanyard                           | Club doors, the Hearing House door                       |
| `kitchen`        | white kitchen apron                                | Cooks                                                    |
| `mend-desk`      | Mend tunic in the Mend's teal, lanyard             | The Mend's nurses                                        |
| `court-bench`    | dark gown with a white band                        | The judge (no wig: a wig is one country's)               |
| `court-usher`    | dark gown                                          | The usher                                                |
| `court-counsel`  | dark gown, lanyard                                 | The lawyers                                              |
| `court-clerk`    | service coat, lanyard                              | The clerk                                                |
| `caretaker-belt` | tool belt                                          | The Caretaker                                            |
| `staff-pass`     | lanyard (a plain card: no name, no photo, no mark) | The cast members whose own look already is their uniform |

## 11. What other lanes are asked for

- **Animation (Lane 3's coverage matrix; Lane 32 is making the missing clips,
  W-08)**: each `WorkGesture` in `atwork/types.ts` maps to a matrix id once the
  matrix reaches this machine's branch; until then a gesture with no clip plays
  the busy idle. Gestures that need a clip: `type` (seated at a desk), `serve`
  (over a counter), `carry` (crate and barrow), `shovel`, `operate` (seated at
  controls), `guard` (arms folded, scanning), `call` (reads a name off a list),
  `present` (at a lectern), `perform` (guitar), `read-meter`, `cook` (wok),
  `stack` (shelves), `hand-out` (flyers), `film` (selfie stick), `broadcast`
  (at a mic), `coach`, `sweep`, `inspect` (clipboard), `trade` (screens: lean,
  fist, head in paws), `write`, `study`, `rest` (mug, seated).
- **Lane 3**: clips for the duties in `atwork/duties.ts` that do not exist yet
  (type at a desk seated, serve over a counter, push a barrow, shovel, stir,
  sit at controls, stand guard, call a name, present at a lectern, play a
  guitar, read a meter). Sit anchors on every work seat.
- **Lane 7**: staff spots and seats in each interior it builds, at the posts
  listed here; a break room or cabin in every workplace.
- **Lane 10**: Plot Seven's structure and the Hearing House shell, with the
  posts above left clear; the Crypto Degen's duplex with room for the desk,
  safe and rig.
- **Lane 11 and Lane 13**: staff roles and hours in every brand and venue
  (Lane 13's are already there).
- **Lane 17**: commuting workers on the pavement for `commuteMinutes` before a
  shift, in their own clothes, counted inside the street density cap.

## 12. Where it lives, and what is still open

- **Data:** `packages/content/src/atwork/` (`types.ts`, `workplaces.ts`,
  `workers.ts`, `duties.ts`, `tuning.ts`). Costumes and kit:
  `packages/content/src/work/kit.ts`.
- **Rules:** `packages/sim/src/atwork/rota.ts` (who is where, in what, at a
  minute) and `audit.ts` (the week-long sweep). Tests beside both, and
  `content/src/atwork/atwork.test.ts` for the anchors and costumes.
- **Open, and owned by Lane 22:**
  - Built workplaces whose posts are still `planned` anchors: Number 14's
    rounds, The Long Night's tables and stage, Fairlight Square, the
    market's odd-jobs board and busking pitch, and the side-job posts in
    three shops. Each gets a real anchor when the client draws its people
    (queue item 3).
  - The Long Night has nobody on the tables on Monday and Tuesday. Its
    second server waits for Lane 13's rebuild of the venue.
  - The client still draws the Mend's five and the keepers at every hour.
    Moving them onto the rota is queue item 3.

## 13. Folded in from the founder's late-night directives

From `2026-12-14-vehicle-collection-and-directives.md` (§F "work, services and
civic life", the mall, nightlife and street-life lists),
`2026-12-14-architecture-interiors-galleries.md` and Lane 9's study library
(`docs/research/library/`, R-35 to R-47).

**The seam with Lane 17, so nobody builds a person twice.** Lane 22 owns
_named staff on rotas at posts_: who works where, when, in what, standing at
which anchor. Lane 17 owns _the anonymous working crowd_: cleaners crossing
the mall, smokers by a club's side door, delivery riders on the road. Both
wear the same kit from `work/kit.ts` and read the same hours rule
(`sim/atwork/rota.ts`), so a cleaner in the crowd and a cleaner on a rota are
dressed alike and clock off alike. Where the library lists "staff at work,
uniforms" under Lane 7 (restaurants), that work is Lane 22's since the move of
14 December; the brand colour is Lane 11's, the cut and the rota are ours.

**Every place in §F gets staff, as its building lands.** One rota template per
kind, filled from the place's own hours:

| Place (directive §F, mall, nightlife, estates, farms) | Staff and posts                                                                                  | Costume                                                                                 | Building lane |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | ------------- |
| Police station, public counter                        | Desk officer (cover while open), two on patrol                                                   | A pale shirt and a dark vest with the civic mark: needs art; `door-security` until then | 10            |
| Fire station                                          | Watch of four on a 24-hour rota, one at the watch-room desk (cover)                              | Dark tunic with reflective bands: needs art                                             | 10            |
| Library and study centre                              | Librarian at the desk (cover), one shelving                                                      | `staff-pass`                                                                            | 10, 7         |
| Repair workshop, vehicle service centre               | Mechanic at the bay, one at the counter                                                          | Overalls (garment cut exists), `kit-tool-belt`                                          | 12            |
| Salon and barbershop                                  | Two at the chairs, one on the till                                                               | `kitchen` apron recoloured as a salon apron                                             | 11            |
| Laundrette                                            | One attendant, mornings                                                                          | `trade-apron`                                                                           | 11            |
| Bank (Lane 11's bank brand)                           | The Banker plus two at the counter, one at the door                                              | `staff-pass`, `door-security`                                                           | 11            |
| Post office, parcel centre, warehouse and depot       | Counter clerk (cover), two in the back loading, a forklift seat                                  | `porter-tabard`, `site-security` boots only in the depot yard (needs a ruling)          | 10            |
| Government and civic centre                           | Counter with a ticket queue, like the Hearing House's                                            | `court-clerk`                                                                           | 10            |
| Mall (Lane 20)                                        | Information desk (cover), two security on a round, two cleaners on a round, a loading-bay porter | `staff-pass`, `door-security`, `porter-tabard`                                          | 20            |
| Restaurants and fast food (Lane 11)                   | Counter (cover), kitchen line, one on the tables or the pass                                     | `kitchen`, a counter costume in brand colours                                           | 11            |
| Nightlife (Lane 13)                                   | From each venue's own staff list: door, cloakroom, bar, DJ, glass collector                      | `door-security`, `trade-apron`                                                          | 13            |
| Estates and gated villas                              | Gatehouse guard (cover, 24 hours), a reception desk at the clubhouse, a gardener                 | `door-security`; the gardener in `trade-apron`                                          | 10, 28        |
| Farms                                                 | A farmer, a farm-shop keeper, a café counter                                                     | Overalls; `trade-apron`                                                                 | 2             |

The rule that keeps this honest: **a place is not staffed until it is built and
its posts have real anchors**, and the audit then holds its cover posts the same
way it holds the Mend's. The construction-site list (§7) and the court (§8)
already follow it.
