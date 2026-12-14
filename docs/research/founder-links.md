# The founder's links, studied

Lane 9, 14 December 2026, late night. The founder sent these links in
`docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md`. Every page
was fetched today, and every quote and number below comes from the page itself or
from a source named beside it. Where a page refused an automated fetch, that is said,
along with what was used instead.

Each link answers the seven questions of the second directive's §13:

1. What makes it strong.
2. The construction technique.
3. The assets or systems behind it.
4. Whether ROOMATE can use it.
5. The licence terms.
6. Performance.
7. How we do better in three.js WebGL2 on a phone.

Reference games are described by kind (`tools/guards/naming.test.ts`). The engine
maker's city sample is called "the engine city demo" here, as it is in the six
studies.

**Summary for the coordinator**

| Link                          | What it is                                                             | Can we use the content?                                     | Can we use the ideas?                                            | Money or account                                                           |
| ----------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 1. City sample overview       | How the engine city demo was built                                     | **No.** Engine-only content                                 | **Yes**: shape grammar, staged generation, crowd and traffic LOD | None                                                                       |
| 2. City sample PCG            | The same city rebuilt as 18 ordered procedural graphs                  | **No**                                                      | **Yes**: the dependency order, leftover lots, debug massing      | None                                                                       |
| 3. City sample update article | The engine 5.8 update announcement (27 August 2026)                    | **No**                                                      | **Yes**: an agent edits the city as data                         | None                                                                       |
| 4. Environment lighting docs  | The engine's lighting feature index                                    | Not content                                                 | **Yes**: one sun, sky that re-captures, layered fog              | None                                                                       |
| 5. Fab listing                | The city sample itself, free on Fab                                    | **No.** Labelled engine-only                                | Same as 1                                                        | None                                                                       |
| 6. Unity Asset Store pack     | A Tokyo-district environment pack, $399                                | **Not recommended**                                         | Some: signage layering                                           | **Money ($399). Do not buy.**                                              |
| 7. A browser open-world site  | A browser game that builds real cities from open map data              | **No.** Its terms forbid copying code or assets             | **Yes**: tile streaming, typed hero models, generated interiors  | None                                                                       |
| 8. A 3D studio's portfolio    | A studio selling browser 3D work                                       | **No.** All rights reserved; only by commission             | **Yes**: per-asset size budgets, the hero block                  | **Money, if ever commissioned. Not recommended now.**                      |
| Also found: Megascans         | The scanned material and model library, free again since November 2026 | **Probably yes**, under Fab's Standard licence (any engine) | Scanned ground surfaces                                          | **Needs the founder's own Epic or Fab account** and his ruling (see below) |

---

## 1. The engine city demo, overview

<https://dev.epicgames.com/documentation/unreal-engine/city-sample-project-unreal-engine-demonstration>

**1. What makes it strong.**

- **Density without hand placement.** "Billions of polygons from tens of thousands of
  objects", across a city described as about 4 km by 4 km. (The same page also says
  16 square kilometres in its audio section, so it is inconsistent.)
- **Every street is busy.** Thousands of parked cars, moving traffic and crowds come
  from one system.
- **One lighting rig.** The whole city is lit "only by a Directional Light, a Sky
  Light, and emissive materials." The consistency comes from that one rig, not from
  hand-lit scenes.

**2. Construction technique.**

- **A pipeline of stages:** city layout, roads, freeway, lots and sidewalks,
  traffic, buildings and ground, then street furniture, decals and audio. Each stage
  feeds the next; the freeway depends on the road network, and buildings avoid the
  freeway.
- **Buildings come from a shape grammar.** Each building is a volume styled by the
  rules of its style. A volume can be split into a base style and a separate top
  section.
- **Very little custom geometry.** Modular pieces are instanced thousands of times.
  Custom meshes are kept for "collisions, the freeway deck, road decals, and
  non-rectangular roofs."

