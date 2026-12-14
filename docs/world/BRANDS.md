# The brand bible

Lane 11, 14 December 2026, night. The founder: "brand shops, restaurants … complex plaza … things loaded and characters as workers there, many many many places more to add and make name". `docs/BUILD-FLOW.md` ruling 5: real chains are inspiration for the **category** only, and every brand is ours.

Late night, the next-gen brief (`docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md`, §2 and §12) adds three asks this bible now answers: **competing businesses in the major categories**, a **catalogue that records names, logos, colours and designs** so a brand looks the same in every place, and an identity that runs **from the map to the shopfront, the menu, the packaging and the phone**. There are 50 brands on one standard: 40 new ones, Lane 13's 3 nightlife venues entered here (Thin Air, Loud Neighbours, Small Hours), and the Row's 7.

**The data is `packages/content/src/brands/`.** This page explains it and lists what is in it. If the two disagree, the code is the source of truth: everything from "Every brand" down is written from it by `pnpm brands:doc`. Every brand passes `brands.test.ts`, so a hand edit that breaks a rule below fails the build. The review sheet of every mark and sign, by day and by night, is `pnpm brands:board`, which writes `docs/screens/commerce/brand-board-*.png`.

## The rules every brand keeps

1. **Ours, start to finish.** It has an invented name, read the same in every country, with no slang a country owns. Its mark is drawn by us from circles, rings, rectangles and polygons in a 100 x 100 box (`MarkShape`). There is no imported picture, no font and no traced logo, and a mark never carries letters (tested). There is no real chain's name, mark, mascot, colour pairing or shopfront layout. Real chains are where we looked to learn what a fried-chicken counter needs, and nothing more. While choosing, each name was checked by hand against the big chains of its category, and against the names players already know (tested against places, venues, keepers, catalogue lines and the lexicon). Names dropped for being too close to a real business: a fashion name used by a boutique franchise, and an arcade name used by a bar-arcade.
2. **Honest prices.** Every price is a whole Coin in minor units. Prices are calibrated against the purse the rest of the game uses: a chore pays 45, a day's work about 264, rent is 1,200 a week, the market's chicken box is 44. A combo is always cheaper than its parts (tested). A free thing is free only where it is free in life: asking the pharmacist, a cash machine, a test drive.
3. **One purchase path.** A menu line is a buyable (`buyables.ts` asks `brandMenuLine`), so it is bought with `buyItem` from the one wallet like everything else. A shop's shelves are slices of the one catalogue, never a list of its own. Services carry a price and a duration on the sim clock. They are wired to the wallet in the venue work (Lane 11, item 3).
4. **People work there.** Every brand lists its roles, how many are on in a busy hour and what each one does, so Lane 1's people-in-a-place system has the jobs it needs to staff the place.
5. **Uniforms are wearables on sockets** (`DECISIONS.md` D-002): polo, apron, cap, visor, tabard, headset and so on, in the brand's own colours. **Never shoes.** The cast is barefoot by default, and safety boots are for the building site only (tested).
6. **Every front is framed in its own material** (`signage.finish`), as each unit is in the 14 December atrium reference, and the street shows many (tested: at least eight finishes, none on more than a quarter of the brands).
7. **Signs are readable and glow at night.** The letters stand against the sign face at 3:1 or better (tested, WCAG contrast). Each brand names how its sign is lit: neon, face-lit, backlit lightbox, halo letters, spot-lit or unlit. That one field decides its night identity (`ref-night-corner-cafe.jpg`). Neon belongs to Lampside, as its district card says.
8. **The Row's own shops keep their names.** The Late Shelf, The Green Crate, Second Thread, Nail and Bucket, Market Hall, The Long Room and The Short Lease are on the same standard as the new brands (mark, sign, palette, staff, uniform). Their stock and hours stay their venue's own, and the hours are read from the venue so the sign cannot lie (tested).

## What a brand is (`Brand`, in `brands/types.ts`)

| Field                              | What it holds                                                                                                                                            |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `name`, `sector`, `category` | Stable id, the name on the sign, food, shop or leisure, the kind of place                                                                                |
| `tagline`                          | Twelve words or fewer                                                                                                                                    |
| `packaging`                        | What leaves the shop with you: box, cup, bag, receipt                                                                                                    |
| `interior`                         | The room, in a line, for Lane 7's interior kit to match with a named style                                                                               |
| `mark`                             | The idea in words, and the shapes that draw it                                                                                                           |
| `palette`                          | Primary, secondary, accent, ink and paper, as `#rrggbb`                                                                                                  |
| `signage`                          | Sign kind (and a second sign), lettering style, case, letter colour, night light, what else is on the front                                              |
| `format`                           | How it serves: counter, table service, aisles and tills, chair service, ticketed, door and bar, forecourt, showroom, hall of counters, hatch, front desk |
| `district`                         | Where its first branch stands                                                                                                                            |
| `hours`                            | Minutes of the day; past midnight is allowed; equal means never shut                                                                                     |
| `staff`                            | Roles, counts and duties                                                                                                                                 |
| `uniform`                          | Pieces, the two cloth colours, a note                                                                                                                    |
| `menu` / `shelves` / `services`    | What it sells (at least one)                                                                                                                             |
| `vehicles`, `tenants`, `venueId`   | The dealer's floor, the food court's counters, the venue an established shop trades as                                                                   |

## One mark, every surface (R-33, `brands/pipeline.ts`)

A brand's mark is one vector, the `shapes` list. Every other version of it is made from that list by code, so no surface can drift from another and no version is drawn by hand twice.

| Version          | Function                          | Where it is used                                                                                                                                                                                                                                               |
| ---------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Full colour      | `markSvg(brand)`                  | Menu boards, cups, packaging, the map's place panel, ads                                                                                                                                                                                                       |
| Sign face, day   | `signSvg(brand, 'day')`           | The shopfront sign texture, 512 x 128: the mark on a paper tile, the name in the brand's lettering                                                                                                                                                             |
| Sign face, night | `signSvg(brand, 'night')`         | The same face as its light type has it after dark: neon on black with a glow, halo letters on a dimmed face, a spot-lit face with a wash from above, an unlit face gone dark. Face-lit and backlit signs keep their day colours, because the face is the light |
| Sign atlas       | `signAtlas(brands)`               | One power-of-two texture per district, the same layout by day and by night, so a sign changes texture and never geometry. It refuses a list that does not fit                                                                                                  |
| Flat, interface  | `flatMarkSvg(brand, 'interface')` | Icons in the HUD and the phone: the ink is `currentColor`, the ground is clear, so a screen tints it like any icon                                                                                                                                             |
| Flat, receipt    | `flatMarkSvg(brand, 'receipt')`   | The till receipt and the order history, black on white                                                                                                                                                                                                         |
| Flat, uniform    | `flatMarkSvg(brand, 'uniform')`   | The chest mark and cap badge, in the uniform's trim on its main cloth                                                                                                                                                                                          |

**Usage rules**, the same for every brand:

1. **Clear space.** Nothing stands closer to a mark than a tenth of its width. The sign face keeps that by drawing the mark on its own tile.
2. **Smallest size.** A full-colour mark is never drawn under 24 px; below that the flat version is used. An interface icon is never under 16 px.
3. **No changes.** A mark is never stretched, recoloured outside its own palette, outlined, rotated or given a shadow. Night glow comes from the pipeline, not from a hand edit.
4. **Two colours means the flat split.** Where a surface prints only two colours, the flat version is used, never a full-colour mark with colours dropped. The split keeps the figure: shapes nearer the darkest colour print and the rest cut through, unless a brand sets `mark.flat` by hand (Crumbcoat, Bunline, Drip Theory, Pearlwell, The Ninth Course, Late Bloom). A flat mark that prints its own backdrop always has something cut from it (tested).
5. **The name is always the sign text,** in the brand's case and lettering (`signText`), never retyped.

`pnpm brands:board` draws every version of every brand on one sheet, and writes the full day and night atlases (`docs/screens/commerce/sign-atlas-day.png`, `sign-atlas-night.png`).

## Who builds what (R-31, and the late-night lanes)

- **Shopfronts:** Lane 10's facade kit (`content/building/kit.ts`) owns a shopfront slot in each building. Lane 11 fills it: the sign from this pipeline, the front's dressing and the door. Neither lane edits the other's files.
- **Interiors:** built on Lane 7's interior kit (`content/interior/`, `InteriorDef.style`, the `partition` wall). Each brand's `interior` line is the brief for which named style it uses. New styles are asked of Lane 7 through the coordinator.
- **Clubs and bars** (The Deep End, Half Measures) are built and run by **Lane 13, nightlife**. Their name, mark, palette, sign and uniform stay here, and Lane 13 takes them through the coordinator. Lane 13's own three (Thin Air, Loud Neighbours, Small Hours) are entered here from its data. A test holds all five equal in both files: id, name, tagline, palette, mark, hours, lettering, every menu line id and price, and the entry and booking prices.
- **The mall interior** (atrium, floors, escalators, lifts, food court hall, cinema lobby, services) is **Lane 20's**. Lane 11's brands fill its shop units, and Lane 11 keeps the plaza outside, the retail street and every restaurant and shop.
- **The cinema's showings, the arcade and the gym's workouts** are Lane 18's activities. Quiet Please, Tilt Hall and Sweat Equity are the brands those activities happen in; the till and the shop floor stay Lane 11's.

## For the other lanes

- **Lane 10:** every brand needs a shopfront slot, sized by its `format`. Counters are 6 to 9 m wide. Table service, aisles and showrooms need 12 m or more, and the supermarket, Nestwell, Plumb Line and Keyturn Motors are big boxes. The sign kinds (`fascia-letters`, `lightbox`, `blade`, `neon`, `totem`, `awning-print`, `canopy`) are the pieces the facade has to carry.
- **Lane 7:** the uniform pieces are the socket wearables to build. The interiors follow `format`.
- **Lane 1:** `staff` is the list of jobs for people-in-a-place. Customers queue at counters and sit at tables.
- **Lane 12:** Keyturn Motors holds the car floor and The Short Lease keeps the small wheels. Last Drop is the fuel station, with prices for fuel and charging. The makers' tier price factors are in `MAKER_TIER_PRICE`.
- **Lane 19:** the twelve vehicle makers at the end of this page (`brands/makers.ts`), seven for cars and five for two wheels across four tiers, each with a badge, a design language, a light signature and where it is sold. Name and design the models against them; a model id starts with its maker's id.
- **Lane 5:** the brand palette tints the counter screen (the "choices look like the place" rule), on the neutral base.
- **Lane 2:** the `district` field says where each first branch goes. The plaza complex is in Tower Quay (`docs/design/PLAZA-COMPLEX.md`). The pedestrian retail street (`linden-walk`, a working name) holds Slow Pour, Off The Rail, Toe Room and Pocket Stop from the first day, with more branches set out in `docs/design/RETAIL-STREET.md`.
- **Lane 15:** the map's place panel shows the full-colour mark and the name from `signText`; the destination registry keys a branch by its brand id.
- **Lane 13:** clubs and bars, as above.

<!-- Everything below is written by `pnpm brands:doc`. Edit the data, not this. -->

## Every brand

