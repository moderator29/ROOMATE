# The cast at work: who wears what, and what they should wear

**Lane 7 audit, 14 December 2026, evening.** The founder asked: _"all
characters you need to have real customs like other have that's you put the
wrong ones there so we can then design for those ones too"_. This is that
list. Every character in `packages/content` is listed, playable and staff,
with the job they do (or should do), what they wear today and what their work
costume should be. It is written so he can design the costumes from it.

Sources checked line by line: `characters.ts` (19 raccoons), the approved art
in `docs/refs/characters/` (`roster/sheet-01` to `03`, the eight T-poses,
`boss.png`, `landlord.png`), `city/keepers.ts` (10 keepers),
`city/hospital.ts` (`MEND_STAFF`), `city/crowd.ts` (`CITIZEN_ROLES`,
`WORKWEAR`, `CROWD_KINDS`, `CROWD_MODEL_IDS`), `building/neighbours.ts`,
`work/jobs.ts`, `garments.ts`, `wearables.ts`, and the townsfolk sheets.

---

## 1. The short answer

| Verdict                                                                                  | Who                                                                                                                                                                                                |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **No work costume at all** (needs one designed)                                          | The Boss; all ten keepers (Pell, Mirek, Orla, Tam, Bruno, Noor, Dace, Juno, Rask, Vell); the Mend's nurse Wren and pharmacist Odo; every crowd worker                                              |
| **Has a look, but not for the job the founder now wants** (needs a second, work costume) | The Crypto Degen (construction site), The Freeloader (odd jobs), The Gym Bro (gym staff), The Landlord (his second business), The Banker (needs a bank to work in), The Tech Bro (needs an office) |
| **Right costume, wrong detail** (a fix, not a redesign)                                  | The Meter Man (the words "METER MAN" on his chest), The Influencer (lettering on the hat label), The Gym Bro and The Musician (trainers with a maker-shaped swoosh)                                |
| **Right costume, wrong place** (they are dressed for work and never at work)             | The Night Nurse (scrubs, but she is never in the Mend), The Cook, The Server, The Shopkeeper, The Rider, The Caretaker (dressed for jobs that have no workplace built for them)                    |
| **Right as they are**                                                                    | The Bill-Payer, The Student, The Night Owl, The Musician, The Landlord's suit                                                                                                                      |

The biggest problem is not the playable cast. It is **everybody else**:
the people behind every counter in the city and every worker in the crowd
are drawn as coloured blocks with no clothes, because they have no model.
Section 4 is the list he most needs to design.

---

## 2. How the cast is dressed today

- **The 18 playable raccoons and the Landlord** are GLB models made from the
  approved art (`/assets/raccoon/*.glb`). Their clothes are **part of the
  model**. These looks are preserved: the 10 December directives say the
  approved raccoons are never replaced.
- **Extras on sockets.** Hats, glasses, bags, scarves, chains and garment
  cuts (`garments.ts`: tee, hooded, jumper, jacket, raincoat, puffer,
  overalls, apron, vest, shorts, trousers, joggers, peaked cap, helmet...)
  hang on body sockets (`wearables.ts` slots: head, face, neck, body, back,
  legs, hands, feet) and follow the bones (D-002).
- **Keepers and Mend staff are not models.** `world/venue/VenueCounters.tsx`
  draws a keeper as "two chunky masses" in three colours (`KeeperLook`: fur,
  outfit, trim). The Mend's nurse and pharmacist are built from the prop kit
  the same way. At street distance they read as a person; close up, they are
  a coloured shape with no costume.
- **Crowd workwear is a colour.** `CITIZEN_ROLES` gives each working role a
  `WorkwearId` (`hi-vis`, `trade-apron`, `service-coat`, `porter-tabard`,
  `night-vest`), and `WORKWEAR` maps each to **one hex colour**. Nobody in
  the crowd is wearing a tabard; their body is tinted.
- **Townsfolk** (`townsfolk-slim`, `-stout`, `-youth`, `-runner`) are four
  casual people: an overshirt and glasses, a tee and skirt, a crop top and
  track trousers, a hoodie and backpack. No work clothes exist for them.
