# The brand bible

Lane 11, 14 December 2026, night. The founder: "brand shops, restaurants … complex plaza … things loaded and characters as workers there, many many many places more to add and make name". `docs/BUILD-FLOW.md` ruling 5: real chains are inspiration for the **category** only, and every brand is ours.

**The data is `packages/content/src/brands/`.** This page explains it and lists what is in it. If the two disagree, the code is the source of truth, and this page is regenerated from it. Every brand passes `brands.test.ts`, so a hand edit that breaks a rule below fails the build. The review sheet of every mark and sign, by day and by night, is `pnpm brands:board`, which writes `docs/screens/commerce/brand-board-*.png`.

## The rules every brand keeps

1. **Ours, start to finish.** It has an invented name, read the same in every country, with no slang a country owns. Its mark is drawn by us from circles, rings, rectangles and polygons in a 100 x 100 box (`MarkShape`). There is no imported picture, no font and no traced logo, and a mark never carries letters (tested). There is no real chain's name, mark, mascot, colour pairing or shopfront layout. Real chains are where we looked to learn what a fried-chicken counter needs, and nothing more. While choosing, each name was checked by hand against the big chains of its category, and against the names players already know (tested against places, venues, keepers, catalogue lines and the lexicon). Names dropped for being too close to a real business: a fashion name used by a boutique franchise, and an arcade name used by a bar-arcade.
2. **Honest prices.** Every price is a whole Coin in minor units. Prices are calibrated against the purse the rest of the game uses: a chore pays 45, a day's work about 264, rent is 1,200 a week, the market's chicken box is 44. A combo is always cheaper than its parts (tested). A free thing is free only where it is free in life: asking the pharmacist, a cash machine, a test drive.
3. **One purchase path.** A menu line is a buyable (`buyables.ts` asks `brandMenuLine`), so it is bought with `buyItem` from the one wallet like everything else. A shop's shelves are slices of the one catalogue, never a list of its own. Services carry a price and a duration on the sim clock. They are wired to the wallet in the venue work (Lane 11, item 3).
4. **People work there.** Every brand lists its roles, how many are on in a busy hour and what each one does, so Lane 1's people-in-a-place system has the jobs it needs to staff the place.
5. **Uniforms are wearables on sockets** (`DECISIONS.md` D-002): polo, apron, cap, visor, tabard, headset and so on, in the brand's own colours. **Never shoes.** The cast is barefoot by default, and safety boots are for the building site only (tested).
6. **Signs are readable and glow at night.** The letters stand against the sign face at 3:1 or better (tested, WCAG contrast). Each brand names how its sign is lit: neon, face-lit, backlit lightbox, halo letters, spot-lit or unlit. That one field decides its night identity (`ref-night-corner-cafe.jpg`). Neon belongs to Lampside, as its district card says.
7. **The Row's own shops keep their names.** The Late Shelf, The Green Crate, Second Thread, Nail and Bucket, Market Hall, The Long Room and The Short Lease are on the same standard as the new brands (mark, sign, palette, staff, uniform). Their stock and hours stay their venue's own, and the hours are read from the venue so the sign cannot lie (tested).

## What a brand is (`Brand`, in `brands/types.ts`)

| Field | What it holds |
| --- | --- |
| `id`, `name`, `sector`, `category` | Stable id, the name on the sign, food, shop or leisure, the kind of place |
| `tagline` | Twelve words or fewer |
| `mark` | The idea in words, and the shapes that draw it |
| `palette` | Primary, secondary, accent, ink and paper, as `#rrggbb` |
| `signage` | Sign kind (and a second sign), lettering style, case, letter colour, night light, what else is on the front |
| `format` | How it serves: counter, table service, aisles and tills, chair service, ticketed, door and bar, forecourt, showroom, hall of counters |
| `district` | Where its first branch stands |
| `hours` | Minutes of the day; past midnight is allowed; equal means never shut |
| `staff` | Roles, counts and duties |
| `uniform` | Pieces, the two cloth colours, a note |
| `menu` / `shelves` / `services` | What it sells (at least one) |
| `vehicles`, `tenants`, `venueId` | The dealer's floor, the food court's counters, the venue an established shop trades as |

## For the other lanes

- **Lane 10:** every brand needs a shopfront slot, sized by its `format`. Counters are 6 to 9 m wide. Table service, aisles and showrooms need 12 m or more, and the supermarket, Nestwell, Plumb Line and Keyturn Motors are big boxes. The sign kinds (`fascia-letters`, `lightbox`, `blade`, `neon`, `totem`, `awning-print`, `canopy`) are the pieces the facade has to carry.
- **Lane 7:** the uniform pieces are the socket wearables to build. The interiors follow `format`.
- **Lane 1:** `staff` is the list of jobs for people-in-a-place. Customers queue at counters and sit at tables.
- **Lane 12:** Keyturn Motors holds the car floor and The Short Lease keeps the small wheels. Last Drop is the fuel station, with prices for fuel and charging.
- **Lane 5:** the brand palette tints the counter screen (the "choices look like the place" rule), on the neutral base.
- **Lane 2:** the `district` field says where each first branch goes. The plaza complex is in Tower Quay (`docs/design/PLAZA-COMPLEX.md`).

## Every brand