**3. Assets and systems.**

- An external procedural tool generated a point cloud. An in-engine "Rule Processor"
  turned that cloud into instances.
- One entity framework drives both traffic and crowds, spawned along a lane graph.
- **Near people are fully rigged; far people are vertex-animated static meshes.**
- Parked cars are point clouds along the streets.
- Streaming is a grid of cells that load and unload.

**4. Can ROOMATE use it?** Not the content. Every mesh, material, character and
vehicle is engine content. The ideas transfer directly: our districts are already
data (`docs/DECISIONS.md`, "a district is data, not art").

**5. Licence.**

- The overview page states only that the external building generator needs a
  separate licence from that tool's maker.
- The project is distributed through Fab (see link 5), where it is reported as
  labelled "UE-Only Content – Licensed for Use Only with Unreal Engine-based
  Products". That label is quoted in an Epic forum thread:
  <https://forums.unrealengine.com/t/fab-ue-only-content-licensing/2082870>.
- Epic's Content License Agreement defines UE-Only Content as content "designated as
  only permitted for use in conjunction with Unreal Engine and Unreal Engine-based
  products". This is per the agreement as indexed by search today; the page itself
  refused an automated fetch.
- **So: no use outside that engine, no web game, nothing commercial in ROOMATE.**

**6. Performance.**

- Recommended hardware: a 12-core 3.4 GHz CPU, 64 GB of RAM, and an RTX 2080 class
  GPU with at least 8 GB of video memory.
- The page's own upscaling example takes a frame from 57.5 ms to 33.4 ms.
- That is a workstation budget, two orders of magnitude above a mid-range phone.

**7. How we do better.**

- **Use the same staged idea, at build time.** We generate deterministically from a
  seed into `packages/content`, and ship the result as data. The phone never runs
  the generator.
- **Buildings by shape grammar.** Lane 10's `content/building/kit.ts` holds a grammar
  per architectural family: base, middle, top, corner and shopfront slot (R-31). A
  building is a recipe, not a model.
- **Crowds by distance, the same way the demo does it.**
  - Near (about 12 people): skinned and animated.
  - Middle: vertex-animation textures (VAT) on instanced meshes. Their walk cycles
    play in the vertex shader in one draw call.
  - Far: impostor cards.
  - VAT needs a float texture read in the vertex shader, which WebGL2 supports.
- **Parked cars and traffic on one lane graph** (Lane 12), seeded from the same
  street data.
- **Be better where the demo is thin.** It is a sample, so its buildings are shells.
  Ours have doors that open onto interiors, people who live and work there, and a
  sim that runs it.

## 2. The engine city demo rebuilt with procedural graphs

<https://dev.epicgames.com/documentation/unreal-engine/city-sample-pcg-for-unreal-engine>

**1. What makes it strong.** The whole city is editable. You move a spline for the
city's edge, an artery or a high-rise zone, and everything downstream regenerates in
"a few minutes".

**2. Construction technique.** There are 18 graphs, numbered in the order they run:

1. City shape and arteries.
2. Districts (small, medium, large), sub-districts and blocks.
3. Roads: arteries, collectors and locals, with intersections solved and then
   projected onto the terrain.
4. Two elevated highways.
5. Sidewalk and ground tiles.
6. Lots and footprints, with some lots reserved for plazas or vegetation.
7. **Leftover lots**, filled with plazas and planting.
8. Parking lots.
9. Buildings by district category, with two high-rise zones.
10. Rooftops.
11. A hero tower, held clear by an exclusion zone.
12. A central park at 1:4 scale.
13. Distant city and mountain silhouettes.
14. Piers and warehouses along the shore.

Other details:

- Changing a lower-numbered graph rebuilds everything after it.
- A **debug mode** shows simplified shapes, so a layout can be judged before the
  heavy graphs run.

**3. Assets and systems.**

- Shape grammar definitions (modules, slots and rules) for sidewalks, roads and
  highways.