- **Barefoot by default** (decision of 10 December). The approved sheets
  draw shoes on most of the cast; in game nobody is given shoes by default.
  Footwear is only ever a deliberate part of a costume. This list says where
  a work costume should include it (safety boots on a building site), and
  asks the founder to confirm each one.

---

## 3. The playable cast

Workplace names that do not exist yet are marked _new_; `CAST-AT-WORK.md`
(Lane 7's next file) designs them.

| Character              | Their job                                                                                                                                                                                                                                     | Where they work                                                                                                                                                                                 | Wears now (approved art)                                                                                                                         | Verdict                                        | Work costume to design                                                                                                                                                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **The Boss**           | Property developer (founder: "a boss should not only be a landlord ... can be other things"). Owns the construction site, visits it, signs off plans                                                                                          | The construction site (_new_), a developer's office (_new_), The Crest                                                                                                                          | **Nothing but a double gold chain and shades.** Brown fur, no garment                                                                            | **None**                                       | On site: a white hard hat with a gold band, a hi-vis vest over an open dark-charcoal suit jacket (no shirt, the chain showing, which is him), rolled plans under the arm. In the office: the same jacket, a gold pen. The chain stays: it is his signature |
| **The Landlord**       | Landlord, and runs a business: a lettings agency on Market Row (Sable, the agent in `HOMES.md`, works for him)                                                                                                                                | Keyhole Lettings (_new_), rent day on the landings                                                                                                                                              | Brown pinstripe three-piece suit, red tie, pocket square, gold watch, gold glasses                                                               | **Right**                                      | Keep the suit. Add for work: a heavy ring of keys on the belt, a leather rent ledger, a measuring tape for valuations                                                                                                                                      |
| **The Bill-Payer**     | Accounts clerk                                                                                                                                                                                                                                | An office floor in Tower Quay (_new_), the bank on payday                                                                                                                                       | White short-sleeve shirt, dark tie, lanyard with an ID card, grey trousers, black shoes                                                          | **Right**                                      | Keep. Add: a cardigan for the air-conditioned office, a calculator in hand                                                                                                                                                                                 |
| **The Freeloader**     | No steady job. Odd jobs from the board (`work/jobs.ts` odd jobs: fetch and carry, carry crates, hand out cards, sweep the landing, shift the bins)                                                                                            | Wherever the odd job is                                                                                                                                                                         | Mustard tee (stained), checked shorts, blue sliders                                                                                              | **Right off duty, nothing for work**           | The odd-jobs tabard the crowd already has in colour (`porter-tabard`), as a real garment: a sage tabard with a pocket and a reflective strip, worn over the tee. A flyer satchel for "hand out cards". It should look borrowed                             |
| **The Crypto Degen**   | Trades from home (the founder: "the crypto bros should have all the crypto stuffs in his house"), and when the market is down he takes real work on the construction site (the founder: "he can also do real works build construction sites") | His home trading desk; the construction site                                                                                                                                                    | Black hoodie with a green candle chart, black track trousers, headphones round the neck, black sliders                                           | **Right at home, nothing for the site**        | Site: hi-vis vest over the hoodie (the chart peeking out), a yellow hard hat worn over the headphones, work gloves, safety boots (the founder to confirm boots on site). Home: as he is, plus a blue-light lamp glow                                       |
| **The Night Owl**      | Hosts the late show on the city radio (_new_ small studio above the Long Night)                                                                                                                                                               | The radio booth, nights                                                                                                                                                                         | Navy hoodie up, navy joggers, big headphones on, grey fluffy slippers                                                                            | **Right**                                      | Keep. Add: a lanyard with a studio pass, a mug that is always full                                                                                                                                                                                         |
| **The Gym Bro**        | Personal trainer                                                                                                                                                                                                                              | The gym (_new_, Lane 2 builds it)                                                                                                                                                               | Black vest, grey track trousers with stripes, red headband, trainers with a **swoosh-shaped mark**                                               | **Right look, wrong detail, no staff uniform** | Redraw the trainers with our own mark (or none; barefoot by default). Staff: a fitted polo in the gym's colours with a whistle pictogram on the chest badge (no word), a whistle on a cord, a clipboard                                                    |
| **The Delivery Rider** | Delivery rider                                                                                                                                                                                                                                | The dispatch point behind the Noodle place (_new_), the streets                                                                                                                                 | Green rider jacket with reflective bands and a scooter pictogram, green helmet, olive cargo trousers, black boots                                | **Right**                                      | Keep. Add: the insulated delivery box on the back (a back-socket bag; `wearables` has a back slot), a phone mount on the scooter                                                                                                                           |
| **The Shopkeeper**     | Runs the family shop (_new_: a small shop under the Shopkeeper's family home in the Old Lanes)                                                                                                                                                | Behind the counter                                                                                                                                                                              | Teal and cream striped top, sand pinafore apron with a pocket                                                                                    | **Right, no shop of their own**                | Keep. Add: a pencil behind the ear, a price gun in the apron pocket                                                                                                                                                                                        |
| **The Cook**           | Head cook                                                                                                                                                                                                                                     | The Noodle place and the new restaurants (Lane 2: chicken, burger and pizza places)                                                                                                             | Brown double-breasted chef's jacket with orange piping and buttons, orange rope belt, tall orange chef's hat                                     | **Right, no kitchen to stand in**              | Keep. Add: a tea towel over the shoulder, a ladle, an apron for prep                                                                                                                                                                                       |
| **The Server**         | Waits tables and runs the bar                                                                                                                                                                                                                 | The Long Night, the café                                                                                                                                                                        | Cream shirt, brown waistcoat, brown bow tie, mustard waist apron                                                                                 | **Right, rarely at work**                      | Keep. Add: a round tray, a notepad                                                                                                                                                                                                                         |
| **The Caretaker**      | Caretaker of Number 14                                                                                                                                                                                                                        | The building: the lift, the boiler room, the bins                                                                                                                                               | Purple dungarees, dark tee, purple cap                                                                                                           | **Right**                                      | Keep. Add: a tool belt, a big key ring, a torch, a toolbox in hand                                                                                                                                                                                         |
| **The Meter Man**      | Reads meters for the utilities                                                                                                                                                                                                                | Door to door, the utilities office (_new_)                                                                                                                                                      | Royal blue work shirt and trousers, blue cap, tool pouches, tan boots, **a chest patch that reads "METER MAN" in English**                       | **Right, wrong detail**                        | Replace the lettering with a dial pictogram on the patch (SUGGESTIONS 128). Add: a handheld meter reader with a screen, a torch                                                                                                                            |
| **The Night Nurse**    | Nurse, night shift                                                                                                                                                                                                                            | **The Mend** (the founder: "a hospital lady character is in hospital"). Today she lives in Flat 3C of Number 14 and is never at the Mend; the Mend's nurse is a separate prop-kit raccoon, Wren | Teal scrubs, stethoscope, ID badge, white clogs                                                                                                  | **Right costume, wrong place**                 | Keep. Put her on the Mend's night shift (Wren keeps the day desk). Add for work: a fob watch, a cardigan over the scrubs for the cold ward at 3 am                                                                                                         |
| **The Student**        | Student at Ringtail Academy (`SCHOOL.md`)                                                                                                                                                                                                     | The academy; the library                                                                                                                                                                        | Green cardigan with cream trim, cream collar shirt, chinos, canvas shoes, round glasses                                                          | **Right**                                      | Keep. Add: the student card on a lanyard, a school bag on the back socket                                                                                                                                                                                  |
| **The Influencer**     | Content creator                                                                                                                                                                                                                               | Her home studio (ring light, backdrop: `HOMES.md`), events, the beach                                                                                                                           | Pink puffer, pink bucket hat with a **lettered label**, gold chain, crop top, brown trousers, white trainers                                     | **Right look, wrong detail**                   | Remove the lettering on the hat label (a plain tab or our own mark). Add for work: a phone on a selfie stick, a ring light in hand for shoots                                                                                                              |
| **The Musician**       | Plays at The Long Night; busks on the Row                                                                                                                                                                                                     | The stage, the street corner                                                                                                                                                                    | Denim jacket with a smiley pin and a music-note pin, white tee, black jeans with a chain, red beanie, red trainers with a **swoosh-shaped mark** | **Right look, wrong detail**                   | Redraw the trainers without the mark. Add for work: a guitar on the back socket, an open case for coins when busking                                                                                                                                       |
| **The Tech Bro**       | Startup founder                                                                                                                                                                                                                               | A co-working floor in Tower Quay (_new_)                                                                                                                                                        | Grey quilted gilet over a navy tee, chinos, white trainers, smartwatch                                                                           | **Right (the gilet is the uniform)**           | Keep. Add: a laptop under the arm, wireless earbuds, a lanyard for the co-working floor                                                                                                                                                                    |
| **The Banker**         | Banker                                                                                                                                                                                                                                        | A bank branch (_new_: the place behind the Stash and loans in `banking.ts`)                                                                                                                     | Navy three-piece suit, white shirt, burgundy tie, pocket square, brown shoes                                                                     | **Right, nowhere to work**                     | Keep. Add: a slim briefcase, a name badge with a pictogram                                                                                                                                                                                                 |

---

## 4. Staff and crowd: the list he most needs to design

These people work at a counter or in a crowd today with **no costume**.
Each needs a model (or the shared townsfolk or raccoon body plus garments)
with a work outfit.

### 4.1 The ten keepers (`city/keepers.ts`)

| Keeper    | Where                                  | Personality | Colours today (fur / outfit / trim) | Work costume to design                                                                                 |
| --------- | -------------------------------------- | ----------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Pell**  | Market Row stalls; the dry goods stall | Hustler     | Warm grey / terracotta / cream      | A market trader's canvas apron with deep pockets, a money belt, sleeves rolled, a flat cap             |
| **Mirek** | The Late Shelf (corner shop)           | Night owl   | Dark grey / slate blue / mustard    | A shop coat or zip fleece in slate with a name badge (pictogram), half-moon glasses, a pen on a string |
| **Orla**  | The Green Crate (grocer)               | Chill       | Grey-beige / sage / cream           | A green grocer's apron, a headscarf, work gloves for the crates                                        |
| **Tam**   | Second Thread (clothing)               | Messy       | Brown / rose / cream                | Their own loud outfit (a patterned shirt, a tape measure round the neck, a pin cushion on the wrist)   |
| **Bruno** | Nail and Bucket (hardware)             | Hustler     | Brown / mustard / grey-green        | A brown shop coat (the classic hardware coat), a pencil behind the ear, a tape measure on the belt     |
| **Noor**  | The Long Room (homeware showroom)      | Chill       | Dark grey / pale blue / cream       | A smart pale-blue shirt and a dark apron with the showroom's mark, a tablet for orders                 |
| **Dace**  | The Short Lease (vehicle dealer)       | Chill       | Dark grey / slate / cream           | A sharp blazer, an open collar, a key fob on a lanyard, a clipboard for test drives                    |
| **Juno**  | The coffee cart                        | Hustler     | Grey / deep teal / cream            | A barista's short apron, a cap worn backwards, a cloth over the shoulder                               |
| **Rask**  | The household stall                    | Chill       | Grey / mauve / cream                | A tabard in mauve, a feather duster in the pocket                                                      |
| **Vell**  | The second-hand table                  | Night owl   | Dark grey / rust / beige            | A layered cardigan and a scarf, fingerless gloves, a loupe on a cord                                   |

### 4.2 The Mend (`MEND_STAFF`)

| Who                                 | Today                                        | Work costume to design                                                                                                 |
| ----------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Wren**, nurse on the desk         | Prop-kit raccoon tinted in scrubs colour     | Scrubs in the Mend's own teal (lighter than the Night Nurse's so they read apart), a lanyard, a pen torch, a fob watch |
| **Odo**, pharmacist                 | Prop-kit raccoon in a wood-coloured cardigan | A white pharmacy coat over the cardigan, glasses on a chain                                                            |
| **A doctor** (Lane 1 is adding one) | Not made                                     | A white coat over smart clothes, a stethoscope, a clipboard, the Mend's care mark on the pocket (never a red cross)    |
| Porters, cleaners, patients         | Not made                                     | Porter: a sage tunic. Cleaner: a tabard and gloves with a trolley. Patients: a hospital gown in pale blue, a wristband |

### 4.3 The crowd's working roles (`CITIZEN_ROLES`)

Each `WorkwearId` is a colour today. Each should be a garment on the shared
body, so it reads as clothing at street distance.

| Workwear id     | Colour today                 | Who wears it                                                                 | Garment to design                       |
| --------------- | ---------------------------- | ---------------------------------------------------------------------------- | --------------------------------------- |
| `hi-vis`        | Yellow                       | Early-shift workers                                                          | A hi-vis vest with two reflective bands |
| `trade-apron`   | Taupe                        | Stall traders, late traders, and every keeper by default (`KEEPER_WORKWEAR`) | A canvas bib apron with a pocket        |
| `service-coat`  | Slate blue                   | Long-shift workers                                                           | A knee-length work coat with buttons    |
| `porter-tabard` | Sage                         | Odd-jobs workers                                                             | A tabard, open at the sides             |
| `night-vest`    | Orange                       | Night-round workers                                                          | An orange vest with one band            |
| `desk-hours`    | (none: "wears its own coat") | Office workers                                                               | A lanyard and a jacket; that is enough  |

### 4.4 The cast still to be made, from the designs

The founder asked for these places complete with people. Every one needs a
costume. Grouped by who builds the place.

| Place                                                          | People and their costume                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Construction site** (Lane 7, next)                           | **Foreman**: white hard hat, hi-vis vest, a clipboard and a radio. **Labourers** (four): yellow hard hats, hi-vis vests, work gloves, tool belts, safety boots. **Crane operator**: hard hat, ear defenders. **Site security**: a dark jacket and a torch                                                                                                                       |
| **Courthouse** (Lane 7)                                        | **Judge**: a plain dark robe with a white collar band, **no wig** (a wig is country-specific). **Lawyers** (two): dark suits, a document case, a plain dark gown in court. **Clerk**: a cardigan, glasses, a stack of files. **Usher**: a black gown, a list. **Security at the door**: a dark uniform with the civic mark                                                      |
| **Ringtail Academy** (`SCHOOL.md`)                             | Students: a purple jumper or polo with a small gold crest patch. Bram the gateman: a navy jacket, a cap with the crest, a whistle. Teachers: their own clothes plus a lanyard; Basil in whites; Sprocket in a workshop coat and goggles on the head. Tilly the registrar: smart, a lanyard. Dot the canteen cook: whites and a hairnet. Mop the caretaker: a grey work coat     |
| **Airport** (`AIRPORT.md`)                                     | Check-in agents in each carrier's colours (Bandit Air: purple with a gold scarf or tie; Hopscotch: cream and coral; Lumen: navy and pale blue). Security officers: a pale shirt, dark trousers, the civic mark. Cabin crew in carrier colours. Pilots: a dark jacket with bands on the cuff, a cap. Ground crew: hi-vis, ear defenders. Ada at the info desk; Sol in the lounge |
| **Hotels** (`HOTELS.md`)                                       | Doorman: a long coat with brass buttons and a cap. Receptionists: the hotel's colour blazer. Porter: a waistcoat. Housekeepers: tunics and tabards. Marge at The Kip: a cardigan and an apron at once. Garnet the butler: a tailcoat                                                                                                                                            |
| **Police station, fire station** (Lane 1 and Lane 2)           | Police: a pale-blue shirt, a dark vest with the civic mark, a cap. Firefighters: a dark tunic with reflective bands, a helmet. Ambulance crew: green with the care mark                                                                                                                                                                                                         |
| **Restaurants, mall, supermarket, club, cinema, gym** (Lane 2) | Each place's own staff uniform in its own colours: a cap and polo for the chicken and burger places, a pizza cook's apron and cap, supermarket tabards, club security in black, a cinema usher's waistcoat, gym staff polos                                                                                                                                                     |
| **Homes, hotels and the street**                               | Delivery workers (a courier jacket in a delivery company's invented colours), movers (overalls), the bin crew (hi-vis), the car-wash crew (rubber aprons)                                                                                                                                                                                                                       |

---

## 5. Fixes to the existing art (no redesign)

1. **The Meter Man's chest patch** says "METER MAN". Replace with a dial
   pictogram (D: named landmarks only; clothing carries no words).
2. **The Influencer's hat label** carries lettering. A plain tab.
3. **The Gym Bro's and the Musician's trainers** carry a swoosh-shaped mark
   that reads as a real maker's. Our own mark or none.
4. **Shoes.** Every approved sheet but the Boss draws footwear. In game the
   default is barefoot (10 December). The founder to confirm which work
   costumes include footwear: this list proposes safety boots on the
   building site only, and the Night Nurse's clogs on the ward.
5. **The Night Nurse lives in Flat 3C** (`building/neighbours.ts`), while
   `HOMES.md` (ruled yes) gives her a one-bed near the Mend. One of the two
   changes; Lane 2 to pick when it builds homes.

---

## 6. How a work costume is made and worn

- **The approved look stays the character's own look.** Nothing above
  replaces an approved model.
- **A work costume is an outfit**, switched on at the start of a shift and
  off at the end (the crowd already has `workwear.at`: the stop in a role's
  day that is the job). Off duty, the character is in their own clothes.
- **Small pieces are wearables on sockets** (D-002): hard hats, hi-vis
  vests, aprons, tabards, lanyards, tool belts, headsets, stethoscopes,
  bags on the back. These Lane 7 can build now from the `garments.ts` cuts
  (`vest`, `apron`, `helmet`, `peakedCap`) and new cuts (`tabard`,
  `hardHat`, `lanyard`, `toolBelt`, `whiteCoat`, `gown`).
- **Full costumes** (the Boss's site suit, the judge's robe, the doctor's
  coat, the keepers as real people) need art. The founder designs them
  from this list; Lane 3 models them (Meshy stays with Lane 3).
- **Keepers and staff** get a body: either a raccoon from the shared rig in
  their own fur colour (as `KeeperLook.fur` already says) or a townsfolk
  body, with the work costume as garments. That alone fixes the "coloured
  block behind a counter" at every venue.

---

## 7. What Lane 7 builds next, from this list

1. The work-costume garments on sockets (hard hat, hi-vis vest, tabard,
   apron, lanyard, tool belt, white coat), with tests that each sits on its
   socket on every body.
2. Keepers drawn as real raccoons in their work costumes behind their
   counters.
3. `CAST-AT-WORK.md`: a workplace and a schedule for every character above.
4. The construction site with its crew in costume.
5. The courthouse with its people in costume.
6. The interior upgrade.

---

## 8. Update, Lane 22, 14 December late night

People at work and costumes moved from Lane 7 to Lane 22. Section 7's list is
now Lane 22's queue, and `CAST-AT-WORK.md` is the workplace and rota design.

- **Done:** `CAST-AT-WORK.md` (item 3 above), with every character's workplace,
  rota and side job as data in `packages/content/src/atwork/` and pure rota
  rules in `packages/sim/src/atwork/`.
- **Costumes added on sockets** (`work/kit.ts`): `site-visitor`,
  `site-security`, `mend-desk`, `door-security`, `kitchen`, `court-bench`,
  `court-usher`, `court-counsel`, `court-clerk`, `caretaker-belt`, `staff-pass`,
  from five new pieces drawn with the existing kit cuts (a security tabard, a
  kitchen apron, the Mend tunic, the court gown, the usher's gown).
- **Footwear, read as the ruling says:** safety boots are worn _on the
  building site_, so everybody on it wears them: the crew, the foreman, the
  Boss on his visits and the night patrol. Clogs stay the Night Nurse's alone.
- **The Night Nurse** keeps Flat 3C and works the Mend's night desk,
  Monday to Thursday, 19:00 to 07:00.
- Still waiting for the founder's art: the full costumes (the Boss's site
  suit, the judge's robe as a garment rather than a gown on the kit cut, the
  keepers as their own people).