| Brand | Category | District | Tagline | Hours |
| --- | --- | --- | --- | --- |
| Crumbcoat | fried-chicken | tower-quay-plaza | Crunch first. Questions later. | 10:00 to 23:00 |
| Ember Wing | fried-chicken | lampside | Hot, hotter, and please sign here. | 12:00 to 02:00 |
| Bunline | burgers | tower-quay-plaza | Two buns. One plan. | 10:30 to 23:00 |
| Doughwheel | pizza | tower-quay-plaza | Round. Hot. Already on its way. | 11:00 to 23:30 |
| Grindshift | coffee | tower-quay | For the shift before the shift. | 06:30 to 19:00 |
| Proof Hour | bakery | market-row | Up before you. Every single day. | 06:00 to 16:00 |
| Long Pull | noodles | tower-quay-plaza | Slurping is the house style. | 11:00 to 22:30 |
| Coalyard Grill | grill-house | old-lanes | Slow fire. Fast plates. | 12:00 to 23:00 |
| Drip Theory | ice-cream | tower-quay-plaza | Eat it before physics does. | 11:00 to 22:00 |
| Pearlwell | bubble-tea | tower-quay-plaza | Chew your drink. It is allowed. | 11:00 to 22:00 |
| Pulp Mill | juice-bar | tower-quay-plaza | Pressed while you wait. Smugness free. | 08:00 to 20:00 |
| Forkyard | food-court | tower-quay-plaza | Eight kitchens. One argument about where to sit. | 10:00 to 23:00 |
| The Ninth Course | fine-dining | hillcrest | Small plates. Big bill. Worth it once. | 18:00 to 23:30 |
| Aisle Nine | supermarket | tower-quay-plaza | Whatever it is, it is in aisle nine. | 07:00 to 22:00 |
| Small Hours | convenience | market-row | Open when you finally remember. | open all hours |
| Well Kept | pharmacy | market-row | Ask the pharmacist. Then ask again. | 08:00 to 21:00 |
| Fullbar | electronics | tower-quay-plaza | Charged, connected, slightly overpriced. | 10:00 to 21:00 |
| Laceway | sportswear | tower-quay-plaza | Fast shoes. Legs sold separately. | 10:00 to 21:00 |
| Mirror Test | fashion | tower-quay-plaza | Passes the mirror. Fails the budget. | 10:00 to 21:00 |
| Velvet Hour | beauty | tower-quay-plaza | Look like you slept. | 10:00 to 21:00 |
| Nestwell | home-furniture | ring-road | Flat-packed. Fully argued over. | 10:00 to 20:00 |
| Plumb Line | hardware | ring-road | Straight answers for crooked shelves. | 07:00 to 20:00 |
| Dog-Ear Books | bookshop | old-lanes | Read it here. Buy it anyway. | 09:00 to 20:00 |
| Late Bloom | florist | larkhill | Flowers for when you forgot. | 08:00 to 19:00 |
| Short Back | barber | market-row | Short back. Long chat. | 09:00 to 19:00 |
| The Lint Trap | laundromat | market-row | Clean clothes. One sock tax. | 06:00 to 23:00 |
| Quiet Please | cinema | tower-quay-plaza | Phones off. Popcorn loud. | 11:00 to 00:30 |
| The Deep End | club | lampside | Dance first. Regret at breakfast. | 22:00 to 04:00 |
| Half Measures | bar | lampside | Full glasses. Half decisions. | 16:00 to 01:00 |
| Sweat Equity | gym | tower-quay | The only investment that hurts on purpose. | 06:00 to 22:00 |
| Tilt Hall | arcade | lampside | Lose gracefully. Then lose again. | 12:00 to 01:00 |
| Copperhold | bank | tower-quay | We count it twice so you do not have to. | 09:00 to 17:00 |
| Last Drop | fuel | ring-road | Fill up. Grab a pie. Get gone. | open all hours |
| Keyturn Motors | car-dealer | ring-road | Sign here. Smell the new seats. | 09:00 to 19:00 |
| The Late Shelf | convenience | market-row | Dearer than the market. Nearer than the market. | 07:00 to 23:00 |
| The Green Crate | supermarket | market-row | Crates, shelves, and a grocer who never haggles. | 08:00 to 20:00 |
| Second Thread | secondhand | market-row | Mornings only. Worn once by somebody, priced for you. | 08:00 to 13:00 |
| Nail and Bucket | hardware | market-row | Whatever broke this morning, it is on this stall. | 07:00 to 18:00 |
| Market Hall | market | market-row | Cheapest food in the city. Bring your own bag. | 06:00 to 16:00 |
| The Long Room | home-furniture | market-row | Sofas, lamps and pans, none of them cheap. | 10:00 to 18:00 |
| The Short Lease | car-dealer | market-row | Wheels, from a bicycle up. Nothing here bites. | 09:00 to 19:00 |

## Food

### Crumbcoat

*Crunch first. Questions later.*

- **Category:** fried-chicken. **Format:** counter-and-tables. **First branch:** tower-quay-plaza. **Hours:** 10:00 to 23:00.
- **Mark:** A drumstick in a rounded square, coated in crumb dots. (10 shapes.)
- **Palette:** primary `#e2a13a`, secondary `#2b1e16`, accent `#e4572e`, ink `#1e1611`, paper `#fff4e2`.
- **Signage:** fascia-letters with a blade, rounded-heavy lettering in lower case, secondary letters, halo at night. Ochre fascia, crumb-dot window band, order screens inside the glass.
- **Staff:** Till crew x2 (Takes the order, hands the receipt, calls the number); Fryer cook x2 (Coats, fries, rests, never rushes the oil); Packer x1 (Boxes it up, napkins in, lid shut, bag folded); Floor crew x1 (Clears trays, wipes tables, refills the straws); Shift lead x1 (Watches the screens and the queue at once).
- **Uniform:** polo, visor, apron, name-badge; secondary with primary trim. Dark polo, ochre visor, apron with crumb-dot hem.
- **Menu (Coins):** Three-piece box 46 · Crumb strips 38 · Crunch bun 42 · Sharing bucket 128 · Seasoned fries 16 · Crunch slaw 12 · Buttered corn 14 · Fountain fizz 10 · Hot fruit pie 13 · The full box 64.

### Ember Wing

*Hot, hotter, and please sign here.*

- **Category:** fried-chicken. **Format:** counter. **First branch:** lampside. **Hours:** 12:00 to 02:00.
- **Mark:** Three stepped feathers making a wing, the top one a flame tip. (5 shapes.)
- **Palette:** primary `#232326`, secondary `#f0532d`, accent `#ffc23a`, ink `#232326`, paper `#f7f2ea`.
- **Signage:** neon with a blade, condensed-caps lettering in upper case, secondary letters, neon at night. Black front, ember neon, a heat scale painted down the door.
- **Staff:** Counter x1 (Asks how hot. Asks again. Writes it down); Wing cook x2 (Fries, tosses in sauce, keeps the gloves on); Runner x1 (Calls names and hands over the boxes and wipes).
- **Uniform:** tee, bib-apron, beanie, gloves; primary with secondary trim. Black tee, ember bib apron, beanie, sauce gloves.
- **Menu (Coins):** Six wings 34 · Twelve wings 62 · Ember bun 40 · Dusted fries 15 · Milk cooler 12 · Lemon fizz 9 · Late box 52.

### Bunline

*Two buns. One plan.*

- **Category:** burgers. **Format:** counter-and-tables. **First branch:** tower-quay-plaza. **Hours:** 10:30 to 23:00.
- **Mark:** A burger side-on as three stacked bars, a queue rope through it. (6 shapes.)
- **Palette:** primary `#1f7a7a`, secondary `#f3e3c3`, accent `#e5533c`, ink `#12302f`, paper `#fbf5e8`.
- **Signage:** lightbox with a blade, wide-geometric lettering in lower case, paper letters, face-lit at night. Teal tiles, a queue rope at the door, open grill window.
- **Staff:** Order point x2 (Takes the order and the doneness, prints the ticket); Grill cook x2 (Smashes, flips, melts the cheese on cue); Build station x1 (Stacks the bun in the order on the ticket); Floor crew x1 (Trays back, tables wiped, sauce pots topped up).
- **Uniform:** shirt, apron, cap, name-badge; primary with secondary trim. Teal work shirt, cream apron, teal cap.
- **Menu (Coins):** Single stack 36 · Double stack 48 · Garden stack 38 · Skin-on fries 15 · Onion rings 17 · Thick shake 19 · Fountain fizz 10 · Double meal 66.