- 27 building style codes.
- Scanned trees.
- When partitioned, about 2,600 actors on a 128 m grid.

**4. Can ROOMATE use it?** The content and the plugin, no. The method, yes.

**5. Licence.** The page states none. The plugin ships inside the city sample
project, so it carries that project's engine-only terms (link 5).

**6. Performance.** Editing is the expensive part: minutes per full regeneration.
Streaming is off by default and has to be switched on per graph.

**7. How we do better.**

- **Adopt the order as our city pipeline.** `content/city/` runs these stages:
  1. shape;
  2. districts;
  3. streets by class;
  4. lots;
  5. leftover lots, which become plazas, pocket parks and car parks;
  6. buildings by family;
  7. roofs;
  8. hero buildings, held clear by an exclusion zone;
  9. silhouettes (the skyline band, R-30).

  Each stage is a pure function of the one before, with a test per stage.

- **Use the leftover-lot rule.** It is the cheapest way to stop a grid looking
  generated. Every odd-shaped remainder becomes a place: a square, a playground or a
  car park.
- **Add a debug massing view** (a developer toggle, never shown to players). It
  draws every lot as a tinted box with its family code, so Lanes 2 and 10 can review
  a district's layout in one screenshot before art is spent.
- **Make it ours.** A real city of 2,600 actors is not the goal. A smaller city where
  every lot has a purpose, a family and a name, is.

## 3. The update article

<https://www.unrealengine.com/learning/city-sample-gets-a-major-update-with-pcg-and-unreal-mcp-workflows>