| Brand            | Category       | District         | Tagline                                               | Hours          |
| ---------------- | -------------- | ---------------- | ----------------------------------------------------- | -------------- |
| Crumbcoat        | fried-chicken  | tower-quay-plaza | Crunch first. Questions later.                        | 10:00 to 23:00 |
| Ember Wing       | fried-chicken  | lampside         | Hot, hotter, and please sign here.                    | 12:00 to 02:00 |
| Bunline          | burgers        | tower-quay-plaza | Two buns. One plan.                                   | 10:30 to 23:00 |
| Doughwheel       | pizza          | tower-quay-plaza | Round. Hot. Already on its way.                       | 11:00 to 23:30 |
| Grindshift       | coffee         | tower-quay       | For the shift before the shift.                       | 06:30 to 19:00 |
| Proof Hour       | bakery         | market-row       | Up before you. Every single day.                      | 06:00 to 16:00 |
| Long Pull        | noodles        | tower-quay-plaza | Slurping is the house style.                          | 11:00 to 22:30 |
| Coalyard Grill   | grill-house    | old-lanes        | Slow fire. Fast plates.                               | 12:00 to 23:00 |
| Drip Theory      | ice-cream      | tower-quay-plaza | Eat it before physics does.                           | 11:00 to 22:00 |
| Pearlwell        | bubble-tea     | tower-quay-plaza | Chew your drink. It is allowed.                       | 11:00 to 22:00 |
| Pulp Mill        | juice-bar      | tower-quay-plaza | Pressed while you wait. Smugness free.                | 08:00 to 20:00 |
| Forkyard         | food-court     | tower-quay-plaza | Eight kitchens. One argument about where to sit.      | 10:00 to 23:00 |
| The Ninth Course | fine-dining    | hillcrest        | Small plates. Big bill. Worth it once.                | 18:00 to 23:30 |
| Aisle Nine       | supermarket    | tower-quay-plaza | Whatever it is, it is in aisle nine.                  | 07:00 to 22:00 |
| Still Open       | convenience    | market-row       | Open when you finally remember.                       | open all hours |
| Well Kept        | pharmacy       | market-row       | Ask the pharmacist. Then ask again.                   | 08:00 to 21:00 |
| Fullbar          | electronics    | tower-quay-plaza | Charged, connected, slightly overpriced.              | 10:00 to 21:00 |
| Laceway          | sportswear     | tower-quay-plaza | Fast shoes. Legs sold separately.                     | 10:00 to 21:00 |
| Mirror Test      | fashion        | tower-quay-plaza | Passes the mirror. Fails the budget.                  | 10:00 to 21:00 |
| Velvet Hour      | beauty         | tower-quay-plaza | Look like you slept.                                  | 10:00 to 21:00 |
| Nestwell         | home-furniture | ring-road        | Flat-packed. Fully argued over.                       | 10:00 to 20:00 |
| Plumb Line       | hardware       | ring-road        | Straight answers for crooked shelves.                 | 07:00 to 20:00 |
| Dog-Ear Books    | bookshop       | old-lanes        | Read it here. Buy it anyway.                          | 09:00 to 20:00 |
| Late Bloom       | florist        | larkhill         | Flowers for when you forgot.                          | 08:00 to 19:00 |
| Short Back       | barber         | market-row       | Short back. Long chat.                                | 09:00 to 19:00 |
| The Lint Trap    | laundromat     | market-row       | Clean clothes. One sock tax.                          | 06:00 to 23:00 |
| Quiet Please     | cinema         | tower-quay-plaza | Phones off. Popcorn loud.                             | 11:00 to 00:30 |
| The Deep End     | club           | lampside         | Dance first. Regret at breakfast.                     | 22:00 to 04:00 |
| Half Measures    | bar            | lampside         | Full glasses. Half decisions.                         | 16:00 to 01:00 |
| Sweat Equity     | gym            | tower-quay       | The only investment that hurts on purpose.            | 06:00 to 22:00 |
| Tilt Hall        | arcade         | lampside         | Lose gracefully. Then lose again.                     | 12:00 to 01:00 |
| Copperhold       | bank           | tower-quay       | We count it twice so you do not have to.              | 09:00 to 17:00 |
| Last Drop        | fuel           | ring-road        | Fill up. Grab a pie. Get gone.                        | open all hours |
| Keyturn Motors   | car-dealer     | ring-road        | Sign here. Smell the new seats.                       | 09:00 to 19:00 |
| Slow Pour        | coffee         | linden-walk      | Worth the wait. Mostly.                               | 08:00 to 20:00 |
| Hotplate         | burgers        | larkhill         | Smashed flat. Priced flatter.                         | 11:00 to 22:00 |
| Off The Rail     | fashion        | linden-walk      | New look every week. Same wallet.                     | 10:00 to 20:00 |
| Toe Room         | shoes          | linden-walk      | Room for every toe. Even yours.                       | 10:00 to 20:00 |
| Pocket Stop      | kiosk          | linden-walk      | Small hatch. Everything you forgot.                   | 07:00 to 22:00 |
| The Overnight    | hotel          | tower-quay       | Clean sheets. Nobody else’s dishes.                   | open all hours |
| Thin Air         | lounge         | lampside         | Nine floors up. Keep your voice down.                 | 17:00 to 01:00 |
| Loud Neighbours  | live-music     | lampside         | Sorry about the noise. Not really.                    | 19:00 to 23:30 |
| Small Hours      | late-food      | lampside         | Open when the night gets hungry.                      | 20:00 to 05:00 |
| The Late Shelf   | convenience    | market-row       | Dearer than the market. Nearer than the market.       | 07:00 to 23:00 |
| The Green Crate  | supermarket    | market-row       | Crates, shelves, and a grocer who never haggles.      | 08:00 to 20:00 |
| Second Thread    | secondhand     | market-row       | Mornings only. Worn once by somebody, priced for you. | 08:00 to 13:00 |
| Nail and Bucket  | hardware       | market-row       | Whatever broke this morning, it is on this stall.     | 07:00 to 18:00 |
| Market Hall      | market         | market-row       | Cheapest food in the city. Bring your own bag.        | 06:00 to 16:00 |
| The Long Room    | home-furniture | market-row       | Sofas, lamps and pans, none of them cheap.            | 10:00 to 18:00 |
| The Short Lease  | car-dealer     | market-row       | Wheels, from a bicycle up. Nothing here bites.        | 09:00 to 19:00 |

## Food

### Crumbcoat

_Crunch first. Questions later._

- **Category:** fried-chicken. **Format:** counter-and-tables. **First branch:** tower-quay-plaza. **Hours:** 10:00 to 23:00.
- **Mark:** A drumstick in a rounded square, coated in crumb dots. (10 shapes; flat split set by hand.)
- **Packaging:** Ochre boxes with crumb dots, dark lids, folded paper bags. **Interior:** Ochre and dark wood, order screens, booths, heat lamps at the pass.
- **Palette:** primary `#e2a13a`, secondary `#2b1e16`, accent `#e4572e`, ink `#1e1611`, paper `#fff4e2`.
- **Signage:** fascia-letters with a blade, rounded-heavy lettering in lower case, secondary letters, halo at night, a painted frame. Ochre fascia, crumb-dot window band, order screens inside the glass.
- **Staff:** Till crew x2 (Takes the order, hands the receipt, calls the number); Fryer cook x2 (Coats, fries, rests, never rushes the oil); Packer x1 (Boxes it up, napkins in, lid shut, bag folded); Floor crew x1 (Clears trays, wipes tables, refills the straws); Shift lead x1 (Watches the screens and the queue at once).
- **Uniform:** polo, visor, apron, name-badge; secondary with primary trim. Dark polo, ochre visor, apron with crumb-dot hem.
- **Menu (Coins):** Three-piece box 46 · Crumb strips 38 · Crunch bun 42 · Sharing bucket 128 · Seasoned fries 16 · Crunch slaw 12 · Buttered corn 14 · Fountain fizz 10 · Hot fruit pie 13 · The full box 64.

### Ember Wing

_Hot, hotter, and please sign here._

- **Category:** fried-chicken. **Format:** counter. **First branch:** lampside. **Hours:** 12:00 to 02:00.
- **Mark:** Three stepped feathers making a wing, the top one a flame tip. (5 shapes.)
- **Packaging:** Black boxes with a flame stripe, wet wipes, sauce pots. **Interior:** Dark room, a neon heat scale on the wall, high stools.
- **Palette:** primary `#232326`, secondary `#f0532d`, accent `#ffc23a`, ink `#232326`, paper `#f7f2ea`.
- **Signage:** neon with a blade, condensed-caps lettering in upper case, secondary letters, neon at night, a black-steel frame. Black front, ember neon, a heat scale painted down the door.
- **Staff:** Counter x1 (Asks how hot. Asks again. Writes it down); Wing cook x2 (Fries, tosses in sauce, keeps the gloves on); Runner x1 (Calls names and hands over the boxes and wipes).
- **Uniform:** tee, bib-apron, beanie, gloves; primary with secondary trim. Black tee, ember bib apron, beanie, sauce gloves.
- **Menu (Coins):** Six wings 34 · Twelve wings 62 · Ember bun 40 · Dusted fries 15 · Milk cooler 12 · Lemon fizz 9 · Late box 52.

### Bunline

_Two buns. One plan._

- **Category:** burgers. **Format:** counter-and-tables. **First branch:** tower-quay-plaza. **Hours:** 10:30 to 23:00.
- **Mark:** A burger side-on as three stacked bars, a queue rope through it. (6 shapes; flat split set by hand.)
- **Packaging:** Cream wrappers, teal trays, a rope-stripe paper bag. **Interior:** Teal tiles, open grill window, long shared tables, a queue rope.
- **Palette:** primary `#1f7a7a`, secondary `#f3e3c3`, accent `#e5533c`, ink `#12302f`, paper `#fbf5e8`.
- **Signage:** lightbox with a blade, wide-geometric lettering in lower case, paper letters, face-lit at night, a tile frame. Teal tiles, a queue rope at the door, open grill window.
- **Staff:** Order point x2 (Takes the order and the doneness, prints the ticket); Grill cook x2 (Smashes, flips, melts the cheese on cue); Build station x1 (Stacks the bun in the order on the ticket); Floor crew x1 (Trays back, tables wiped, sauce pots topped up).
- **Uniform:** shirt, apron, cap, name-badge; primary with secondary trim. Teal work shirt, cream apron, teal cap.
- **Menu (Coins):** Single stack 36 · Double stack 48 · Garden stack 38 · Skin-on fries 15 · Onion rings 17 · Thick shake 19 · Fountain fizz 10 · Double meal 66.

### Doughwheel

_Round. Hot. Already on its way._

- **Category:** pizza. **Format:** counter-and-tables. **First branch:** tower-quay-plaza. **Hours:** 11:00 to 23:30.
- **Mark:** A pizza as a spoked wheel, one slice missing. (7 shapes.)
- **Packaging:** Square boxes with the wheel mark, stacked warm in the hatch. **Interior:** Wood-fired oven in view, a checked floor, a dough bench.
- **Palette:** primary `#5a2a4a`, secondary `#f2b84b`, accent `#e8613c`, ink `#2a1424`, paper `#fff6ea`.
- **Signage:** fascia-letters with a awning-print, slab lettering in title case, secondary letters, halo at night, a brick frame. Plum fascia, a glowing oven seen through the window.
- **Staff:** Counter x1 (Takes the order, the name and the address); Dough stretcher x1 (Stretches, sauces, scatters, never measures); Oven cook x1 (Turns the pies with the long paddle); Delivery rider x2 (Insulated bag on the back, helmet on, off).
- **Uniform:** tee, apron, cap; primary with secondary trim. Plum tee, flour-dusted apron, plum cap with gold peak.
- **Menu (Coins):** Plain cheese 44 · Garden wheel 50 · Three-meat wheel 58 · Slice of the day 14 · Garlic knots 13 · Bottled fizz 10 · Night in 60.