### Doughwheel

*Round. Hot. Already on its way.*

- **Category:** pizza. **Format:** counter-and-tables. **First branch:** tower-quay-plaza. **Hours:** 11:00 to 23:30.
- **Mark:** A pizza as a spoked wheel, one slice missing. (7 shapes.)
- **Palette:** primary `#5a2a4a`, secondary `#f2b84b`, accent `#e8613c`, ink `#2a1424`, paper `#fff6ea`.
- **Signage:** fascia-letters with a awning-print, slab lettering in title case, secondary letters, halo at night. Plum fascia, a glowing oven seen through the window.
- **Staff:** Counter x1 (Takes the order, the name and the address); Dough stretcher x1 (Stretches, sauces, scatters, never measures); Oven cook x1 (Turns the pies with the long paddle); Delivery rider x2 (Insulated bag on the back, helmet on, off).
- **Uniform:** tee, apron, cap; primary with secondary trim. Plum tee, flour-dusted apron, plum cap with gold peak.
- **Menu (Coins):** Plain cheese 44 · Garden wheel 50 · Three-meat wheel 58 · Slice of the day 14 · Garlic knots 13 · Bottled fizz 10 · Night in 60.

### Grindshift

*For the shift before the shift.*

- **Category:** coffee. **Format:** counter. **First branch:** tower-quay. **Hours:** 06:30 to 19:00.
- **Mark:** A tilted coffee bean split by a stepped, gear-tooth line. (2 shapes.)
- **Palette:** primary `#3b2a22`, secondary `#c9a27c`, accent `#5ba8a0`, ink `#1d1410`, paper `#f6eee4`.
- **Signage:** blade with a fascia-letters, monoline lettering in lower case, paper letters, backlit at night. Timber slat front, a stand-up bar in the window.
- **Staff:** Barista x2 (Grinds, pulls, steams, spells the name nearly right); Till x1 (Takes the order and the reusable cup).
- **Uniform:** shirt, bib-apron, name-badge; paper with primary trim. Pale shirt, dark leather-look bib apron.
- **Menu (Coins):** Black coffee 10 · Strong shot 9 · Milky coffee 14 · Foam top 15 · Iced coffee 16 · Pot of tea 11 · Big cookie 9 · Cheese toastie 22 · Commuter pair 20.

### Proof Hour

*Up before you. Every single day.*

- **Category:** bakery. **Format:** counter-and-tables. **First branch:** market-row. **Hours:** 06:00 to 16:00.
- **Mark:** A loaf rising out of a clock ring, scored like clock hands. (6 shapes.)
- **Palette:** primary `#f0d9b5`, secondary `#b5652f`, accent `#3e6e8e`, ink `#3a2618`, paper `#fffbf3`.
- **Signage:** awning-print with a blade, high-contrast-serif lettering in title case, ink letters, spot-lit at night. Flour-cream awning, loaves stacked on racks behind the window.
- **Staff:** Baker x2 (Shapes, proves, bakes; in since four, it shows); Counter x1 (Bags the bread, slices on request, gives change).
- **Uniform:** tunic, apron, hairnet; paper with secondary trim. White tunic, crust-brown apron, hairnet under a flour cloud.
- **Menu (Coins):** Sour loaf 18 · Bag of rolls 12 · Flaky roll 9 · Cinnamon swirl 11 · Slab cake 13 · Cheese bake 14 · Mug of tea 7 · Baker’s breakfast 20.

### Long Pull

*Slurping is the house style.*

- **Category:** noodles. **Format:** counter-and-tables. **First branch:** tower-quay-plaza. **Hours:** 11:00 to 22:30.
- **Mark:** Three long strands lifted high out of a bowl. (6 shapes.)
- **Palette:** primary `#14213d`, secondary `#f4f1e8`, accent `#f2a541`, ink `#0c1424`, paper `#f4f1e8`.
- **Signage:** fascia-letters with a blade, condensed-caps lettering in upper case, accent letters, halo at night. Navy front, a pulling counter in the window, steam on the glass.
- **Staff:** Noodle puller x1 (Pulls, folds, pulls again, in full view); Broth cook x1 (Ladles from the big pots, tops each bowl); Counter x1 (Orders, chopsticks, spoons, the little dish of chilli).
- **Uniform:** chef-jacket, apron, headband; primary with accent trim. Navy short jacket, cream apron, amber headband.
- **Menu (Coins):** Clear broth bowl 34 · Red broth bowl 38 · Dry tossed noodles 32 · Steamed dumplings 18 · Garlic greens 12 · Cold barley tea 8 · Bowl and six 46.

### Coalyard Grill

*Slow fire. Fast plates.*

- **Category:** grill-house. **Format:** table-service. **First branch:** old-lanes. **Hours:** 12:00 to 23:00.
- **Mark:** A grill grate of four bars over a diamond of coal glow. (6 shapes.)
- **Palette:** primary `#3a2f2a`, secondary `#b84a2b`, accent `#e9c46a`, ink `#1f1a17`, paper `#f3e9dc`.
- **Signage:** fascia-letters with a blade, stencil lettering in upper case, accent letters, spot-lit at night. Dark brick, steel fascia, an open fire seen past the bar.
- **Staff:** Host x1 (Greets at the door, walks you to the table); Server x3 (Takes the order, brings the plates, checks back once); Grill chef x2 (Works the open fire, rests the meat, plates it); Kitchen porter x1 (Washes up, carries crates, keeps the floor dry).
- **Uniform:** shirt, bib-apron, waistcoat; ink with secondary trim. Charcoal shirt, rust bib apron; chefs in dark jackets.
- **Menu (Coins):** Flame steak 96 · Half chicken 64 · Ember skewers 52 · Grilled veg plate 48 · Thick chips 16 · Charred salad 14 · House lemonade 12 · Burnt cream pot 18.

### Drip Theory

*Eat it before physics does.*

- **Category:** ice-cream. **Format:** counter. **First branch:** tower-quay-plaza. **Hours:** 11:00 to 22:00.
- **Mark:** A scoop on a cone, one drip escaping down the side. (4 shapes.)
- **Palette:** primary `#9ed9cf`, secondary `#f7a8b8`, accent `#5b3a8c`, ink `#2d1e44`, paper `#fff8f2`.
- **Signage:** lightbox with a blade, rounded-heavy lettering in lower case, accent letters, face-lit at night. Mint and pink tiles, a glass cabinet of tubs in view.
- **Staff:** Scooper x2 (Offers a taste, scoops, wipes the glass after).
- **Uniform:** polo, apron, visor; primary with secondary trim. Mint polo, pink apron, mint visor.
- **Menu (Coins):** One scoop 9 · Two scoops 15 · Tall sundae 24 · Ice cream shake 17 · Cup of water 1.