The page refused an automated fetch (HTTP 403). The content was taken from Epic's
localised copies, as indexed by search, and from the GameDev.net relay
(<https://gamedev.net/news/5391-city-sample-gets-a-major-update-with-pcg-and-unreal-mcp-workflows/>).

**1. What makes it strong.** For engine 5.8 (27 August 2026), the city was rebuilt
in-engine with procedural graphs. It now has "PCG graph examples that can serve as
baseline references" for the engine's MCP server, so a language model can edit the
city through the graphs. Some of the systems involved are experimental or beta.

**2 and 3. Technique and systems.** Two levels (a full city and a simplified
example), a set of procedural primitives, and a demo plugin. The Fab listing says the
building primitives "support LLM-driven city building through the Unreal MCP
server".

**4. Can ROOMATE use it?** Not the content. The **workflow**, yes, and we are already
most of the way there: our agents edit districts as data in `packages/content`. The
missing pieces are:

- the stage order (link 2);
- one validated schema per stage, so an agent can change a district and a test
  proves it still connects;
- the debug massing view.

**5. Licence.** Same as link 5.

**6. Performance.** Not stated.

**7. How we do better.**

- In our version, an agent's edit is a reviewed data change with a test, not a live
  graph edit.
- The generated city ships as data, so the phone pays nothing for the generator.
- The founder can ask "add a square here", and Lane 2 answers with a diff and a
  screenshot.

## 4. The engine's environment lighting documentation

<https://dev.epicgames.com/documentation/unreal-engine/lighting-the-environment-in-unreal-engine>,
followed into
<https://dev.epicgames.com/documentation/unreal-engine/environmental-light-with-fog-clouds-sky-and-atmosphere-in-unreal-engine>.

**1. What makes it strong.** Every outdoor scene is one coherent rig:

- at most two directional lights (a sun and a moon);
- one sky light that **re-captures the sky as the sun moves**;
- a physical sky atmosphere with aerial perspective;
- exponential height fog layered on top of it;
- volumetric clouds;
- local fog volumes;
- tone mapping in post.

Consistency is the strength: the sky, the ambient light and the fog always agree.

**2 and 3. Technique and systems.** The pages are an index. They give no parameter
values. The systems named are Lumen (global illumination), MegaLights (many local
lights), virtual shadow maps, contact and capsule shadows, IES light profiles, and an
HDRI backdrop tool.

**4. Can ROOMATE use it?** The principles, yes. Ray tracing and Lumen, no: we are
WebGL2 only (CLAUDE.md §7).

**5. Licence.** Documentation. Nothing to license.

**6. Performance.** Lumen with hardware ray tracing is workstation-class. Its
cheaper alternatives are what we build.

**7. How we do better on a phone.**

- **One time-of-day rig in Lane 2's pipeline:**
  - one directional light for the sun or the moon;
  - a sky dome shader;
  - a **set of six pre-filtered environment maps** (dawn, morning, noon, golden
    hour, dusk, night), blended by sim time, instead of re-capturing the sky every
    frame;
  - height fog whose colour is taken from the sky at the horizon, so fog and sky
    always agree;
  - clouds as two scrolling noise layers on the dome.
- **The three local light kinds the engine names, done cheaply:**
  - lamp pools as decals with an IES-shaped falloff texture;
  - shop glow as emissive plus bloom;
  - at most four real point lights near the camera on the high tier.
- **The sun follows the sim clock** (R-21), so every player sees the same hour. This
  is also what one web studio does (link 8).

## 5. The Fab listing

<https://www.fab.com/listings/4898e707-7855-404b-af0e-a505ee690e68>

- **What it is.** "City Sample", by Epic Games, **free**. It is a sample project
  showing how the engine city demo was built. It includes the procedural plugin, and
  three extracted packs are listed separately: Buildings, Vehicles and Crowd.
  - The page's licence field is empty.
  - It says "allows usage with AI: Yes".
  - Its only listed format is the engine itself.
- **Licence.**
  - Reported as **UE-Only Content** (see link 1): usable only with that engine and
    products based on it.
  - The three extracted packs come from the same project, so the same applies until
    their own pages say otherwise.
- **Verdict.** Nothing to download for ROOMATE, and nothing to buy. It is studied
  through links 1 to 3.

## 6. The Unity Asset Store pack

<https://assetstore.unity.com/packages/3d/environments/shibuya-324691>

**1. What makes it strong.** It is sold as a dense, game-ready street environment of
a real Tokyo district. The listing's description and package-contents sections are
empty, so the strength is inferred from its title, its tags and its 3.6 GB size. Its
tags include anime, manga and visual novel.

**2 and 3. Technique and assets.** Not disclosed on the page. It is built for Unity
2022.3, for the Built-in and HDRP render pipelines (not URP).

**4. Can ROOMATE use it?** **No, for three reasons, any one of which is enough:**

- It is a **real, named place**. ROOMATE is a global game: no country-specific
  setting, landmarks or signage (CLAUDE.md §5). Street packs of real districts
  usually carry real-looking shop signs. Because the description is empty, that
  cannot be ruled out without buying the pack.
- **3.6 GB of HDRP content** against our **8 MB first load** and a mid-range phone.
  Even the props would need a full rebuild.
- **The licence fits a web game poorly** (next point).

**5. Licence.**

- **$399, Extension Asset, Single Entity by default** (Multi Entity is available),
  under the Standard Unity Asset Store EULA.
- The store's EULA FAQ (<https://assetstore.unity.com/browse/eula-faq>) does not name
  other engines. Its test is that an asset must be "embedded and integrated into your
  game". It says a product is not counted as incorporating an asset if it is
  "designed to allow your end users to extract or download assets separately".
- A three.js game serves its models to the browser as separate files, so that
  sentence is a real risk.
- Extension assets are licensed **per seat**: one per person who uses the asset.

**6. Performance.** Not stated beyond the size. HDRP is a desktop and console
pipeline.

**7. How we do better.**

- Learn the **layering** a dense street has: overhead signs, blade signs, wires,
  vending machines, bikes and kerbside clutter.
- Build our own from the brand bible (Lane 11) and the decal atlas (Lane 2).

**Money: $399. Recommendation: do not buy.**

## 7. A browser open-world site built from open map data

<https://openworld3d.com/> (the home page, its article "How OpenWorld3D builds a city
in 3D from OpenStreetMap", and its terms page, all read today)

**1. What makes it strong.**

- It runs in a phone browser and builds **any mapped place on Earth**: roads,
  flyovers, rail on viaducts, terrain, traffic that queues at lights, people who
  shelter from rain, day and night, and interiors behind every door.
- It is the closest thing on the founder's list to what we are: a 3D world in a web
  page, with nothing to install.

**2. Construction technique**, from its own article:

- **Tiles about 400 m square**, fetched ahead of the player and dropped behind them.
- Building height comes from the map's tags. Failing that, it is "each level counts
  as roughly three and a half metres". Failing that, it is estimated from the
  building's type and size.
- **Windows "drawn floor by floor"**, a door on the side facing the street, and flat
  roofs with water tanks and air-conditioning units.
- **Typed hero models:** "a minimarket its lit shopfront and branded sign, a petrol
  station its canopy and pumps, a train station its platforms".
- Road width comes from its class. Bridges are lifted onto decks with parapets and
  piers, with ramps that rise smoothly. Railways get ballast, sleepers and rails, and
  elevated lines run on viaducts.
- Terrain comes from 30 m elevation data and is displaced on the GPU.
- **"Every door opens onto an interior made to suit the building"**: interiors are
  generated by building type.

**3. Assets and systems.** OpenStreetMap data, open elevation data, generated meshes,
a traffic and pedestrian simulation, and AI-written chat.

**4. Can ROOMATE use it?**

- **The code and assets, no.** Its terms say: "Do not attempt to copy, extract or
  redistribute the site's code or assets."
- **The map data, no.** It is real places (against the global rule), and the ODbL
  licence adds share-alike duties to any database made from it.
- **The techniques, yes.**

**5. Licence.** The terms of use quoted above, plus map data © OpenStreetMap
contributors under the ODbL.

**6. Performance.**

- "On phones the 3D view uses a lighter graphics setting."
- It admits that "the first moment after you arrive somewhere new can look empty:
  the city literally appears around you".
- Its frames are generated massing: credible from far away, plain up close.

**7. How we do better.**

- **No pop-in.** Our city is fictional and finite, so we can pre-generate every tile
  and **prefetch along the chosen route** when the player confirms a journey (Lane 15
  computes the route, Lane 1 owns the transition). The tile is ready before the
  player arrives.
- **Generated interiors by building type** (Lane 7). The idea is the right one, and
  we have an interior kit to fill it from. Every enterable shell gets a room set
  chosen by its type and price band, so "every door opens" becomes true without
  hand-building each room.
- **Typed hero models on top of generated massing.** The fuel station, the
  minimarket and the station are hand-built. The rest are kit recipes.
- **Art direction it cannot have.** Ours are designed streets with brand identities,
  not real map data rendered generically.

## 8. A 3D studio's portfolio

<https://zorinteractive.com/3d>

**1. What makes it strong.**

- **Tight assets.** Five game-ready characters and vehicles were cut "from 44 MB of
  source to 2.7 MB total". Each file is 259 to 716 KB, and each streams into the page.
- **Two city demos:**
  - a browser city of 2,400 buildings with "a sun driven by a shared city clock";
  - a hand-modelled **hero block**: a hotel, a café and a courtyard, "metre-accurate
    UVs, scanned-quality materials and curated night lighting".

**2. Construction technique.** "Concept → high-poly generation → retopology and
clean-up → PBR textures → meshopt compression → engine import (Unreal, Godot, web)."
Deliverables are GLB or FBX with LODs, 1K to 4K textures and documented naming and
scale.

**3. Assets and systems.**

- The city stills on the page show extruded massing with scattered lit windows and
  labels over places.
- The hero block is the high-quality piece.
- A roleplay game's interface frames the stills. It is not named here.

**4. Can ROOMATE use it?** No. The site is a studio's shop window: "All rights
reserved", no licence offered, and work by commission ("Book a 3D project").

**5. Licence.** None offered. All rights reserved.

**6. Performance.** The per-file sizes above are the useful numbers.

**7. How we do better.**

- **Take its budget as ours.** A hero GLB (car, landmark prop, character outfit)
  lands at **250 to 700 KB** after meshopt and KTX2. Lane 2's intake script (R-28)
  fails any asset over its kind's budget.
- **Use its hero-block pattern for every district.** One block per district is
  modelled to the highest standard. That is where the player arrives and where the
  screenshots are taken. Generated recipes surround it.
- **Go beyond its massing.** Its generated city reads as boxes with lit dots. Ours
  must not: every generated building is a kit recipe with real windows, roofs and a
  ground floor.

**Money: only if a commission were ever wanted. Not recommended now.**

---

## Also found while studying the links: Megascans are free again

The founder's message names Quixel. In November 2026, Epic made the Megascans library
free on Fab "for good". Sources, read today:

- Digital Production, 13 November 2026:
  <https://digitalproduction.com/2026/11/13/quixel-megascans-free-again/>
- CG Channel:
  <https://cgchannel.com/2026/11/epic-has-made-megascans-free-again-for-good-this-time>.
  It refused an automated fetch, so this is per its indexed summary.

**What the licence allows.**

- The assets fall under the **Fab Standard License**.
- Fab's licence summary (<https://www.fab.com/eula>) says they can be used with "any
  compatible tools (usage is not limited to Unreal Engine)".
- Commercial use is allowed.
- The restriction: you may not "resell or redistribute the asset for free on a
  standalone basis".

**What it would give us.** Scanned ground and wall **surfaces** (asphalt, paving,
kerbs, plaster), at a quality the CC0 libraries do not always reach. Its scanned
**models** are heavy and would need the intake pipeline (R-28).

**Why it is not cleared yet.**

1. **Downloading needs an Epic or Fab account.** Accounts belong to ROOMATE and are
   never opened on his behalf (CLAUDE.md §11). **This needs the founder's own
   account.**
2. A web game serves its textures to the browser. Whether that counts as "standalone"
   redistribution needs the **full Fab EULA** read, not its summary. Lane 9 asks the
   founder to rule, or to let us use Megascans only as baked, recompressed KTX2
   inside our own materials.

Until he rules, the CC0 sources stay the only ones used.

## The founder's other named sources

| Source             | Use for ROOMATE                                                                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ArtStation         | Reference only, never assets. Search URLs are listed in each library file. The site refused automated fetches today, so the searches were not run by us. |
| ArchDaily, Dezeen  | Architecture references. The pages we found are linked in each library file.                                                                             |
| e-architect        | Club, bar, station and airport building indexes, linked in the library.                                                                                  |
| designboom         | Its site search (`https://www.designboom.com/?s=<term>`) answers; it has no stable tag pages.                                                            |
| CGarchitect        | Visualisation lighting and composition. Its search (`https://www.cgarchitect.com/search?q=<term>`) answers.                                              |
| Sketchfab          | Inspect models. Use only a model whose own page says CC0, or CC-BY with a credit in `CREDITS.md`. Never "Standard" or "Editorial".                       |
| BlendKit           | Needs an account (the founder's). Per-asset licences. Not used until he rules.                                                                           |
| Blender            | Our offline tool for decimation, baking, impostors and lightmaps (R-28, R-41).                                                                           |
| Mixamo             | Needs an Adobe account (the founder's). Already raised in R-10. Check it against our raccoon rigs before relying on it.                                  |
| Kenney, Quaternius | CC0 per pack page, checked today. Listed per district in the library.                                                                                    |

The full reference library, one file per district type, is in
[library/README.md](library/README.md).