### Grindshift

_For the shift before the shift._

- **Category:** coffee. **Format:** counter. **First branch:** tower-quay. **Hours:** 06:30 to 19:00.
- **Mark:** A tilted coffee bean split by a stepped, gear-tooth line. (2 shapes.)
- **Packaging:** Brown kraft cups, a split-bean stamp, card sleeves. **Interior:** Timber slats, a stand-up window bar, one long counter.
- **Palette:** primary `#3b2a22`, secondary `#c9a27c`, accent `#5ba8a0`, ink `#1d1410`, paper `#f6eee4`.
- **Signage:** blade with a fascia-letters, monoline lettering in lower case, paper letters, backlit at night, a timber frame. Timber slat front, a stand-up bar in the window.
- **Staff:** Barista x2 (Grinds, pulls, steams, spells the name nearly right); Till x1 (Takes the order and the reusable cup).
- **Uniform:** shirt, bib-apron, name-badge; paper with primary trim. Pale shirt, dark leather-look bib apron.
- **Menu (Coins):** Black coffee 10 · Strong shot 9 · Milky coffee 14 · Foam top 15 · Iced coffee 16 · Pot of tea 11 · Big cookie 9 · Cheese toastie 22 · Commuter pair 20.

### Proof Hour

_Up before you. Every single day._

- **Category:** bakery. **Format:** counter-and-tables. **First branch:** market-row. **Hours:** 06:00 to 16:00.
- **Mark:** A loaf rising out of a clock ring, scored like clock hands. (6 shapes.)
- **Packaging:** Paper bags with a loaf window, string-tied cake boxes. **Interior:** Bread racks behind glass, a floury counter, the oven door open.
- **Palette:** primary `#f0d9b5`, secondary `#b5652f`, accent `#3e6e8e`, ink `#3a2618`, paper `#fffbf3`.
- **Signage:** awning-print with a blade, high-contrast-serif lettering in title case, ink letters, spot-lit at night, a timber frame. Flour-cream awning, loaves stacked on racks behind the window.
- **Staff:** Baker x2 (Shapes, proves, bakes; in since four, it shows); Counter x1 (Bags the bread, slices on request, gives change).
- **Uniform:** tunic, apron, hairnet; paper with secondary trim. White tunic, crust-brown apron, hairnet under a flour cloud.
- **Menu (Coins):** Sour loaf 18 · Bag of rolls 12 · Flaky roll 9 · Cinnamon swirl 11 · Slab cake 13 · Cheese bake 14 · Mug of tea 7 · Baker’s breakfast 20.

### Long Pull

_Slurping is the house style._

- **Category:** noodles. **Format:** counter-and-tables. **First branch:** tower-quay-plaza. **Hours:** 11:00 to 22:30.
- **Mark:** Three long strands lifted high out of a bowl. (6 shapes.)
- **Packaging:** Lidded navy bowls, chopsticks in a paper sleeve. **Interior:** Steam over the pass, counter stools, noodles pulled in view.
- **Palette:** primary `#14213d`, secondary `#f4f1e8`, accent `#f2a541`, ink `#0c1424`, paper `#f4f1e8`.
- **Signage:** fascia-letters with a blade, condensed-caps lettering in upper case, accent letters, halo at night, a black-steel frame. Navy front, a pulling counter in the window, steam on the glass.
- **Staff:** Noodle puller x1 (Pulls, folds, pulls again, in full view); Broth cook x1 (Ladles from the big pots, tops each bowl); Counter x1 (Orders, chopsticks, spoons, the little dish of chilli).
- **Uniform:** chef-jacket, apron, headband; primary with accent trim. Navy short jacket, cream apron, amber headband.
- **Menu (Coins):** Clear broth bowl 34 · Red broth bowl 38 · Dry tossed noodles 32 · Steamed dumplings 18 · Garlic greens 12 · Cold barley tea 8 · Bowl and six 46.

### Coalyard Grill

_Slow fire. Fast plates._

- **Category:** grill-house. **Format:** table-service. **First branch:** old-lanes. **Hours:** 12:00 to 23:00.
- **Mark:** A grill grate of four bars over a diamond of coal glow. (6 shapes.)
- **Packaging:** Brown paper parcels, a branded board, a tin cup. **Interior:** Brick and steel, an open charcoal grill, heavy timber tables.
- **Palette:** primary `#3a2f2a`, secondary `#b84a2b`, accent `#e9c46a`, ink `#1f1a17`, paper `#f3e9dc`.
- **Signage:** fascia-letters with a blade, stencil lettering in upper case, accent letters, spot-lit at night, a brick frame. Dark brick, steel fascia, an open fire seen past the bar.
- **Staff:** Host x1 (Greets at the door, walks you to the table); Server x3 (Takes the order, brings the plates, checks back once); Grill chef x2 (Works the open fire, rests the meat, plates it); Kitchen porter x1 (Washes up, carries crates, keeps the floor dry).
- **Uniform:** shirt, bib-apron, waistcoat; ink with secondary trim. Charcoal shirt, rust bib apron; chefs in dark jackets.
- **Menu (Coins):** Flame steak 96 · Half chicken 64 · Ember skewers 52 · Grilled veg plate 48 · Thick chips 16 · Charred salad 14 · House lemonade 12 · Burnt cream pot 18.

### Drip Theory

_Eat it before physics does._

- **Category:** ice-cream. **Format:** counter. **First branch:** tower-quay-plaza. **Hours:** 11:00 to 22:00.
- **Mark:** A scoop on a cone, one drip escaping down the side. (4 shapes; flat split set by hand.)
- **Packaging:** Mint tubs, pink spoons, a drip sticker on every lid. **Interior:** Mint walls, a freezer counter of tubs, bright stools.
- **Palette:** primary `#9ed9cf`, secondary `#f7a8b8`, accent `#5b3a8c`, ink `#2d1e44`, paper `#fff8f2`.
- **Signage:** lightbox with a blade, rounded-heavy lettering in lower case, accent letters, face-lit at night, a painted frame. Mint and pink tiles, a glass cabinet of tubs in view.
- **Staff:** Scooper x2 (Offers a taste, scoops, wipes the glass after).
- **Uniform:** polo, apron, visor; primary with secondary trim. Mint polo, pink apron, mint visor.
- **Menu (Coins):** One scoop 9 · Two scoops 15 · Tall sundae 24 · Ice cream shake 17 · Cup of water 1.

### Pearlwell

_Chew your drink. It is allowed._

- **Category:** bubble-tea. **Format:** counter. **First branch:** tower-quay-plaza. **Hours:** 11:00 to 22:00.
- **Mark:** A tall cup, five dark pearls at the bottom, a slanted straw. (8 shapes; flat split set by hand.)
- **Packaging:** Sealed cups with a printed film, wide straws, a carry loop. **Interior:** Pale wood, a wall of tea tins, a shaker station.
- **Palette:** primary `#c9b59a`, secondary `#2a1f1a`, accent `#7cc6a4`, ink `#2a1f1a`, paper `#fff9f0`.
- **Signage:** lightbox, monoline lettering in lower case, secondary letters, backlit at night, a timber frame. Milk-tea panels, a wall of shaker cups behind the counter.
- **Staff:** Shaker x2 (Pearls in, tea in, shake, seal, poke); Till x1 (Asks sweetness and ice. Writes it on the lid).
- **Uniform:** tee, apron, cap; paper with accent trim. Cream tee, sage apron, sage cap.
- **Menu (Coins):** Pearl milk tea 16 · Brown sugar milk 18 · Fruit green tea 15 · Green milk tea 17 · Popcorn chicken 14.

### Pulp Mill

_Pressed while you wait. Smugness free._

- **Category:** juice-bar. **Format:** counter. **First branch:** tower-quay-plaza. **Hours:** 08:00 to 20:00.
- **Mark:** A citrus half as a mill wheel, segments for paddles, one leaf. (7 shapes.)
- **Packaging:** Clear bottles, orange caps, a pulp-wheel label. **Interior:** Crates of fruit, a press behind glass, a standing bar.
- **Palette:** primary `#f28c28`, secondary `#6ba539`, accent `#f9e04b`, ink `#2b3a1e`, paper `#fffbea`.
- **Signage:** fascia-letters, rounded-heavy lettering in lower case, ink letters, halo at night, a painted frame. Pale wood, crates of fruit stacked by the press.
- **Staff:** Presser x2 (Chops, presses, pours, rinses the press).
- **Uniform:** tee, apron, headband; secondary with primary trim. Leaf-green tee, orange apron, headband.
- **Menu (Coins):** Pressed orange 14 · Green press 17 · Berry blend 16 · Ginger shot 7 · Fruit bowl 22.

### Forkyard

_Eight kitchens. One argument about where to sit._

- **Category:** food-court. **Format:** hall-of-counters. **First branch:** tower-quay-plaza. **Hours:** 10:00 to 23:00.
- **Mark:** Four fork tines that are also the posts of a yard gate. (7 shapes.)
- **Packaging:** Each counter its own, on one shared tray with a fork. **Interior:** A ring of counters, long tables in the middle, tray returns.
- **Palette:** primary `#2d3142`, secondary `#eadbc8`, accent `#ef8354`, ink `#1b1e28`, paper `#f7f3ee`.
- **Signage:** totem with a fascia-letters, wide-geometric lettering in upper case, paper letters, backlit at night, a glass frame. Hanging directory boards over every counter, tray stations at the aisles.
- **Staff:** Hall host x1 (Answers where is it, points, smiles); Tray clearer x3 (Clears trays, wipes tables, sorts the bins); Security x1 (Walks the hall, keeps the peace, finds lost children); Cleaner x1 (Mops spills before anyone slips in them).
- **Uniform:** polo, tabard, lanyard; primary with accent trim. Slate polo, coral tabard, lanyard with a hall pass.
- **Menu (Coins):** Bottled water 5 · Can of fizz 8.
- **Counters:** Crumbcoat, Bunline, Doughwheel, Long Pull, Pearlwell, Pulp Mill, Drip Theory, Grindshift.

### The Ninth Course

_Small plates. Big bill. Worth it once._

- **Category:** fine-dining. **Format:** table-service. **First branch:** hillcrest. **Hours:** 18:00 to 23:30.
- **Mark:** Nine small brass dots set in a circle round one plate. (10 shapes; flat split set by hand.)
- **Packaging:** No bags. Leftovers leave in a plain cream box. **Interior:** Low light, linen, an open pass, nine courses on cards.
- **Palette:** primary `#101820`, secondary `#c5a880`, accent `#7a1e2c`, ink `#101820`, paper `#f5f1e9`.
- **Signage:** fascia-letters, high-contrast-serif lettering in title case, secondary letters, halo at night, a dark-stone frame. Black stone, brass letters, curtains half drawn on candlelight.
- **Staff:** Front of house x1 (Checks the booking, takes the coat, seats you); Server x3 (Explains every plate as if it were a painting); Drinks steward x1 (Pours, describes, never judges. Visibly); Head chef x1 (Plates with tweezers, sends nothing out unchecked); Line cook x2 (Prepares each course to the second).
- **Uniform:** shirt, waistcoat, bow-tie, apron; primary with secondary trim. Black waistcoat, brass bow tie, long black apron.
- **Menu (Coins):** Nine-course tasting 320 · Three-course supper 180 · Drinks pairing 120 · Sparkling water 9 · Small sweets 24.

