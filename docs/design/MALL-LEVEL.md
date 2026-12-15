# Glasswharf at the founder's level: a mall that is alive

MALL agent, 15 December 2026. The founder's request, word for word:

> Shopping mall with Moderna's looks inside staffs inside people around inside too complex too many many others you get me ?

(`docs/refs/chat-prompts/2026-12-15-mall-full-of-life.md`)

The shell (atrium, galleries, skylight, slatted timber, trees, glass lifts) was already
the right building. What it lacked was everything that makes a mall a mall: people,
staff and stocked shops. This is a quality upgrade of our own art, not a new style:
same raccoons and townsfolk, same materials kit, same camera.

## 1. What each reference gives us

**`benchmark/2026-12-14-architecture-interiors/ref-mall-atrium-skylight.jpg`**

- Match: the floor is _full_: a hundred or more small figures spread evenly across every
  level, walking in all directions, plus a café island with every table taken.
- Match: shopfronts glow warm from inside, each a different colour of light, with lit
  goods visible through the glass, and a polished pale floor that reflects them.

**`benchmark/2026-12-14-vehicles-residential/ref-mall-gallery-boutiques.jpg`**

- Match: the gallery is a corridor of lit boutiques with mannequins in the windows,
  shelving lit inside, dark polished stone floor, planters and a lounge chair island.
- Match: people walk with bags and luggage at eye level, close to the camera; the
  near ones read as individuals, the far ones as a dense stream.

**`city/17-transit-hub-buses-crowd.jpg`**

- Match: the crowd clusters where there is a reason (doors, a kiosk, benches) and thins
  between: density with structure, not a uniform spray.
- Match: every shop unit along the concourse is lit and has a sign; no blank bays.

**`city/18-lowpoly-plaza-neon-crowd.jpg`**

- Match: our own stylised level: chunky readable figures, each with a different
  colour, and lots of small props (umbrellas, carts, signs) giving the space jobs.
- Match: staff are where the work is: a cook at a hatch, a vendor at a cart.

**`city/19-village-park-characters-busy.jpg`**

- Match: characters _do_ things (fish, garden, sit and read) rather than stand: our
  sitters, browsers, queuers and talkers.
- Match: warm saturated light and soft shadows that give each figure weight.

**`city/20-cutaway-rooms-crowd-hud.jpg`**

- Match: every room is full of people at stations and visitors between them;
  each room's fit-out is distinct (labs, wards, lecture hall) and dense with kit.
- Match: staff at their stations read by position and uniform colour, not by labels.

**`benchmark/2026-12-14-quality-bar/`** (the bar)

- Match: lit signage with real depth, strong contrast between lit fronts and the
  floor, and clean, crisp edges at phone size.
- We do not copy its realistic style: GRAPHICS.md §0 keeps ours.

## 2. The plan (what "done" means here)

1. **People** (`world/mall/people/`): the street's own crowd renderer (`life/Crowd.tsx`:
   near tier full skinned model, far tier one-draw-call flipbook, ground shade) is
   fed a mall snapshot every frame. Same models, same 0.82 size, barefoot, coat tints
   for variety. The renderer gains one optional field, `floorY`, so a person can stand
   on Level 1 or 2 or on an escalator step. Shoppers walk gallery loops with window
   stops, ride the escalators up and down, sit on benches and at the food court,
   browse inside shops, queue at tills and counters, and stand in talking groups.
   Bags are one instanced mesh; cleaners' carts another. Density follows the hour.
2. **Staff**: security, cleaners and the information desk come from the workers rota
   (`atwork`, workplace `the-mall`); shop assistants, cashiers and cooks come from
   each fit-out's own staff marks (`shopFit.ts`) and the mall's staffing data
   (`content/mall/people.ts`). Uniform colours by job.
3. **Shops**: every fit declares its till, staff and browse spots; new fits for a
   supermarket (aisles, trolleys, checkouts), toys, phones, jewellery (glass cases),
   books, sports, fitting rooms in fashion. Food court with eight counters and a
   seating sea in the east hall. Kiosks on the concourse.
4. **Modern look**: ad screens with our own art, lit fronts, warm cove lines.
5. **Life**: the existing `mall-atrium` sound zone plus crowd chatter scaled by count.

Budgets: one extra draw call for the whole crowd far tier, one for bags, one for carts;
at most `CROWD_LOD.nearCount` skinned people. Nothing loads until the mall mounts.
Frame rate is not claimed: this container has no GPU.