### Pearlwell

*Chew your drink. It is allowed.*

- **Category:** bubble-tea. **Format:** counter. **First branch:** tower-quay-plaza. **Hours:** 11:00 to 22:00.
- **Mark:** A tall cup, five dark pearls at the bottom, a slanted straw. (8 shapes.)
- **Palette:** primary `#c9b59a`, secondary `#2a1f1a`, accent `#7cc6a4`, ink `#2a1f1a`, paper `#fff9f0`.
- **Signage:** lightbox, monoline lettering in lower case, secondary letters, backlit at night. Milk-tea panels, a wall of shaker cups behind the counter.
- **Staff:** Shaker x2 (Pearls in, tea in, shake, seal, poke); Till x1 (Asks sweetness and ice. Writes it on the lid).
- **Uniform:** tee, apron, cap; paper with accent trim. Cream tee, sage apron, sage cap.
- **Menu (Coins):** Pearl milk tea 16 · Brown sugar milk 18 · Fruit green tea 15 · Green milk tea 17 · Popcorn chicken 14.

### Pulp Mill

*Pressed while you wait. Smugness free.*

- **Category:** juice-bar. **Format:** counter. **First branch:** tower-quay-plaza. **Hours:** 08:00 to 20:00.
- **Mark:** A citrus half as a mill wheel, segments for paddles, one leaf. (7 shapes.)
- **Palette:** primary `#f28c28`, secondary `#6ba539`, accent `#f9e04b`, ink `#2b3a1e`, paper `#fffbea`.
- **Signage:** fascia-letters, rounded-heavy lettering in lower case, ink letters, halo at night. Pale wood, crates of fruit stacked by the press.
- **Staff:** Presser x2 (Chops, presses, pours, rinses the press).
- **Uniform:** tee, apron, headband; secondary with primary trim. Leaf-green tee, orange apron, headband.
- **Menu (Coins):** Pressed orange 14 · Green press 17 · Berry blend 16 · Ginger shot 7 · Fruit bowl 22.

### Forkyard

*Eight kitchens. One argument about where to sit.*

- **Category:** food-court. **Format:** hall-of-counters. **First branch:** tower-quay-plaza. **Hours:** 10:00 to 23:00.
- **Mark:** Four fork tines that are also the posts of a yard gate. (7 shapes.)
- **Palette:** primary `#2d3142`, secondary `#eadbc8`, accent `#ef8354`, ink `#1b1e28`, paper `#f7f3ee`.
- **Signage:** totem with a fascia-letters, wide-geometric lettering in upper case, paper letters, backlit at night. Hanging directory boards over every counter, tray stations at the aisles.
- **Staff:** Hall host x1 (Answers where is it, points, smiles); Tray clearer x3 (Clears trays, wipes tables, sorts the bins); Security x1 (Walks the hall, keeps the peace, finds lost children); Cleaner x1 (Mops spills before anyone slips in them).
- **Uniform:** polo, tabard, lanyard; primary with accent trim. Slate polo, coral tabard, lanyard with a hall pass.
- **Menu (Coins):** Bottled water 5 · Can of fizz 8.
- **Counters:** Crumbcoat, Bunline, Doughwheel, Long Pull, Pearlwell, Pulp Mill, Drip Theory, Grindshift.

### The Ninth Course

*Small plates. Big bill. Worth it once.*

- **Category:** fine-dining. **Format:** table-service. **First branch:** hillcrest. **Hours:** 18:00 to 23:30.
- **Mark:** Nine small brass dots set in a circle round one plate. (10 shapes.)
- **Palette:** primary `#101820`, secondary `#c5a880`, accent `#7a1e2c`, ink `#101820`, paper `#f5f1e9`.
- **Signage:** fascia-letters, high-contrast-serif lettering in title case, secondary letters, halo at night. Black stone, brass letters, curtains half drawn on candlelight.
- **Staff:** Front of house x1 (Checks the booking, takes the coat, seats you); Server x3 (Explains every plate as if it were a painting); Drinks steward x1 (Pours, describes, never judges. Visibly); Head chef x1 (Plates with tweezers, sends nothing out unchecked); Line cook x2 (Prepares each course to the second).
- **Uniform:** shirt, waistcoat, bow-tie, apron; primary with secondary trim. Black waistcoat, brass bow tie, long black apron.
- **Menu (Coins):** Nine-course tasting 320 · Three-course supper 180 · Drinks pairing 120 · Sparkling water 9 · Small sweets 24.

## Shops

### Aisle Nine

*Whatever it is, it is in aisle nine.*

- **Category:** supermarket. **Format:** aisles-and-tills. **First branch:** tower-quay-plaza. **Hours:** 07:00 to 22:00.
- **Mark:** Nine aisles from above as a three-by-three grid, one lit. (9 shapes.)
- **Palette:** primary `#e86a33`, secondary `#24405a`, accent `#8bc34a`, ink `#24405a`, paper `#ffffff`.
- **Signage:** fascia-letters with a totem, wide-geometric lettering in title case, paper letters, face-lit at night. Full-height glass, trolley bay, fruit stacked inside the doors.
- **Staff:** Cashier x3 (Scans, bags, asks about the loyalty card); Shelf filler x2 (Faces the shelves, rotates the dates, flattens boxes); Deli counter x1 (Slices, weighs, wraps, labels); Trolley collector x1 (Brings the trolleys in from the car park); Duty manager x1 (Opens a till when the queue passes five).
- **Uniform:** polo, gilet, name-badge; secondary with primary trim. Navy polo, tangerine gilet, name badge.
- **Shelves:** produce 22 (spread), pantry 20 (spread), readymade 14 (spread), drink 12 (spread), cleaning 10 (cheap), beauty 8 (cheap); price x0.9; 88 lines from the catalogue, always stocking fresh-milk, eggs-dozen, block-cheese, butter-block, cooking-oil.

### Small Hours

*Open when you finally remember.*

- **Category:** convenience. **Format:** aisles-and-tills. **First branch:** market-row. **Hours:** open all hours.
- **Mark:** A crescent moon over a shop door with its light still on. (5 shapes.)
- **Palette:** primary `#283593`, secondary `#ffd166`, accent `#ef476f`, ink `#1a1f4a`, paper `#fffdf5`.
- **Signage:** lightbox with a blade, rounded-heavy lettering in title case, secondary letters, backlit at night. Indigo lightbox, posters of this week’s deals, a lit fridge wall.
- **Staff:** Night clerk x1 (Serves, restocks, watches the door, never sleeps); Stocker x1 (Fills the fridges at three in the morning).
- **Uniform:** polo, lanyard; primary with secondary trim. Indigo polo, yellow lanyard.
- **Shelves:** pantry 10 (cheap), drink 10 (cheap), readymade 8 (cheap), cleaning 5 (cheap), tech 4 (cheap); price x1.3; 38 lines from the catalogue, always stocking fresh-milk.