## Shops

### Aisle Nine

_Whatever it is, it is in aisle nine._

- **Category:** supermarket. **Format:** aisles-and-tills. **First branch:** tower-quay-plaza. **Hours:** 07:00 to 22:00.
- **Mark:** Nine aisles from above as a three-by-three grid, one lit. (9 shapes.)
- **Packaging:** Orange carrier bags, the grid mark, long printed receipts. **Interior:** Wide numbered aisles, a fresh section, staffed tills and self-scan.
- **Palette:** primary `#e86a33`, secondary `#24405a`, accent `#8bc34a`, ink `#24405a`, paper `#ffffff`.
- **Signage:** fascia-letters with a totem, wide-geometric lettering in title case, paper letters, face-lit at night, a glass frame. Full-height glass, trolley bay, fruit stacked inside the doors.
- **Staff:** Cashier x3 (Scans, bags, asks about the loyalty card); Shelf filler x2 (Faces the shelves, rotates the dates, flattens boxes); Deli counter x1 (Slices, weighs, wraps, labels); Trolley collector x1 (Brings the trolleys in from the car park); Duty manager x1 (Opens a till when the queue passes five).
- **Uniform:** polo, gilet, name-badge; secondary with primary trim. Navy polo, tangerine gilet, name badge.
- **Shelves:** produce 22 (spread), pantry 20 (spread), readymade 14 (spread), drink 12 (spread), cleaning 10 (cheap), beauty 8 (cheap); price x0.9; 88 lines from the catalogue, always stocking fresh-milk, eggs-dozen, block-cheese, butter-block, cooking-oil.

### Still Open

_Open when you finally remember._

- **Category:** convenience. **Format:** aisles-and-tills. **First branch:** market-row. **Hours:** open all hours.
- **Mark:** A crescent moon over a shop door with its light still on. (5 shapes.)
- **Packaging:** Indigo bags, a moon stamp, receipts that curl. **Interior:** Bright tight aisles, a fridge wall, a hot food warmer.
- **Palette:** primary `#283593`, secondary `#ffd166`, accent `#ef476f`, ink `#1a1f4a`, paper `#fffdf5`.
- **Signage:** lightbox with a blade, rounded-heavy lettering in title case, secondary letters, backlit at night, a painted frame. Indigo lightbox, posters of this week’s deals, a lit fridge wall.
- **Staff:** Night clerk x1 (Serves, restocks, watches the door, never sleeps); Stocker x1 (Fills the fridges at three in the morning).
- **Uniform:** polo, lanyard; primary with secondary trim. Indigo polo, yellow lanyard.
- **Shelves:** pantry 10 (cheap), drink 10 (cheap), readymade 8 (cheap), cleaning 5 (cheap), tech 4 (cheap); price x1.3; 38 lines from the catalogue, always stocking fresh-milk.

### Well Kept

_Ask the pharmacist. Then ask again._

- **Category:** pharmacy. **Format:** browse-and-till. **First branch:** market-row. **Hours:** 08:00 to 21:00.
- **Mark:** A leaf folded into a drop, one small dot for a dose. (4 shapes.)
- **Packaging:** White paper bags with a leaf, sealed at the fold. **Interior:** Bright shelves, a quiet consultation corner, a counter with a screen.
- **Palette:** primary `#2a9d8f`, secondary `#e9f5f2`, accent `#f4a261`, ink `#163c38`, paper `#ffffff`.
- **Signage:** fascia-letters with a blade, monoline lettering in title case, paper letters, face-lit at night, a white-stone frame. Teal fascia, a leaf-drop blade sign, frosted consulting-room window.
- **Staff:** Pharmacist x1 (Answers questions, checks doses, signs things off); Counter assistant x2 (Finds it on the shelf, rings it through).
- **Uniform:** tunic, name-badge; secondary with primary trim. Pale tunic with teal piping; pharmacist adds a white coat.
- **Services (Coins, sim minutes):** Ask the pharmacist 0, 5 min · Health check 25, 15 min.
- **Shelves:** beauty 18 (spread), cleaning 4 (cheap); price x1.05; 22 lines from the catalogue, always stocking toothpaste-tube, sun-cream, face-wash.

### Fullbar

_Charged, connected, slightly overpriced._

- **Category:** electronics. **Format:** browse-and-till. **First branch:** tower-quay-plaza. **Hours:** 10:00 to 21:00.
- **Mark:** Five rising signal bars, the last one full and lit. (5 shapes.)
- **Packaging:** Slim boxes, the signal-bar mark, a cable tie. **Interior:** Dark floor, lit demo tables, a repair bench at the back.
- **Palette:** primary `#111827`, secondary `#3ddc97`, accent `#5b8def`, ink `#111827`, paper `#f3f4f6`.
- **Signage:** lightbox, wide-geometric lettering in lower case, secondary letters, backlit at night, a black-steel frame. Graphite glass, demo tables, a wall of screens all on.
- **Staff:** Floor advisor x2 (Demos the phones, explains the plans, slowly); Repair bench x1 (Swaps screens and batteries while you wait); Till x1 (Takes payment, prints the receipt, bags the box).
- **Uniform:** tee, lanyard; primary with secondary trim. Graphite tee with a green bar at the hem.
- **Services (Coins, sim minutes):** Screen repair 90, 40 min · Battery swap 60, 30 min.
- **Shelves:** tech 30 (spread); price x1.08; 30 lines from the catalogue.

### Laceway

_Fast shoes. Legs sold separately._

- **Category:** sportswear. **Format:** browse-and-till. **First branch:** tower-quay-plaza. **Hours:** 10:00 to 21:00.
- **Mark:** Two lace eyelets with a lace crossing between them. (7 shapes.)
- **Packaging:** Shoeboxes in crossed-lace print, drawstring bags. **Interior:** A shoe wall, a strip of test track, benches to lace up.
- **Palette:** primary `#1d3557`, secondary `#a8dadc`, accent `#f77f00`, ink `#0e1b2c`, paper `#f1faee`.
- **Signage:** fascia-letters with a lightbox, condensed-caps lettering in upper case, paper letters, halo at night, a black-steel frame. Navy front, a lit shoe wall, a short running track floor.
- **Staff:** Fitter x2 (Measures, fetches sizes from the back, laces them up); Stockroom x1 (Finds the other size. Always the other size); Till x1 (Rings it through, offers the bag).
- **Uniform:** tee, bomber, lanyard; primary with accent trim. Navy tee, track bomber with an orange zip.
- **Shelves:** footwear 14 (spread), clothing 10 (spread), headwear 4 (spread); price x1.1; 29 lines from the catalogue, always stocking track-top, hooded-top.

### Mirror Test

_Passes the mirror. Fails the budget._

- **Category:** fashion. **Format:** browse-and-till. **First branch:** tower-quay-plaza. **Hours:** 10:00 to 21:00.
- **Mark:** A tall arched mirror split down the middle into light and dark. (5 shapes.)
- **Packaging:** Stiff black bags, rope handles, tissue folded twice. **Interior:** Polished floor, few rails, many mirrors, a quiet doorman.
- **Palette:** primary `#f2e8df`, secondary `#1c1c1c`, accent `#c08497`, ink `#1c1c1c`, paper `#ffffff`.
- **Signage:** fascia-letters, high-contrast-serif lettering in upper case, secondary letters, spot-lit at night, a dark-stone frame. Stone front, deep window with posed mannequins, fitting-room arch.
- **Staff:** Stylist x2 (Pulls sizes, says it suits you, sometimes means it); Fitting rooms x1 (Counts items in and out, hangs the rejects); Till x1 (Removes the tags, folds in tissue).
- **Uniform:** shirt, blazer, name-badge; secondary with accent trim. Black shirt and blazer, rose pin badge.
- **Shelves:** clothing 20 (dear), accessory 10 (dear), headwear 6 (dear); price x1.12; 36 lines from the catalogue.

### Velvet Hour

_Look like you slept._

- **Category:** beauty. **Format:** browse-and-till. **First branch:** tower-quay-plaza. **Hours:** 10:00 to 21:00.
- **Mark:** An hourglass whose top bulb is a lipstick tip. (5 shapes.)
- **Packaging:** Plum pouches, a sand-timer seal, sample sachets. **Interior:** Make-up stations, ring lights, a soft sofa to wait on.
- **Palette:** primary `#5e2b4f`, secondary `#e8c7c8`, accent `#d4a373`, ink `#2e1527`, paper `#fff7f5`.
- **Signage:** fascia-letters with a blade, high-contrast-serif lettering in title case, secondary letters, halo at night, a brass frame. Plum lacquer front, lit tester bars, mirrors with bulb surrounds.
- **Staff:** Make-up artist x2 (Tries it on you, hands you the mirror); Till x1 (Wraps it, bags it, offers samples).
- **Uniform:** tunic, apron, name-badge; ink with accent trim. Deep plum tunic, brush belt apron.
- **Services (Coins, sim minutes):** Counter makeover 45, 30 min.
- **Shelves:** beauty 20 (dear); price x1.1; 20 lines from the catalogue, always stocking perfume-bottle, make-up-kit.

### Nestwell

_Flat-packed. Fully argued over._

- **Category:** home-furniture. **Format:** showroom. **First branch:** ring-road. **Hours:** 10:00 to 20:00.
- **Mark:** A house outline whose walls are woven like a nest. (5 shapes.)
- **Packaging:** Flat-pack boxes with the nest mark, big blue bags. **Interior:** Room sets in a loop, a cafe, the warehouse at the end.
- **Palette:** primary `#7c9473`, secondary `#e8dccb`, accent `#c56e4e`, ink `#2f3a2c`, paper `#fbf8f3`.
- **Signage:** totem with a fascia-letters, rounded-heavy lettering in lower case, paper letters, face-lit at night, a timber frame. Big-box sage cladding, room sets visible through the glass.
- **Staff:** Room planner x2 (Measures your room in their head. Usually right); Warehouse x2 (Pulls flat boxes from the high racks); Till x2 (Takes the order, books the van).
- **Uniform:** polo, gilet, name-badge; primary with accent trim. Sage polo, oat gilet with a tape measure pocket.
- **Services (Coins, sim minutes):** Van delivery 60, 120 min.
- **Shelves:** furniture 18 (spread), homeware 14 (cheap), kitchen 12 (cheap), bedding 8 (spread); price x0.96; 52 lines from the catalogue.

### Plumb Line

_Straight answers for crooked shelves._

- **Category:** hardware. **Format:** aisles-and-tills. **First branch:** ring-road. **Hours:** 07:00 to 20:00.
- **Mark:** A plumb bob hanging dead true on its line. (4 shapes.)
- **Packaging:** Brown paper bags, the plumb mark, a key-cutting tag. **Interior:** Tall racking, a key-cutting bench, paint mixed to order.
- **Palette:** primary `#4a5d6e`, secondary `#f2b134`, accent `#d1495b`, ink `#1c2630`, paper `#f5f5f0`.
- **Signage:** fascia-letters with a totem, slab lettering in upper case, secondary letters, face-lit at night, a painted frame. Steel-grey shed, timber stacked under a canopy, trade counter door.
- **Staff:** Trade counter x1 (Knows every screw by its size and thread); Timber cutter x1 (Cuts to length, sands the end, no charge); Aisle help x2 (Walks you to the thing, not just points); Till x1 (Rings it up, finds a box for it).
- **Uniform:** polo, apron, tool-belt; primary with secondary trim. Steel polo, amber canvas apron, measuring tape on the belt.
- **Services (Coins, sim minutes):** Key cutting 12, 10 min.
- **Shelves:** tools 28 (spread), cleaning 10 (spread), tech 6 (cheap); price x0.92; 44 lines from the catalogue.

### Dog-Ear Books

_Read it here. Buy it anyway._

- **Category:** bookshop. **Format:** browse-and-till. **First branch:** old-lanes. **Hours:** 09:00 to 20:00.
- **Mark:** A page with its top corner folded down, a ribbon below. (6 shapes.)
- **Packaging:** Paper bags with a folded corner, a free bookmark. **Interior:** Wooden shelves to the ceiling, armchairs, a ladder on a rail.
- **Palette:** primary `#2b4162`, secondary `#f4e9d8`, accent `#c84c3c`, ink `#1a2638`, paper `#fffcf5`.
- **Signage:** fascia-letters with a blade, high-contrast-serif lettering in title case, secondary letters, spot-lit at night, a timber frame. Ink-blue painted front, books stacked in the window, reading chair inside.
- **Staff:** Bookseller x2 (Recommends three, shelves five, reads one secretly).
- **Uniform:** shirt, apron, name-badge; secondary with primary trim. Cream shirt, ink-blue apron with a pencil pocket.
- **Shelves:** hobby 12 (spread), stationery 10 (spread), travel 4 (cheap); price x1; 29 lines from the catalogue, always stocking paperback-novel, cookery-book, notebook-good, guide-book.

### Late Bloom

_Flowers for when you forgot._

- **Category:** florist. **Format:** browse-and-till. **First branch:** larkhill. **Hours:** 08:00 to 19:00.
- **Mark:** A five-petal flower open late, one bud still closed. (9 shapes; flat split set by hand.)
- **Packaging:** Brown paper wraps, a ribbon, a tag with the mark. **Interior:** Buckets on the floor, a work bench, a cold room behind.
- **Palette:** primary `#3e5641`, secondary `#f7d6e0`, accent `#e07a5f`, ink `#22302a`, paper `#fffbf7`.
- **Signage:** awning-print with a blade, hand-painted lettering in title case, paper letters, spot-lit at night, a painted frame. Green awning, buckets of flowers out on the pavement.
- **Staff:** Florist x1 (Wraps, ties, trims stems, writes the little card); Assistant x1 (Changes the water, sweeps petals, carries buckets).
- **Uniform:** smock, apron, gloves; primary with secondary trim. Moss smock, waxed apron, garden gloves in the pocket.
- **Services (Coins, sim minutes):** Hand-tied bunch 40, 10 min · Big apology bunch 95, 15 min.
- **Shelves:** plants 14 (spread); price x1.04; 14 lines from the catalogue.

### Short Back

_Short back. Long chat._

- **Category:** barber. **Format:** chair-service. **First branch:** market-row. **Hours:** 09:00 to 19:00.
- **Mark:** A comb whose teeth step down like a short back and sides. (8 shapes.)
- **Packaging:** No bags. A card with the next date pencilled in. **Interior:** Three chairs, a mirror wall, a striped pole by the door.
- **Palette:** primary `#1b263b`, secondary `#e0e1dd`, accent `#c9a227`, ink `#0d1321`, paper `#f8f8f5`.
- **Signage:** blade with a fascia-letters, condensed-caps lettering in upper case, accent letters, halo at night, a tile frame. Navy front, three chairs in a row facing big mirrors.
- **Staff:** Barber x3 (Cuts, trims, talks, shows you the back).
- **Uniform:** tunic, apron; primary with accent trim. Navy tunic, leather-look apron with brass poppers.
- **Services (Coins, sim minutes):** Tidy trim 30, 20 min · Full cut 55, 40 min · Cheek fur tidy 20, 15 min · Hot towel finish 15, 10 min.

### The Lint Trap

_Clean clothes. One sock tax._

- **Category:** laundromat. **Format:** self-service. **First branch:** market-row. **Hours:** 06:00 to 23:00.
- **Mark:** A washing-machine porthole with one lone sock inside. (6 shapes.)
- **Packaging:** Blue laundry bags, a sock-shaped tag, folded and tied. **Interior:** Rows of machines, a folding table, plastic chairs, a card reader.
- **Palette:** primary `#4ea8de`, secondary `#ffffff`, accent `#f4d35e`, ink `#1e3a5f`, paper `#f7fbff`.
- **Signage:** lightbox with a blade, rounded-heavy lettering in title case, ink letters, backlit at night, a tile frame. Glass front, a long row of portholes turning, folding table.
- **Staff:** Attendant x1 (Changes coins, fixes the dryer that sticks, folds).
- **Uniform:** tee, apron; primary with accent trim. Sky tee, yellow apron, pegs clipped on the pocket.
- **Services (Coins, sim minutes):** Wash load 12, 35 min · Dry load 8, 25 min · Wash and fold 40, 90 min.

## Leisure and services

### Quiet Please

_Phones off. Popcorn loud._

- **Category:** cinema. **Format:** ticketed. **First branch:** tower-quay-plaza. **Hours:** 11:00 to 00:30.
- **Mark:** Two curtains drawn back from a lit screen. (5 shapes.)
- **Packaging:** Striped popcorn tubs, paper tickets, cup holders. **Interior:** Carpeted foyer, a snack bar, screens up a ramp.
- **Palette:** primary `#7b1e1e`, secondary `#f2cc8f`, accent `#f4f1de`, ink `#1f0a0a`, paper `#fff8ec`.
- **Signage:** fascia-letters with a lightbox, wide-geometric lettering in upper case, secondary letters, halo at night, a brass frame. Lit poster cases, a showtimes board, a red carpet strip.
- **Staff:** Box office x1 (Sells the seats, points at the screen number); Snack counter x2 (Pops, scoops, pours, asks sweet or salty); Usher x1 (Tears tickets, shushes, sweeps between showings); Projection x1 (Starts the film, keeps it in focus).
- **Uniform:** shirt, waistcoat, bow-tie, name-badge; primary with secondary trim. Velvet-red waistcoat, gold bow tie, torch on the belt.
- **Menu (Coins):** Big popcorn 16 · Cheese crisps 15 · Large fizz 11 · Pick-and-mix 10 · Film night pair 23.
- **Services (Coins, sim minutes):** Film ticket 30, 120 min · Recliner seat 52, 120 min.

### The Deep End

_Dance first. Regret at breakfast._

- **Category:** club. **Format:** door-and-bar. **First branch:** lampside. **Hours:** 22:00 to 04:00.
- **Mark:** Three steps going down into a pool, the water line lit. (4 shapes.)
- **Packaging:** Wristbands and paper cups. Nothing leaves but the stamp. **Interior:** Black room, a lit floor, a booth up high, a long bar.
- **Palette:** primary `#0b0f1a`, secondary `#00e5ff`, accent `#ff2e93`, ink `#0b0f1a`, paper `#f5f5f5`.
- **Signage:** neon with a blade, monoline lettering in lower case, secondary letters, neon at night, a black-steel frame. Arched warehouse door, rope line, a lit stair going down.
- **Staff:** Door host x2 (Checks the list, the card and the mood); Cloakroom x1 (Takes the coat, hands a numbered tag); Bar crew x3 (Pours fast, shouts the price, takes the tap); Resident selector x1 (Plays the records, reads the room); Floor security x2 (Walks the floor, keeps everyone safe).
- **Uniform:** tee, bomber, headset; primary with secondary trim. Black tee and bomber, cyan piping, door crew on headsets.
- **Menu (Coins):** Neon cooler 18 · House pour 14 · Bottle of water 5.
- **Services (Coins, sim minutes):** Entry 40, 240 min · Cloakroom 4, 0 min.

### Half Measures

_Full glasses. Half decisions._

- **Category:** bar. **Format:** door-and-bar. **First branch:** lampside. **Hours:** 16:00 to 01:00.
- **Mark:** A glass filled exactly halfway, drawn level. (4 shapes.)
- **Packaging:** Beer mats with the half-glass mark, paper napkins. **Interior:** Dark wood, a long bar, low lamps, a back room.
- **Palette:** primary `#2f3e46`, secondary `#e9c46a`, accent `#84a98c`, ink `#1b2428`, paper `#f6f1e7`.
- **Signage:** blade with a fascia-letters, hand-painted lettering in title case, secondary letters, spot-lit at night, a timber frame. Slate front, standing tables outside, string lights in the tree.
- **Staff:** Bartender x2 (Pours, polishes, remembers your usual); Glass collector x1 (Collects glasses, wipes tables, lights the candles).
- **Uniform:** shirt, apron; primary with secondary trim. Slate shirt, long amber apron, sleeves rolled.
- **Menu (Coins):** Half a house pour 8 · Full house pour 14 · Herb cordial 12 · Bowl of nuts 6 · Sharing board 36.

### Sweat Equity

_The only investment that hurts on purpose._

- **Category:** gym. **Format:** ticketed. **First branch:** tower-quay. **Hours:** 06:00 to 22:00.
- **Mark:** A dumbbell whose bar rises like a chart going up. (4 shapes.)
- **Packaging:** Drawstring gym bags, a towel with the mark, a key tag. **Interior:** Rubber floor, racks of weights, a studio, lockers and showers.
- **Palette:** primary `#14171c`, secondary `#c6f432`, accent `#ff6b35`, ink `#14171c`, paper `#f2f2f2`.
- **Signage:** lightbox, condensed-caps lettering in upper case, secondary letters, backlit at night, a black-steel frame. Black glass, a row of treadmills facing the street.
- **Staff:** Front desk x1 (Scans the pass, hands a towel, says welcome back); Coach x2 (Corrects form, counts reps, lies about the last one); Cleaner x1 (Wipes the benches nobody else wiped).
- **Uniform:** tee, headband, lanyard; primary with secondary trim. Black tee, lime trim, stopwatch on the lanyard.
- **Menu (Coins):** Protein shake 16 · Bottle of water 5.
- **Services (Coins, sim minutes):** Day pass 25, 90 min · Group class 35, 60 min · Week pass 120, 90 min.

### Tilt Hall

_Lose gracefully. Then lose again._

- **Category:** arcade. **Format:** self-service. **First branch:** lampside. **Hours:** 12:00 to 01:00.
- **Mark:** A pinball flipper and one ball, the whole thing tilted. (4 shapes.)
- **Packaging:** Paper play cards, prize tickets, a plastic prize bag. **Interior:** Rows of lit cabinets, a prize counter, dark carpet.
- **Palette:** primary `#101935`, secondary `#ffd23f`, accent `#ee4266`, ink `#101935`, paper `#f6f6f6`.
- **Signage:** neon with a fascia-letters, wide-geometric lettering in upper case, secondary letters, neon at night, a black-steel frame. Dark front, flashing cabinet screens through the glass.
- **Staff:** Floor attendant x2 (Unjams machines, refills prizes, settles disputes); Prize counter x1 (Counts tickets, hands out the rubber duck).
- **Uniform:** tee, cap, lanyard; primary with secondary trim. Navy tee, yellow cap, ring of keys on the lanyard.
- **Services (Coins, sim minutes):** One play 3, 5 min · Ten-play card 25, 50 min · Cabinet hour 40, 60 min.