### Well Kept

*Ask the pharmacist. Then ask again.*

- **Category:** pharmacy. **Format:** browse-and-till. **First branch:** market-row. **Hours:** 08:00 to 21:00.
- **Mark:** A leaf folded into a drop, one small dot for a dose. (4 shapes.)
- **Palette:** primary `#2a9d8f`, secondary `#e9f5f2`, accent `#f4a261`, ink `#163c38`, paper `#ffffff`.
- **Signage:** fascia-letters with a blade, monoline lettering in title case, paper letters, face-lit at night. Teal fascia, a leaf-drop blade sign, frosted consulting-room window.
- **Staff:** Pharmacist x1 (Answers questions, checks doses, signs things off); Counter assistant x2 (Finds it on the shelf, rings it through).
- **Uniform:** tunic, name-badge; secondary with primary trim. Pale tunic with teal piping; pharmacist adds a white coat.
- **Services (Coins, sim minutes):** Ask the pharmacist 0, 5 min · Health check 25, 15 min.
- **Shelves:** beauty 18 (spread), cleaning 4 (cheap); price x1.05; 22 lines from the catalogue, always stocking toothpaste-tube, sun-cream, face-wash.

### Fullbar

*Charged, connected, slightly overpriced.*

- **Category:** electronics. **Format:** browse-and-till. **First branch:** tower-quay-plaza. **Hours:** 10:00 to 21:00.
- **Mark:** Five rising signal bars, the last one full and lit. (5 shapes.)
- **Palette:** primary `#111827`, secondary `#3ddc97`, accent `#5b8def`, ink `#111827`, paper `#f3f4f6`.
- **Signage:** lightbox, wide-geometric lettering in lower case, secondary letters, backlit at night. Graphite glass, demo tables, a wall of screens all on.
- **Staff:** Floor advisor x2 (Demos the phones, explains the plans, slowly); Repair bench x1 (Swaps screens and batteries while you wait); Till x1 (Takes payment, prints the receipt, bags the box).
- **Uniform:** tee, lanyard; primary with secondary trim. Graphite tee with a green bar at the hem.
- **Services (Coins, sim minutes):** Screen repair 90, 40 min · Battery swap 60, 30 min.
- **Shelves:** tech 30 (spread); price x1.08; 30 lines from the catalogue.

### Laceway

*Fast shoes. Legs sold separately.*

- **Category:** sportswear. **Format:** browse-and-till. **First branch:** tower-quay-plaza. **Hours:** 10:00 to 21:00.
- **Mark:** Two lace eyelets with a lace crossing between them. (7 shapes.)
- **Palette:** primary `#1d3557`, secondary `#a8dadc`, accent `#f77f00`, ink `#0e1b2c`, paper `#f1faee`.
- **Signage:** fascia-letters with a lightbox, condensed-caps lettering in upper case, paper letters, halo at night. Navy front, a lit shoe wall, a short running track floor.
- **Staff:** Fitter x2 (Measures, fetches sizes from the back, laces them up); Stockroom x1 (Finds the other size. Always the other size); Till x1 (Rings it through, offers the bag).
- **Uniform:** tee, bomber, lanyard; primary with accent trim. Navy tee, track bomber with an orange zip.
- **Shelves:** footwear 14 (spread), clothing 10 (spread), headwear 4 (spread); price x1.1; 29 lines from the catalogue, always stocking track-top, hooded-top.

### Mirror Test

*Passes the mirror. Fails the budget.*

- **Category:** fashion. **Format:** browse-and-till. **First branch:** tower-quay-plaza. **Hours:** 10:00 to 21:00.
- **Mark:** A tall arched mirror split down the middle into light and dark. (5 shapes.)
- **Palette:** primary `#f2e8df`, secondary `#1c1c1c`, accent `#c08497`, ink `#1c1c1c`, paper `#ffffff`.
- **Signage:** fascia-letters, high-contrast-serif lettering in upper case, secondary letters, spot-lit at night. Stone front, deep window with posed mannequins, fitting-room arch.
- **Staff:** Stylist x2 (Pulls sizes, says it suits you, sometimes means it); Fitting rooms x1 (Counts items in and out, hangs the rejects); Till x1 (Removes the tags, folds in tissue).
- **Uniform:** shirt, blazer, name-badge; secondary with accent trim. Black shirt and blazer, rose pin badge.
- **Shelves:** clothing 20 (dear), accessory 10 (dear), headwear 6 (dear); price x1.12; 36 lines from the catalogue.

### Velvet Hour

*Look like you slept.*

- **Category:** beauty. **Format:** browse-and-till. **First branch:** tower-quay-plaza. **Hours:** 10:00 to 21:00.
- **Mark:** An hourglass whose top bulb is a lipstick tip. (5 shapes.)
- **Palette:** primary `#5e2b4f`, secondary `#e8c7c8`, accent `#d4a373`, ink `#2e1527`, paper `#fff7f5`.
- **Signage:** fascia-letters with a blade, high-contrast-serif lettering in title case, secondary letters, halo at night. Plum lacquer front, lit tester bars, mirrors with bulb surrounds.
- **Staff:** Make-up artist x2 (Tries it on you, hands you the mirror); Till x1 (Wraps it, bags it, offers samples).
- **Uniform:** tunic, apron, name-badge; ink with accent trim. Deep plum tunic, brush belt apron.
- **Services (Coins, sim minutes):** Counter makeover 45, 30 min.
- **Shelves:** beauty 20 (dear); price x1.1; 20 lines from the catalogue, always stocking perfume-bottle, make-up-kit.

### Nestwell

*Flat-packed. Fully argued over.*

- **Category:** home-furniture. **Format:** showroom. **First branch:** ring-road. **Hours:** 10:00 to 20:00.
- **Mark:** A house outline whose walls are woven like a nest. (5 shapes.)
- **Palette:** primary `#7c9473`, secondary `#e8dccb`, accent `#c56e4e`, ink `#2f3a2c`, paper `#fbf8f3`.
- **Signage:** totem with a fascia-letters, rounded-heavy lettering in lower case, paper letters, face-lit at night. Big-box sage cladding, room sets visible through the glass.
- **Staff:** Room planner x2 (Measures your room in their head. Usually right); Warehouse x2 (Pulls flat boxes from the high racks); Till x2 (Takes the order, books the van).
- **Uniform:** polo, gilet, name-badge; primary with accent trim. Sage polo, oat gilet with a tape measure pocket.
- **Services (Coins, sim minutes):** Van delivery 60, 120 min.
- **Shelves:** furniture 18 (spread), homeware 14 (cheap), kitchen 12 (cheap), bedding 8 (spread); price x0.96; 52 lines from the catalogue.

### Plumb Line

*Straight answers for crooked shelves.*