### Copperhold

_We count it twice so you do not have to._

- **Category:** bank. **Format:** counter. **First branch:** tower-quay. **Hours:** 09:00 to 17:00.
- **Mark:** Three stacked coins held inside a square bracket. (5 shapes.)
- **Packaging:** Card sleeves and envelopes with the bracket mark. **Interior:** A calm hall, cash machines outside, desks behind glass.
- **Palette:** primary `#1f4e5f`, secondary `#b87333`, accent `#e8d5b7`, ink `#0f2830`, paper `#faf7f2`.
- **Signage:** fascia-letters with a lightbox, high-contrast-serif lettering in title case, accent letters, halo at night, a white-stone frame. Stone front, a lit lobby of cash machines open all hours.
- **Staff:** Teller x2 (Counts it twice behind the glass, slides it under); Advisor x1 (Explains the Stash, with a pen that is chained down); Guard x1 (Stands by the door, nods at everyone).
- **Uniform:** shirt, blazer, name-badge; primary with secondary trim. Deep teal blazer, copper pin, pressed shirt.
- **Services (Coins, sim minutes):** Cash machine 0, 1 min · Stash desk 0, 5 min · Replacement card 15, 5 min · Safe box, a week 20, 5 min.

### Last Drop

_Fill up. Grab a pie. Get gone._

- **Category:** fuel. **Format:** forecourt. **First branch:** ring-road. **Hours:** open all hours.
- **Mark:** A single drop with a straight road running through it. (6 shapes.)
- **Packaging:** Paper bags with a drop mark, a hot food sleeve. **Interior:** Forecourt canopy, pumps, a small shop with a hot cabinet.
- **Palette:** primary `#2e4057`, secondary `#f6ae2d`, accent `#86bbd8`, ink `#1a2433`, paper `#ffffff`.
- **Signage:** canopy with a totem, wide-geometric lettering in upper case, secondary letters, face-lit at night, a painted frame. Lit canopy over four pumps, a price totem by the road.
- **Staff:** Kiosk cashier x1 (Reads the pump number back, sells the pie too); Forecourt attendant x1 (Checks tyres, wipes screens, fills the air line).
- **Uniform:** polo, hi-vis, cap; primary with secondary trim. Navy polo, amber hi-vis vest, navy cap.
- **Services (Coins, sim minutes):** Quarter tank 25, 3 min · Full tank 90, 6 min · Fast charge 35, 25 min · Car wash 20, 8 min.
- **Shelves:** drink 8 (cheap), readymade 8 (cheap), travel 4 (cheap); price x1.25; 20 lines from the catalogue.

### Keyturn Motors

_Sign here. Smell the new seats._

- **Category:** car-dealer. **Format:** showroom. **First branch:** ring-road. **Hours:** 09:00 to 19:00.
- **Mark:** A key whose head is a steering wheel. (7 shapes.)
- **Packaging:** Key fobs on a mark tag, glossy folders, number plates. **Interior:** Glass showroom, polished cars, a desk with a contract.
- **Palette:** primary `#0e0e10`, secondary `#8f949b`, accent `#3a86ff`, ink `#0e0e10`, paper `#ffffff`.
- **Signage:** totem with a fascia-letters, wide-geometric lettering in upper case, paper letters, halo at night, a glass frame. Glass showroom, cars on turntables, a forecourt of flags.
- **Staff:** Sales advisor x2 (Opens doors, talks through the specs, keeps smiling); Paperwork desk x1 (Prints the papers, hands over the keys); Valet x1 (Brings the car round, polished, for the handover).
- **Uniform:** shirt, blazer, name-badge; primary with accent trim. Black blazer, blue pocket square, shirt pressed sharp.
- **Services (Coins, sim minutes):** Test drive 0, 20 min · Full valet 45, 60 min.
- **On the floor:** compact, hatchback, sedan, family, suv, pickup, large-suv.

## Rivals, and the categories the late-night brief added

### Slow Pour

_Worth the wait. Mostly._

- **Category:** coffee. **Format:** counter-and-tables. **First branch:** linden-walk. **Hours:** 08:00 to 20:00.
- **Mark:** A pour-over cone dripping one copper drop into a cup. (5 shapes.)
- **Packaging:** Cream cups with a green cone, copper sleeves, paper bags. **Interior:** Long timber bar, drippers in a row, window stools, plants.
- **Palette:** primary `#2f4a3a`, secondary `#e8dcc4`, accent `#c8743c`, ink `#1b2a21`, paper `#faf6ee`.
- **Signage:** fascia-letters with a blade, high-contrast-serif lettering in title case, paper letters, halo at night, a timber frame. Deep green front, brass blade, two tables under a parasol.
- **Staff:** Brewer x2 (Weighs the beans, pours in circles, will not be hurried); Host x1 (Seats you, carries it out, clears the cups).
- **Uniform:** shirt, apron, name-badge; primary with accent trim. Green shirt, copper canvas apron.
- **Menu (Coins):** Pour-over 13 · Flat white 13 · Cold brew 15 · Oat latte 15 · Almond bun 11 · Eggs on sourdough 28 · Slow morning 21.

### Hotplate

_Smashed flat. Priced flatter._

- **Category:** burgers. **Format:** counter. **First branch:** larkhill. **Hours:** 11:00 to 22:00.
- **Mark:** A patty on a hotplate with three heat lines rising. (8 shapes.)
- **Packaging:** Yellow foil wraps, brown paper bags, a red heat stamp. **Interior:** Yellow tiles, a steel counter, the hotplate right behind the till.
- **Palette:** primary `#f2c230`, secondary `#3a2418`, accent `#d6402b`, ink `#231610`, paper `#fff8e6`.
- **Signage:** lightbox, slab lettering in upper case, secondary letters, face-lit at night, a tile frame. Yellow lightbox, the menu painted on the window, a red door.
- **Staff:** Hotplate cook x2 (Smashes the patty, scrapes the plate, calls it); Till x1 (Takes the order and wraps it fast); Floor crew x1 (Clears the ledge, mops, restocks the sauce).
- **Uniform:** tee, apron, cap; secondary with primary trim. Brown tee, yellow cap, red-striped apron.
- **Menu (Coins):** Smash burger 32 · Double cheese 42 · Crispy chicken bun 36 · Hot fries 12 · Fizz 9 · Malt shake 17 · Smash meal 46.

### Off The Rail

_New look every week. Same wallet._

- **Category:** fashion. **Format:** browse-and-till. **First branch:** linden-walk. **Hours:** 10:00 to 20:00.
- **Mark:** A hanger slipping off its rail, a tag falling after it. (6 shapes.)
- **Packaging:** Pink paper bags with a tilted hanger, navy tissue. **Interior:** Long rails, a white floor, mirrors everywhere, music slightly loud.
- **Palette:** primary `#d63f6a`, secondary `#1d1d3b`, accent `#ffd23f`, ink `#151530`, paper `#fff7fa`.
- **Signage:** lightbox with a blade, condensed-caps lettering in upper case, paper letters, backlit at night, a glass frame. Pink lightbox, full-height windows, a sale rail on the step.
- **Staff:** Floor team x2 (Folds it, hangs it, folds it again after you); Fitting rooms x1 (Counts the hangers in, counts them out); Till x1 (Scans, bags, asks about the loyalty card).
- **Uniform:** tee, lanyard; secondary with primary trim. Navy tee, pink lanyard, whatever is new on top.
- **Shelves:** clothing 24 (cheap), headwear 8 (cheap), accessory 8 (cheap), footwear 4 (cheap); price x0.85; 44 lines from the catalogue.

### Toe Room

_Room for every toe. Even yours._

- **Category:** shoes. **Format:** browse-and-till. **First branch:** linden-walk. **Hours:** 10:00 to 20:00.
- **Mark:** A shoe side-on on an orange sole, laces crossed. (5 shapes.)
- **Packaging:** Blue shoeboxes, orange tissue, the mark on every lid. **Interior:** A wall of shoes, low benches, a foot gauge, angled mirrors.
- **Palette:** primary `#2a6f97`, secondary `#f4efe6`, accent `#f28f3b`, ink `#13293d`, paper `#fbfaf7`.
- **Signage:** fascia-letters with a blade, wide-geometric lettering in title case, paper letters, halo at night, a white-stone frame. Blue fascia, one shoe per window plinth, lit from below.
- **Staff:** Fitter x2 (Measures paws, fetches three sizes, keeps a straight face); Till x1 (Boxes them, offers the spray, rings it up).
- **Uniform:** polo, name-badge; primary with accent trim. Blue polo, orange badge, a tape measure round the neck.
- **Shelves:** footwear 24 (spread), accessory 6 (spread); price x1; 24 lines from the catalogue, always stocking canvas-shoes, running-trainers.

### Pocket Stop

_Small hatch. Everything you forgot._

- **Category:** kiosk. **Format:** hatch. **First branch:** linden-walk. **Hours:** 07:00 to 22:00.
- **Mark:** A tiny kiosk with a striped awning and its hatch open. (5 shapes.)
- **Packaging:** Teal paper bags, a yellow receipt, sweets in twists. **Interior:** One hatch, one fridge, magazines clipped up, a stool.
- **Palette:** primary `#157a6e`, secondary `#ffe066`, accent `#ed217c`, ink `#12302b`, paper `#fffef6`.
- **Signage:** lightbox, rounded-heavy lettering in title case, paper letters, backlit at night, a painted frame. Teal kiosk, yellow awning, papers clipped round the hatch.
- **Staff:** Kiosk keeper x1 (Hands it through the hatch before you finish asking).
- **Uniform:** gilet, cap; primary with secondary trim. Teal gilet, yellow cap.
- **Shelves:** drink 10 (cheap), readymade 8 (cheap), stationery 6 (cheap), travel 4 (cheap); price x1.2; 28 lines from the catalogue.

### The Overnight

_Clean sheets. Nobody else’s dishes._

- **Category:** hotel. **Format:** front-desk. **First branch:** tower-quay. **Hours:** open all hours.
- **Mark:** A bed seen from the foot, two pillows, a brass headboard. (7 shapes.)
- **Packaging:** Plum key-card sleeves, a brass foil mark, turndown notes. **Interior:** Tall lobby, brass desk, soft chairs, lifts, long quiet corridors.
- **Palette:** primary `#3d2c5e`, secondary `#c9a96e`, accent `#f2e2b1`, ink `#1e1530`, paper `#f8f3ea`.
- **Signage:** fascia-letters with a canopy, high-contrast-serif lettering in title case, secondary letters, halo at night, a brass frame. Brass letters, a plum canopy to the kerb, revolving door.
- **Staff:** Front desk x2 (Checks you in, hands the key card, remembers your name); Porter x1 (Takes the bags up. Waits a polite second); Housekeeping x3 (Turns the rooms by noon, folds the towels into swans); Duty manager x1 (Fixes the room that was promised).
- **Uniform:** blazer, name-badge; primary with secondary trim. Plum blazer, brass badge.
- **Menu (Coins):** Breakfast tray 24 · Pot of tea 8.
- **Services (Coins, sim minutes):** One night 150, 720 min · Late checkout 25, 120 min · Bag hold 0, 0 min.

## Lane 13’s own venues, entered in the bible

### Thin Air

_Nine floors up. Keep your voice down._

- **Category:** lounge. **Format:** door-and-bar. **First branch:** lampside. **Hours:** 17:00 to 01:00.
- **Mark:** A thin crescent over three rising rooflines. (6 shapes.)
- **Packaging:** Heavy glasses, linen napkins, a brass table number. **Interior:** Low sofas, fire tables, a glass rail, a pergola of bulbs.
- **Palette:** primary `#0f3d3e`, secondary `#e8b04b`, accent `#f3e3c3`, ink `#0a1f20`, paper `#f7f1e3`.
- **Signage:** fascia-letters, high-contrast-serif lettering in title case, secondary letters, halo at night, a dark-stone frame. A lit lift lobby at street level, a host with a list.
- **Staff:** Lift host x1 (Checks the list, rides you up, says mind the gap); Bartender x2 (Builds the spritz, garnishes like it matters); Floor server x2 (Seats tables, lights the fire, clears glasses); Sunset selector x1 (Plays the sun down. Fridays and Saturdays).
- **Uniform:** shirt, waistcoat, name-badge; primary with secondary trim. Deep teal shirt, gold-edged waistcoat.
- **Menu (Coins):** Sunset spritz 22 · Rooftop lemonade 12 · Warm olives 9 · Sharing board 34.
- **Services (Coins, sim minutes):** Table booking 30, 0 min.

### Loud Neighbours

_Sorry about the noise. Not really._

- **Category:** live-music. **Format:** ticketed. **First branch:** lampside. **Hours:** 19:00 to 23:30.
- **Mark:** Two house fronts side by side, sound rings coming off one. (4 shapes.)
- **Packaging:** Paper wristbands, plastic cups, a ticket stub to keep. **Interior:** A standing floor, a horseshoe balcony, a stage, a merch desk.
- **Palette:** primary `#7a0f1c`, secondary `#fff1d6`, accent `#ffb627`, ink `#1a0a0c`, paper `#fff8ec`.
- **Signage:** marquee, condensed-caps lettering in upper case, secondary letters, face-lit at night, a painted frame. A marquee of chaser bulbs, tonight’s band in loose letters.
- **Staff:** Box office x1 (Scans tickets, sells the last few on the door); Merch desk x1 (Sells the shirts. Only large left); Bar crew x3 (Cans and cups, fast, between songs); Steward x3 (Keeps the front safe and the balcony seated); Sound engineer x1 (Mixes from the desk, hates feedback).
- **Uniform:** tee, lanyard; primary with accent trim. Red crew tee, amber lanyard, a torch for the steps.
- **Menu (Coins):** Can of pale 12 · Cola 6 · Big pretzel 7.
- **Services (Coins, sim minutes):** Entry 16, 240 min.

### Small Hours

_Open when the night gets hungry._

- **Category:** late-food. **Format:** counter. **First branch:** lampside. **Hours:** 20:00 to 05:00.
- **Mark:** A bowl with two chopsticks and a quarter moon of steam. (5 shapes.)
- **Packaging:** Lidded paper bowls, skewers in a paper sleeve, a red bag. **Interior:** Steamed glass, a long counter of stools, an open grill.
- **Palette:** primary `#c1121f`, secondary `#fff4e0`, accent `#ffb703`, ink `#1d0e0b`, paper `#fffaf0`.
- **Signage:** awning-print, rounded-heavy lettering in upper case, secondary letters, spot-lit at night, a tile frame. Red awning, a lit menu board, steam on the window.
- **Staff:** Grill cook x1 (Turns the skewers, shouts the numbers); Noodle cook x1 (Pulls, boils, ladles. Fast, every time); Counter x1 (Takes the order, pours the tea, calls you back).
- **Uniform:** tee, apron, headband; primary with secondary trim. Red tee, cream apron, a headband against the steam.
- **Menu (Coins):** Midnight noodles 16 · Grilled skewers 14 · Egg bun 9 · Hot tea 4 · After-club box 26.

## The Row’s own shops, on the standard

### The Late Shelf

_Dearer than the market. Nearer than the market._

- **Category:** convenience. **Format:** browse-and-till. **First branch:** market-row. **Hours:** 07:00 to 23:00. **Trades as venue:** `corner-shop`.
- **Mark:** One shelf on two brackets, a tin and a moon on it. (7 shapes.)
- **Packaging:** Thin carrier bags, receipts by hand when the till sulks. **Interior:** One narrow room, shelves to the ceiling, a counter by the door.
- **Palette:** primary `#4e6470`, secondary `#e0a53f`, accent `#c86f52`, ink `#26323a`, paper `#fbf6ec`.
- **Signage:** fascia-letters with a blade, slab lettering in title case, paper letters, halo at night, a painted frame. Slate-blue fascia, newspaper rack, a lit window until eleven.
- **Staff:** Keeper (Mirek) x1 (Serves, restocks, knows everyone’s late-night usual); Stocker x1 (Fills the fridge, faces the tins, takes the boxes out).
- **Uniform:** shirt, apron, name-badge; primary with secondary trim. Slate shirt, mustard apron.

### The Green Crate

_Crates, shelves, and a grocer who never haggles._

- **Category:** supermarket. **Format:** browse-and-till. **First branch:** market-row. **Hours:** 08:00 to 20:00. **Trades as venue:** `grocer`.
- **Mark:** A slatted crate seen end-on with one leaf rising from it. (5 shapes.)
- **Packaging:** Paper bags, produce loose in crates, a green stamp. **Interior:** Crates on trestles, a scale on the counter, low walls.
- **Palette:** primary `#3f7a63`, secondary `#8bbf6a`, accent `#e2d6c2`, ink `#24352e`, paper `#f9f6ee`.
- **Signage:** fascia-letters with a awning-print, rounded-heavy lettering in title case, paper letters, spot-lit at night, a timber frame. Green awning, crates stacked out front under the window.
- **Staff:** Grocer (Orla) x1 (Weighs, bags, never haggles, always remembers); Crate hand x1 (Carries crates in at eight and out at night).
- **Uniform:** shirt, bib-apron; accent with primary trim. Oat shirt, green canvas bib apron.

### Second Thread

_Mornings only. Worn once by somebody, priced for you._

- **Category:** secondhand. **Format:** browse-and-till. **First branch:** market-row. **Hours:** 08:00 to 13:00. **Trades as venue:** `clothing-stall`.
- **Mark:** A two-hole button, sewn back on with one bright stitch. (5 shapes.)
- **Packaging:** Paper bags and a price tag on a safety pin. **Interior:** Rails under an awning, a mirror on a post, folding tables.
- **Palette:** primary `#b8577f`, secondary `#e0a53f`, accent `#e4dccb`, ink `#3a2430`, paper `#fbf6f0`.
- **Signage:** awning-print, hand-painted lettering in title case, paper letters, unlit at night, a timber frame. Stall awning, rails out front, a mirror on a nail.
- **Staff:** Stallholder (Tam) x1 (Sets up at eight, haggles a little, packs at one).
- **Uniform:** smock; primary with accent trim. Rose smock with pins in the collar.

### Nail and Bucket

_Whatever broke this morning, it is on this stall._

- **Category:** hardware. **Format:** browse-and-till. **First branch:** market-row. **Hours:** 07:00 to 18:00. **Trades as venue:** `hardware-stall`.
- **Mark:** A bucket with one nail standing up in it. (4 shapes.)
- **Packaging:** Paper bags, nails by weight, a pencilled price. **Interior:** A stall of bins and hooks, tools hung on pegboard.
- **Palette:** primary `#e0a53f`, secondary `#5f6b63`, accent `#c86f52`, ink `#2b2a26`, paper `#f6f2e8`.
- **Signage:** blade, stencil lettering in upper case, ink letters, unlit at night, a timber frame. Pegboard back wall, buckets of fixings on the front trestle.
- **Staff:** Stallholder (Bruno) x1 (Finds the part from your description. Usually).
- **Uniform:** apron, tool-belt; primary with secondary trim. Mustard canvas apron, tool belt with a pencil.

### Market Hall

_Cheapest food in the city. Bring your own bag._

- **Category:** market. **Format:** hall-of-counters. **First branch:** market-row. **Hours:** 06:00 to 16:00. **Trades as venue:** `market-stalls`.
- **Mark:** Three stall awnings in a row under one roof line. (5 shapes.)
- **Packaging:** Bring your own bag. Paper ones if you forgot. **Interior:** A hall of stalls, painted signs, crates, a cafe corner.
- **Palette:** primary `#c86f52`, secondary `#e4dccb`, accent `#6f9f8c`, ink `#3a2a22`, paper `#fbf5ea`.
- **Signage:** fascia-letters, slab lettering in upper case, paper letters, spot-lit at night, a brick frame. Brick arch entrance, stall awnings visible down the hall.
- **Staff:** Head trader (Pell) x1 (Calls the prices, wins every haggle); Stall trader x4 (Weighs, bags, shouts the deal of the hour); Porter x1 (Wheels sacks in on a trolley at six).
- **Uniform:** apron, cap; primary with secondary trim. Terracotta aprons, each trader’s own cap.

### The Long Room

_Sofas, lamps and pans, none of them cheap._

- **Category:** home-furniture. **Format:** showroom. **First branch:** market-row. **Hours:** 10:00 to 18:00. **Trades as venue:** `homeware-showroom`.
- **Mark:** A long room in perspective, a lamp at the far end. (4 shapes.)
- **Packaging:** Wrapped in blankets, tied with string, delivered by van. **Interior:** One long room, lamps lit, sofas to sit on, pans hung.
- **Palette:** primary `#8aa8c4`, secondary `#d9cdbc`, accent `#e0a53f`, ink `#2a3440`, paper `#fbf8f2`.
- **Signage:** fascia-letters, high-contrast-serif lettering in title case, ink letters, halo at night, a dark-stone frame. Tall windows, a sofa and a lamp lit in each one.
- **Staff:** Showroom keeper (Noor) x1 (Lets you sit on everything, then quotes calmly); Mover x1 (Carries the sofa out. Mentions the stairs).
- **Uniform:** shirt, waistcoat, name-badge; primary with secondary trim. Powder-blue shirt, oat waistcoat.

### The Short Lease

_Wheels, from a bicycle up. Nothing here bites._

- **Category:** car-dealer. **Format:** showroom. **First branch:** market-row. **Hours:** 09:00 to 19:00. **Trades as venue:** `market-row-dealer`.
- **Mark:** A short stretch of road ending in a key bow. (5 shapes.)
- **Packaging:** A paper tag on the handlebar, and the keys. **Interior:** Bikes in a row, scooters out front, cars in the yard.
- **Palette:** primary `#4e6470`, secondary `#e0a53f`, accent `#d9cdbc`, ink `#222a30`, paper `#fafaf6`.
- **Signage:** fascia-letters with a totem, condensed-caps lettering in upper case, paper letters, face-lit at night, a painted frame. Forecourt of bikes and scooters, small cars behind glass.
- **Staff:** Dealer (Dace) x1 (Hands you the keys and the speech about care); Mechanic x1 (Pumps tyres, oils chains, checks the brakes).
- **Uniform:** polo, gilet; primary with secondary trim. Slate polo, mustard gilet.
- **On the floor:** bicycle, scooter, motorcycle, compact, hatchback.