- **Category:** hardware. **Format:** aisles-and-tills. **First branch:** ring-road. **Hours:** 07:00 to 20:00.
- **Mark:** A plumb bob hanging dead true on its line. (4 shapes.)
- **Palette:** primary `#4a5d6e`, secondary `#f2b134`, accent `#d1495b`, ink `#1c2630`, paper `#f5f5f0`.
- **Signage:** fascia-letters with a totem, slab lettering in upper case, secondary letters, face-lit at night. Steel-grey shed, timber stacked under a canopy, trade counter door.
- **Staff:** Trade counter x1 (Knows every screw by its size and thread); Timber cutter x1 (Cuts to length, sands the end, no charge); Aisle help x2 (Walks you to the thing, not just points); Till x1 (Rings it up, finds a box for it).
- **Uniform:** polo, apron, tool-belt; primary with secondary trim. Steel polo, amber canvas apron, measuring tape on the belt.
- **Services (Coins, sim minutes):** Key cutting 12, 10 min.
- **Shelves:** tools 28 (spread), cleaning 10 (spread), tech 6 (cheap); price x0.92; 44 lines from the catalogue.

### Dog-Ear Books

*Read it here. Buy it anyway.*

- **Category:** bookshop. **Format:** browse-and-till. **First branch:** old-lanes. **Hours:** 09:00 to 20:00.
- **Mark:** A page with its top corner folded down, a ribbon below. (6 shapes.)
- **Palette:** primary `#2b4162`, secondary `#f4e9d8`, accent `#c84c3c`, ink `#1a2638`, paper `#fffcf5`.
- **Signage:** fascia-letters with a blade, high-contrast-serif lettering in title case, secondary letters, spot-lit at night. Ink-blue painted front, books stacked in the window, reading chair inside.
- **Staff:** Bookseller x2 (Recommends three, shelves five, reads one secretly).
- **Uniform:** shirt, apron, name-badge; secondary with primary trim. Cream shirt, ink-blue apron with a pencil pocket.
- **Shelves:** hobby 12 (spread), stationery 10 (spread), travel 4 (cheap); price x1; 29 lines from the catalogue, always stocking paperback-novel, cookery-book, notebook-good, guide-book.

### Late Bloom

*Flowers for when you forgot.*

- **Category:** florist. **Format:** browse-and-till. **First branch:** larkhill. **Hours:** 08:00 to 19:00.
- **Mark:** A five-petal flower open late, one bud still closed. (9 shapes.)
- **Palette:** primary `#3e5641`, secondary `#f7d6e0`, accent `#e07a5f`, ink `#22302a`, paper `#fffbf7`.
- **Signage:** awning-print with a blade, hand-painted lettering in title case, paper letters, spot-lit at night. Green awning, buckets of flowers out on the pavement.
- **Staff:** Florist x1 (Wraps, ties, trims stems, writes the little card); Assistant x1 (Changes the water, sweeps petals, carries buckets).
- **Uniform:** smock, apron, gloves; primary with secondary trim. Moss smock, waxed apron, garden gloves in the pocket.
- **Services (Coins, sim minutes):** Hand-tied bunch 40, 10 min · Big apology bunch 95, 15 min.
- **Shelves:** plants 14 (spread); price x1.04; 14 lines from the catalogue.

### Short Back

*Short back. Long chat.*

- **Category:** barber. **Format:** chair-service. **First branch:** market-row. **Hours:** 09:00 to 19:00.
- **Mark:** A comb whose teeth step down like a short back and sides. (8 shapes.)
- **Palette:** primary `#1b263b`, secondary `#e0e1dd`, accent `#c9a227`, ink `#0d1321`, paper `#f8f8f5`.
- **Signage:** blade with a fascia-letters, condensed-caps lettering in upper case, accent letters, halo at night. Navy front, three chairs in a row facing big mirrors.
- **Staff:** Barber x3 (Cuts, trims, talks, shows you the back).
- **Uniform:** tunic, apron; primary with accent trim. Navy tunic, leather-look apron with brass poppers.
- **Services (Coins, sim minutes):** Tidy trim 30, 20 min · Full cut 55, 40 min · Cheek fur tidy 20, 15 min · Hot towel finish 15, 10 min.

### The Lint Trap

*Clean clothes. One sock tax.*

- **Category:** laundromat. **Format:** self-service. **First branch:** market-row. **Hours:** 06:00 to 23:00.
- **Mark:** A washing-machine porthole with one lone sock inside. (6 shapes.)
- **Palette:** primary `#4ea8de`, secondary `#ffffff`, accent `#f4d35e`, ink `#1e3a5f`, paper `#f7fbff`.
- **Signage:** lightbox with a blade, rounded-heavy lettering in title case, ink letters, backlit at night. Glass front, a long row of portholes turning, folding table.
- **Staff:** Attendant x1 (Changes coins, fixes the dryer that sticks, folds).
- **Uniform:** tee, apron; primary with accent trim. Sky tee, yellow apron, pegs clipped on the pocket.
- **Services (Coins, sim minutes):** Wash load 12, 35 min · Dry load 8, 25 min · Wash and fold 40, 90 min.

## Leisure and services

### Quiet Please

*Phones off. Popcorn loud.*

- **Category:** cinema. **Format:** ticketed. **First branch:** tower-quay-plaza. **Hours:** 11:00 to 00:30.
- **Mark:** Two curtains drawn back from a lit screen. (5 shapes.)
- **Palette:** primary `#7b1e1e`, secondary `#f2cc8f`, accent `#f4f1de`, ink `#1f0a0a`, paper `#fff8ec`.
- **Signage:** fascia-letters with a lightbox, wide-geometric lettering in upper case, secondary letters, halo at night. Lit poster cases, a showtimes board, a red carpet strip.
- **Staff:** Box office x1 (Sells the seats, points at the screen number); Snack counter x2 (Pops, scoops, pours, asks sweet or salty); Usher x1 (Tears tickets, shushes, sweeps between showings); Projection x1 (Starts the film, keeps it in focus).
- **Uniform:** shirt, waistcoat, bow-tie, name-badge; primary with secondary trim. Velvet-red waistcoat, gold bow tie, torch on the belt.
- **Menu (Coins):** Big popcorn 16 · Cheese crisps 15 · Large fizz 11 · Pick-and-mix 10 · Film night pair 23.
- **Services (Coins, sim minutes):** Film ticket 30, 120 min · Recliner seat 52, 120 min.

### The Deep End

*Dance first. Regret at breakfast.*

- **Category:** club. **Format:** door-and-bar. **First branch:** lampside. **Hours:** 22:00 to 04:00.
- **Mark:** Three steps going down into a pool, the water line lit. (4 shapes.)
- **Palette:** primary `#0b0f1a`, secondary `#00e5ff`, accent `#ff2e93`, ink `#0b0f1a`, paper `#f5f5f5`.
- **Signage:** neon with a blade, monoline lettering in lower case, secondary letters, neon at night. Arched warehouse door, rope line, a lit stair going down.
- **Staff:** Door host x2 (Checks the list, the card and the mood); Cloakroom x1 (Takes the coat, hands a numbered tag); Bar crew x3 (Pours fast, shouts the price, takes the tap); Resident selector x1 (Plays the records, reads the room); Floor security x2 (Walks the floor, keeps everyone safe).
- **Uniform:** tee, bomber, headset; primary with secondary trim. Black tee and bomber, cyan piping, door crew on headsets.
- **Menu (Coins):** Neon cooler 18 · House pour 14 · Bottle of water 5.
- **Services (Coins, sim minutes):** Entry 40, 240 min · Cloakroom 4, 0 min.

### Half Measures

*Full glasses. Half decisions.*

- **Category:** bar. **Format:** door-and-bar. **First branch:** lampside. **Hours:** 16:00 to 01:00.
- **Mark:** A glass filled exactly halfway, drawn level. (4 shapes.)
- **Palette:** primary `#2f3e46`, secondary `#e9c46a`, accent `#84a98c`, ink `#1b2428`, paper `#f6f1e7`.
- **Signage:** blade with a fascia-letters, hand-painted lettering in title case, secondary letters, spot-lit at night. Slate front, standing tables outside, string lights in the tree.
- **Staff:** Bartender x2 (Pours, polishes, remembers your usual); Glass collector x1 (Collects glasses, wipes tables, lights the candles).
- **Uniform:** shirt, apron; primary with secondary trim. Slate shirt, long amber apron, sleeves rolled.
- **Menu (Coins):** Half a house pour 8 · Full house pour 14 · Herb cordial 12 · Bowl of nuts 6 · Sharing board 36.

### Sweat Equity

*The only investment that hurts on purpose.*

- **Category:** gym. **Format:** ticketed. **First branch:** tower-quay. **Hours:** 06:00 to 22:00.
- **Mark:** A dumbbell whose bar rises like a chart going up. (4 shapes.)
- **Palette:** primary `#14171c`, secondary `#c6f432`, accent `#ff6b35`, ink `#14171c`, paper `#f2f2f2`.
- **Signage:** lightbox, condensed-caps lettering in upper case, secondary letters, backlit at night. Black glass, a row of treadmills facing the street.
- **Staff:** Front desk x1 (Scans the pass, hands a towel, says welcome back); Coach x2 (Corrects form, counts reps, lies about the last one); Cleaner x1 (Wipes the benches nobody else wiped).
- **Uniform:** tee, headband, lanyard; primary with secondary trim. Black tee, lime trim, stopwatch on the lanyard.
- **Menu (Coins):** Protein shake 16 · Bottle of water 5.
- **Services (Coins, sim minutes):** Day pass 25, 90 min · Group class 35, 60 min · Week pass 120, 90 min.

### Tilt Hall

*Lose gracefully. Then lose again.*

- **Category:** arcade. **Format:** self-service. **First branch:** lampside. **Hours:** 12:00 to 01:00.
- **Mark:** A pinball flipper and one ball, the whole thing tilted. (4 shapes.)
- **Palette:** primary `#101935`, secondary `#ffd23f`, accent `#ee4266`, ink `#101935`, paper `#f6f6f6`.
- **Signage:** neon with a fascia-letters, wide-geometric lettering in upper case, secondary letters, neon at night. Dark front, flashing cabinet screens through the glass.
- **Staff:** Floor attendant x2 (Unjams machines, refills prizes, settles disputes); Prize counter x1 (Counts tickets, hands out the rubber duck).
- **Uniform:** tee, cap, lanyard; primary with secondary trim. Navy tee, yellow cap, ring of keys on the lanyard.
- **Services (Coins, sim minutes):** One play 3, 5 min · Ten-play card 25, 50 min · Cabinet hour 40, 60 min.

### Copperhold

*We count it twice so you do not have to.*

- **Category:** bank. **Format:** counter. **First branch:** tower-quay. **Hours:** 09:00 to 17:00.
- **Mark:** Three stacked coins held inside a square bracket. (5 shapes.)
- **Palette:** primary `#1f4e5f`, secondary `#b87333`, accent `#e8d5b7`, ink `#0f2830`, paper `#faf7f2`.
- **Signage:** fascia-letters with a lightbox, high-contrast-serif lettering in title case, accent letters, halo at night. Stone front, a lit lobby of cash machines open all hours.
- **Staff:** Teller x2 (Counts it twice behind the glass, slides it under); Advisor x1 (Explains the Stash, with a pen that is chained down); Guard x1 (Stands by the door, nods at everyone).
- **Uniform:** shirt, blazer, name-badge; primary with secondary trim. Deep teal blazer, copper pin, pressed shirt.
- **Services (Coins, sim minutes):** Cash machine 0, 1 min · Stash desk 0, 5 min · Replacement card 15, 5 min · Safe box, a week 20, 5 min.

### Last Drop

*Fill up. Grab a pie. Get gone.*

- **Category:** fuel. **Format:** forecourt. **First branch:** ring-road. **Hours:** open all hours.
- **Mark:** A single drop with a straight road running through it. (6 shapes.)
- **Palette:** primary `#2e4057`, secondary `#f6ae2d`, accent `#86bbd8`, ink `#1a2433`, paper `#ffffff`.
- **Signage:** canopy with a totem, wide-geometric lettering in upper case, secondary letters, face-lit at night. Lit canopy over four pumps, a price totem by the road.
- **Staff:** Kiosk cashier x1 (Reads the pump number back, sells the pie too); Forecourt attendant x1 (Checks tyres, wipes screens, fills the air line).
- **Uniform:** polo, hi-vis, cap; primary with secondary trim. Navy polo, amber hi-vis vest, navy cap.
- **Services (Coins, sim minutes):** Quarter tank 25, 3 min · Full tank 90, 6 min · Fast charge 35, 25 min · Car wash 20, 8 min.
- **Shelves:** drink 8 (cheap), readymade 8 (cheap), travel 4 (cheap); price x1.25; 20 lines from the catalogue.

### Keyturn Motors

*Sign here. Smell the new seats.*

- **Category:** car-dealer. **Format:** showroom. **First branch:** ring-road. **Hours:** 09:00 to 19:00.
- **Mark:** A key whose head is a steering wheel. (7 shapes.)
- **Palette:** primary `#0e0e10`, secondary `#8f949b`, accent `#3a86ff`, ink `#0e0e10`, paper `#ffffff`.
- **Signage:** totem with a fascia-letters, wide-geometric lettering in upper case, paper letters, halo at night. Glass showroom, cars on turntables, a forecourt of flags.
- **Staff:** Sales advisor x2 (Opens doors, talks through the specs, keeps smiling); Paperwork desk x1 (Prints the papers, hands over the keys); Valet x1 (Brings the car round, polished, for the handover).
- **Uniform:** shirt, blazer, name-badge; primary with accent trim. Black blazer, blue pocket square, shirt pressed sharp.
- **Services (Coins, sim minutes):** Test drive 0, 20 min · Full valet 45, 60 min.
- **On the floor:** compact, hatchback, sedan, family, suv, pickup, large-suv.