## Vehicle makers

The automotive market (`brands/makers.ts`). Lane 19 names and designs the models against it; Lane 12 prices and drives them; Lane 11 builds the showrooms.

| Maker      | Wheels | Tier       | Segments                                    | Sold at         |
| ---------- | ------ | ---------- | ------------------------------------------- | --------------- |
| Pebble     | four   | affordable | city-car, hatchback, suv                    | Keyturn Motors  |
| Everyway   | four   | affordable | sedan, estate, taxi, van, pickup            | Keyturn Motors  |
| Wrenmoor   | four   | middle     | sedan, estate, suv, hatchback               | Keyturn Motors  |
| Ironvale   | four   | middle     | off-road, pickup, suv                       | Keyturn Motors  |
| Halcyra    | four   | premium    | executive-sedan, luxury-suv, convertible    | own showroom    |
| Arrowmere  | four   | premium    | sports-coupe, roadster, convertible         | own showroom    |
| Kestrava   | four   | extreme    | supercar, hypercar                          | own showroom    |
| Nippa      | two    | affordable | scooter, retro-scooter, commuter-motorcycle | The Short Lease |
| Hushride   | two    | middle     | electric-scooter, maxi-scooter              | The Short Lease |
| Gravelle   | two    | middle     | adventure, naked, commuter-motorcycle       | The Short Lease |
| Longstroke | two    | premium    | cruiser, touring, cafe-racer                | own showroom    |
| Sabrecut   | two    | extreme    | superbike, sports-bike                      | own showroom    |

### Pebble

_Small outside. Room for the whole flat inside._

- **Tier:** affordable (x0.85 on a kind's list price). **Wheels:** four. **Segments:** city-car, hatchback, suv. **Game kinds today:** compact, hatchback, suv.
- **Badge:** A smooth pebble with one dot, like a friendly face.
- **Palette:** primary `#3f9c93`, secondary `#fdf6e3`, accent `#f4a259`, ink `#1f3b3a`, paper `#fffdf7`.
- **Design language:** Round, friendly and upright, all glass and short overhangs. Wheels pushed right out to the corners. A two-tone roof in a contrast colour. Round lamps with a single light dot each. **Lights:** Two round dots at the front, two soft pills at the back.
- **Dealership:** sold at Keyturn Motors. A bright corner of the Keyturn floor, cars on turntables. Front: painted.

### Everyway

_There and back. Every day. For years._

- **Tier:** affordable (x0.85 on a kind's list price). **Wheels:** four. **Segments:** sedan, estate, taxi, van, pickup. **Game kinds today:** sedan, family, pickup.
- **Badge:** Two arrows chasing round a ring: there and back again.
- **Palette:** primary `#2d4f8b`, secondary `#e9eef7`, accent `#e0a12a`, ink `#152440`, paper `#f7f9fc`.
- **Design language:** Plain, square and honest: built to be a taxi for a decade. Tall doors that open wide for the back seat. Black bumpers that shrug off the kerb. One straight shoulder line, front to back. **Lights:** Square lamps, amber corners, a red bar across the boot.
- **Dealership:** sold at Keyturn Motors. Fleet row on the Keyturn forecourt, taxis and vans in line. Front: painted.

### Wrenmoor

_For the family that has places to be._

- **Tier:** middle (x1 on a kind's list price). **Wheels:** four. **Segments:** sedan, estate, suv, hatchback. **Game kinds today:** sedan, family, suv, hatchback.
- **Badge:** A small bird’s wing in three feathers over a line.
- **Palette:** primary `#55683f`, secondary `#ece6d6`, accent `#b5523b`, ink `#23281d`, paper `#faf8f2`.
- **Design language:** Calm, well made, a little upright; nothing shouts. A wing-shaped crease rising along each door. Roof rails as standard on every body. Wood-look trim inside, cloth seats that last. **Lights:** Three-feather running lights at the front, a slim bar behind.
- **Dealership:** sold at Keyturn Motors. Keyturn’s family aisle: open doors, child seats fitted, a play corner. Front: timber.

### Ironvale

_Where the road gives up, keep going._

- **Tier:** middle (x1 on a kind's list price). **Wheels:** four. **Segments:** off-road, pickup, suv. **Game kinds today:** large-suv, pickup.
- **Badge:** A mountain cut into a shield, a road climbing it.
- **Palette:** primary `#3e3a36`, secondary `#d9cbb0`, accent `#e07a2f`, ink `#1c1a18`, paper `#f6f2ea`.
- **Design language:** Boxy, tall and armoured, built around big tyres. Flat panels, exposed bolts, a full-size spare on the back. High bumpers with recovery hooks in orange. A clamshell bonnet you could stand on. **Lights:** Round lamps in square bezels, a roof bar of spots.
- **Dealership:** sold at Keyturn Motors. A gravel ramp outside Keyturn with a pickup parked halfway up. Front: black-steel.

### Halcyra

_Arrive rested._

- **Tier:** premium (x1.8 on a kind's list price). **Wheels:** four. **Segments:** executive-sedan, luxury-suv, convertible. **Game kinds today:** sedan, large-suv.
- **Badge:** A sun on the horizon inside a thin champagne ring.
- **Palette:** primary `#1d2a3a`, secondary `#c8b68e`, accent `#e9e4d8`, ink `#0f1620`, paper `#f5f2ec`.
- **Design language:** Long, quiet and polished: a lounge that happens to move. A long bonnet and a short, set-back cabin. Champagne brightwork round the windows, nowhere else. Doors that close with a soft, slow thud. **Lights:** One thin horizon line across the nose and across the tail.
- **Dealership:** sold at its own showroom. Stone floor, one car under a skylight, a lounge with coffee. Front: white-stone.

### Arrowmere

_The long way home, on purpose._

- **Tier:** premium (x1.8 on a kind's list price). **Wheels:** four. **Segments:** sports-coupe, roadster, convertible. **Game kinds today:** sedan.
- **Badge:** A swept arrowhead over three speed lines.
- **Palette:** primary `#a3122a`, secondary `#f2efe9`, accent `#1b1b1f`, ink `#121214`, paper `#faf8f5`.
- **Design language:** Low, wide and taut, drawn as one swept arrow. A nose that dips below the wheel tops. Twin exhausts set in a black diffuser. A fastback roof that runs straight into the tail. **Lights:** Arrowhead lamps at the front, a full-width red blade behind.
- **Dealership:** sold at its own showroom. Dark gallery, cars on lit plinths, a window into the workshop. Front: dark-stone.

### Kestrava

_Built in tens. Spoken of in hundreds._

- **Tier:** extreme (x6 on a kind's list price). **Wheels:** four. **Segments:** supercar, hypercar. **Game kinds today:** none yet (Lane 19).
- **Badge:** A falcon’s head drawn as one sharp folded line.
- **Palette:** primary `#0c0c0f`, secondary `#c9d1d9`, accent `#4cc9f0`, ink `#050507`, paper `#f4f6f8`.
- **Design language:** A wing on wheels: carbon, glass canopy, nothing wasted. A canopy cabin set forward, the engine on show behind. Doors that open upward like folded wings. Air channels cut right through the body. **Lights:** Two talon-shaped slashes at the front, a single ice-blue line behind.
- **Dealership:** sold at its own showroom. By appointment: one car, black room, a spotlight and a host. Front: black-steel.

### Nippa

_Through the traffic, round the corner, parked already._

- **Tier:** affordable (x0.85 on a kind's list price). **Wheels:** two. **Segments:** scooter, retro-scooter, commuter-motorcycle. **Game kinds today:** scooter, motorcycle.
- **Badge:** A scooter wheel as a smiling ring with a speed dash.
- **Palette:** primary `#f26430`, secondary `#fff3e6`, accent `#1a936f`, ink `#2b1a10`, paper `#fffaf5`.
- **Design language:** Light, cheerful and tough: two colours, rounded panels, a big basket. A flat floor you can stand a bag on. Chunky small wheels with white sidewalls. A round headlamp in the handlebar. **Lights:** One round lamp up front, a little smile of red behind.
- **Dealership:** sold at The Short Lease. A row on the Short Lease pavement, helmets hung on the rail. Front: painted.

### Hushride

_All the go. None of the noise._

- **Tier:** middle (x1 on a kind's list price). **Wheels:** two. **Segments:** electric-scooter, maxi-scooter. **Game kinds today:** scooter.
- **Badge:** A sound wave settling flat into silence.
- **Palette:** primary `#4361ee`, secondary `#e8ecff`, accent `#2ec4b6`, ink `#141b3d`, paper `#f8f9ff`.
- **Design language:** Smooth and seamless: one moulded shell, no visible fixings. A floating seat over a lit charging port. Hub-motor wheels with solid discs. A slim screen where the dials would be. **Lights:** A continuous light ring round the nose, a thin tail line.
- **Dealership:** sold at The Short Lease. A charging wall at the Short Lease with three on test. Front: glass.

### Gravelle

_Tarmac optional._

- **Tier:** middle (x1 on a kind's list price). **Wheels:** two. **Segments:** adventure, naked, commuter-motorcycle. **Game kinds today:** motorcycle.
- **Badge:** A knobbly tyre ring around a compass point.
- **Palette:** primary `#8a5a2b`, secondary `#f1e4cf`, accent `#2f6f4f`, ink `#2a1b0e`, paper `#fbf6ee`.
- **Design language:** Tall, lean and rugged, with luggage that belongs. A beak mudguard under a tall screen. Crash bars and hard panniers in matching olive. Spoked wheels with knobbly tyres. **Lights:** Stacked twin lamps behind a grille, a square tail lamp.
- **Dealership:** sold at The Short Lease. A dusty demo bike at the Short Lease, a trail map on the wall. Front: timber.

### Longstroke

_Slow down. Enjoy every beat._

- **Tier:** premium (x1.8 on a kind's list price). **Wheels:** two. **Segments:** cruiser, touring, cafe-racer. **Game kinds today:** motorcycle.
- **Badge:** Two pistons side by side, leaning apart in a V.
- **Palette:** primary `#2b2b2b`, secondary `#d8c3a5`, accent `#9c2c2c`, ink `#141414`, paper `#f7f3ee`.
- **Design language:** Low, long and heavy, chrome kept to the engine. A big V-twin as the centrepiece, polished fins. A low leather seat and forward pegs. Teardrop tank with a hand-painted pinstripe. **Lights:** One big round lamp, two round tails on a chrome bar.
- **Dealership:** sold at its own showroom. Brick showroom, bikes on a timber floor, a jacket wall, coffee. Front: brick.

### Sabrecut

_Faster than the sentence about it._

- **Tier:** extreme (x6 on a kind's list price). **Wheels:** two. **Segments:** superbike, sports-bike. **Game kinds today:** motorcycle.
- **Badge:** A blade-thin slash cut through a red disc.
- **Palette:** primary `#c1121f`, secondary `#f5f5f5`, accent `#111111`, ink `#0a0a0a`, paper `#ffffff`.
- **Design language:** Knife-edged fairings and winglets, built around the rider’s tuck. Winglets on the fairing flanks. A single-sided swingarm showing the whole wheel. A tail cut short and high. **Lights:** Two narrow slits in the nose, a thin red line under the tail.
- **Dealership:** sold at its own showroom. White track-lab room, one bike on a stand, telemetry screens. Front: glass.