## The Row's own shops, on the standard

### The Late Shelf

*Dearer than the market. Nearer than the market.*

- **Category:** convenience. **Format:** browse-and-till. **First branch:** market-row. **Hours:** 07:00 to 23:00. **Trades as venue:** `corner-shop`.
- **Mark:** One shelf on two brackets, a tin and a moon on it. (7 shapes.)
- **Palette:** primary `#4e6470`, secondary `#e0a53f`, accent `#c86f52`, ink `#26323a`, paper `#fbf6ec`.
- **Signage:** fascia-letters with a blade, slab lettering in title case, paper letters, halo at night. Slate-blue fascia, newspaper rack, a lit window until eleven.
- **Staff:** Keeper (Mirek) x1 (Serves, restocks, knows everyone’s late-night usual); Stocker x1 (Fills the fridge, faces the tins, takes the boxes out).
- **Uniform:** shirt, apron, name-badge; primary with secondary trim. Slate shirt, mustard apron.

### The Green Crate

*Crates, shelves, and a grocer who never haggles.*

- **Category:** supermarket. **Format:** browse-and-till. **First branch:** market-row. **Hours:** 08:00 to 20:00. **Trades as venue:** `grocer`.
- **Mark:** A slatted crate seen end-on with one leaf rising from it. (5 shapes.)
- **Palette:** primary `#3f7a63`, secondary `#8bbf6a`, accent `#e2d6c2`, ink `#24352e`, paper `#f9f6ee`.
- **Signage:** fascia-letters with a awning-print, rounded-heavy lettering in title case, paper letters, spot-lit at night. Green awning, crates stacked out front under the window.
- **Staff:** Grocer (Orla) x1 (Weighs, bags, never haggles, always remembers); Crate hand x1 (Carries crates in at eight and out at night).
- **Uniform:** shirt, bib-apron; accent with primary trim. Oat shirt, green canvas bib apron.

### Second Thread

*Mornings only. Worn once by somebody, priced for you.*

- **Category:** secondhand. **Format:** browse-and-till. **First branch:** market-row. **Hours:** 08:00 to 13:00. **Trades as venue:** `clothing-stall`.
- **Mark:** A two-hole button, sewn back on with one bright stitch. (5 shapes.)
- **Palette:** primary `#b8577f`, secondary `#e0a53f`, accent `#e4dccb`, ink `#3a2430`, paper `#fbf6f0`.
- **Signage:** awning-print, hand-painted lettering in title case, paper letters, unlit at night. Stall awning, rails out front, a mirror on a nail.
- **Staff:** Stallholder (Tam) x1 (Sets up at eight, haggles a little, packs at one).
- **Uniform:** smock; primary with accent trim. Rose smock with pins in the collar.

### Nail and Bucket

*Whatever broke this morning, it is on this stall.*

- **Category:** hardware. **Format:** browse-and-till. **First branch:** market-row. **Hours:** 07:00 to 18:00. **Trades as venue:** `hardware-stall`.
- **Mark:** A bucket with one nail standing up in it. (4 shapes.)
- **Palette:** primary `#e0a53f`, secondary `#5f6b63`, accent `#c86f52`, ink `#2b2a26`, paper `#f6f2e8`.
- **Signage:** blade, stencil lettering in upper case, ink letters, unlit at night. Pegboard back wall, buckets of fixings on the front trestle.
- **Staff:** Stallholder (Bruno) x1 (Finds the part from your description. Usually).
- **Uniform:** apron, tool-belt; primary with secondary trim. Mustard canvas apron, tool belt with a pencil.

### Market Hall

*Cheapest food in the city. Bring your own bag.*

- **Category:** market. **Format:** hall-of-counters. **First branch:** market-row. **Hours:** 06:00 to 16:00. **Trades as venue:** `market-stalls`.
- **Mark:** Three stall awnings in a row under one roof line. (5 shapes.)
- **Palette:** primary `#c86f52`, secondary `#e4dccb`, accent `#6f9f8c`, ink `#3a2a22`, paper `#fbf5ea`.
- **Signage:** fascia-letters, slab lettering in upper case, paper letters, spot-lit at night. Brick arch entrance, stall awnings visible down the hall.
- **Staff:** Head trader (Pell) x1 (Calls the prices, wins every haggle); Stall trader x4 (Weighs, bags, shouts the deal of the hour); Porter x1 (Wheels sacks in on a trolley at six).
- **Uniform:** apron, cap; primary with secondary trim. Terracotta aprons, each trader’s own cap.

### The Long Room

*Sofas, lamps and pans, none of them cheap.*

- **Category:** home-furniture. **Format:** showroom. **First branch:** market-row. **Hours:** 10:00 to 18:00. **Trades as venue:** `homeware-showroom`.
- **Mark:** A long room in perspective, a lamp at the far end. (4 shapes.)
- **Palette:** primary `#8aa8c4`, secondary `#d9cdbc`, accent `#e0a53f`, ink `#2a3440`, paper `#fbf8f2`.
- **Signage:** fascia-letters, high-contrast-serif lettering in title case, ink letters, halo at night. Tall windows, a sofa and a lamp lit in each one.
- **Staff:** Showroom keeper (Noor) x1 (Lets you sit on everything, then quotes calmly); Mover x1 (Carries the sofa out. Mentions the stairs).
- **Uniform:** shirt, waistcoat, name-badge; primary with secondary trim. Powder-blue shirt, oat waistcoat.

### The Short Lease

*Wheels, from a bicycle up. Nothing here bites.*

- **Category:** car-dealer. **Format:** showroom. **First branch:** market-row. **Hours:** 09:00 to 19:00. **Trades as venue:** `market-row-dealer`.
- **Mark:** A short stretch of road ending in a key bow. (5 shapes.)
- **Palette:** primary `#4e6470`, secondary `#e0a53f`, accent `#d9cdbc`, ink `#222a30`, paper `#fafaf6`.
- **Signage:** fascia-letters with a totem, condensed-caps lettering in upper case, paper letters, face-lit at night. Forecourt of bikes and scooters, small cars behind glass.
- **Staff:** Dealer (Dace) x1 (Hands you the keys and the speech about care); Mechanic x1 (Pumps tyres, oils chains, checks the brakes).
- **Uniform:** polo, gilet; primary with secondary trim. Slate polo, mustard gilet.
- **On the floor:** bicycle, scooter, motorcycle, compact, hatchback.

