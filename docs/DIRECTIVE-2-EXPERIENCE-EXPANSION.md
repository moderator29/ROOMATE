# Directive 2 — the next-level experience expansion

**The founder's second major directive, 9 December.** It follows
`docs/DIRECTIVE.md` and the visual-reference directive recorded in
`docs/refs/experience/00-REFERENCE-INDEX.md`, and it expands them.

Read `CLAUDE.md` first: where this file and `CLAUDE.md` disagree,
`CLAUDE.md` wins. Where this file and `docs/BUILD_SPEC.md` disagree, this
file wins.

**His framing, verbatim, because it governs how every section is read:**

> Do not interpret this document as permission to rebuild everything.
> First inspect the existing project, its implementation, reference
> images, existing functionality, roadmap and agent assignments.
> Preserve everything that already works. Upgrade what is incomplete.
> Correct what is poorly implemented. Build what is missing.

> DO NOT BUILD A WORLD THAT ONLY LOOKS IMPRESSIVE IN SCREENSHOTS. BUILD
> A WORLD THAT IS ACTUALLY INCREDIBLE TO PLAY.

> DO NOT BUILD A COLLECTION OF DISCONNECTED FEATURES. BUILD ONE
> CONNECTED EXPERIENCE.

> ROOMATE should not just be somewhere people play. It should be
> somewhere people want to spend time.

---

## 1. Character presence — the one explicit visual requirement

The playable raccoon needs stronger presence. On entering the game the
character must immediately feel like the main protagonist, not a small
figure in a large environment. The player must be able to see him, read
his expressions and enjoy his animations.

**The founder drew the distinction himself, and it is the correct one:**

> Increase the actual character proportions where appropriate, and
> correct the camera framing and default zoom. Don't simply stretch the
> models or make their heads and bodies disproportionate.

> My recommendation is that Claude tests a slightly taller model and a
> closer default camera **separately**. That way, we can determine
> whether the problem is actual character scale, camera distance, or
> both. We should not distort the original raccoon design to solve a
> camera problem.

**A — proportions.** Review height, body proportions, head-to-body
ratio, leg and arm length, shoulder width, torso, foot size, facial
proportions, silhouette and animation proportions. Increase overall
height and presence _modestly_ where the current implementation reads
too small. Do not scale indiscriminately, do not stretch vertically, do
not produce oversized heads, short legs or distorted anatomy. Keep the
ROOMATE raccoon identity.

**B — the gameplay camera.** The default camera must frame the character
more prominently: full body during exploration, face and expressions
where appropriate, physical interactions, the surrounding environment,
nearby NPCs and interactive objects. Adjust follow distance, camera
height, pitch, field of view, character screen-space size, follow
smoothing, rotation, zoom levels, collision handling and the indoor /
outdoor transition. He must not occupy an excessively small portion of
the screen, and must not be framed so tightly the player cannot
navigate.

**C — scale consistency.** Character height against doors, handles,
furniture, chairs, tables, beds, vehicles, counters, pavements,
crossings, stairs, entrances and NPCs. Do not raise the player without
checking every animation, collision capsule, navigation path, seating
position, door interaction and multiplayer sync.

**D — default presentation.** On entering gameplay the framing should
say: _this is my character, I am controlling this character inside this
world._ Offer zoom controls, but make the default excellent without the
player touching anything.

**E — acceptance tests.** Before-and-after screenshots of: full-body
standing, walking, running, talking to an NPC, sitting, entering a
building, beside a vehicle, interacting with furniture, in a multiplayer
group, inside a normal apartment. Compare. Confirm he is visibly more
prominent and that nothing broke.

### What this session measured, 9 December

Verified by running the real functions in
`apps/client/src/scene/cameraFraming.ts` against the tuning in
`packages/content/src/palette.ts`:

| viewport            | framedWidth wants | camera sits at | raccoon  | % of height | bound by       |
| ------------------- | ----------------- | -------------- | -------- | ----------- | -------------- |
| phone 844x390       | 4.03 m            | **10.00 m**    | 60.6 px  | **15.5%**   | `distanceNear` |
| phone-small 780x360 | 4.03 m            | 10.00 m        | 56.0 px  | 15.5%       | `distanceNear` |
| tablet 1180x820     | 6.06 m            | 10.00 m        | 127.4 px | 15.5%       | `distanceNear` |
| desktop 1440x900    | 5.45 m            | 10.00 m        | 139.9 px | 15.5%       | `distanceNear` |
| upright 390x844     | 18.88 m           | 12.00 m        | 99.3 px  | 11.8%       | `distanceMid`  |

**`CAMERA.framedWidth: 5.5` is dead on every playing size.** On all four
landscape viewports `distanceForAspect` clamps to the `distanceNear`
floor of 10 m, so the framedWidth tuning never binds. One constant sets
the resting camera, which is why the figure is 15.5% on a phone and
15.5% on a desktop alike — this is not a responsive-layout problem.

Ladder stops at 844x390: `character` 6.40 m = 24.3%, `room` 10.00 m =
15.5%, `building` 17.00 m = 9.1%, `neighbourhood` 34.00 m = 4.6%, `city`
70.00 m = 2.2%. At pitch 27 the arithmetic is `px = 606.2 / distance`.

Clearance ceiling `CAMERA_FEEL.clearHeight` is 2.95 m, and the
`character` stop already sits at 6.40 m indoors with
`cameraClearance.test.ts`, `cameraZoom.test.ts` and `cameraLadder.test.ts`
green — 33 tests. So a resting distance near 7 m is inside
already-tested clearance headroom.

**Working hypothesis, to be tested not assumed: this is a camera
problem, not a character-scale problem, and `characterHeight: 1.1`
should not change.** The founder's two-arm experiment is what settles
it, and the result belongs in this file when it lands.

---

## 2. Personality as a major feature

Characters should be one of ROOMATE's biggest attractions — recognised
and remembered for their personalities.

Each meaningful character may carry: personality, humour style, mood,
confidence, interests, social preferences, habits, goals, relationships,
communication style, skills, occupation, daily routine, favourite
activities, memories, preferences and individual reactions.

Archetypes are flexible starting points, never permanent stereotypes:
the funny friend, the quiet observer, the neighbourhood gossip, the
ambitious professional, the dramatic neighbour, the confident socialite,
the playful troublemaker, the friendly shopkeeper, the serious manager,
the unpredictable entertainer, the generous neighbour, the competitive
friend, the mysterious stranger, the romantic, the adventurous explorer.

Personality must emerge through **behaviour**. Two characters must not
sound or act like copies of each other.

Characters evolve: a friend behaves differently from a stranger, someone
who attended parties with the player has shared experiences to refer to,
a character who changes job has a different routine, a character who
gains a skill can use it. Residents have lives beyond the player.

**Where we actually stand, verified 9 December:** a personality in
`packages/content/src/personalities.ts` is four numbers of per-hour need
drift (`energy`, `hygiene`, `fun`, `social`) and nothing else — no
dialogue, no reactions, no gestures, no behaviour. And
`packages/sim/src/ai/memory.ts` holds grievances only: a bounded,
decaying list, with no memory of a good moment. Both are real gaps and
neither is an art problem.

---

## 3. A city that feels like a real society

Not a collection of buildings. Life at different times of day, driven by
schedules and simulation state — never random animations.

**Morning:** waking, leaving apartments, commuting, shops opening,
breakfast, deliveries, students travelling, transport becoming active.
**Afternoon:** busy shops, restaurant customers, work breaks, friends
meeting, deliveries completing, public spaces active.
**Evening:** returning home, friends meeting, restaurants filling, shops
closing, clubs preparing, outdoor activity, social events.
**Night:** nightlife, parties, late restaurants, night transport, quiet
residential streets, streetlights and lit windows, night routines.

**Environmental storytelling.** Shop notices, information boards, posters
for local events, advertisements for fictional businesses, community
announcements, shop displays, delivery areas, seating, street furniture,
bins, street signs, bus stops, parking, building directories, apartment
nameplates, noticeboards, interior decoration. Every detail visually
coherent.

_Constraint from `CLAUDE.md` §5 that bites hardest here: no
country-specific setting, currency, slang, flags or landmarks, and
`tools/guards/naming.test.ts` plus `packages/world/src/neutrality.test.ts`
fail the build on a breach. Any sign, poster or notice is geometry or
texture with no real-world text._

---

## 4. A deeper social system

Beyond a friend list. Dimensions: friendship, trust, familiarity,
romance, respect, rivalry, cooperation, household, workplace, family
where supported — without becoming confusing numerical meters with no
gameplay behind them.

Relationship state unlocks interactions: strangers introduce themselves,
acquaintances make small talk, friends visit, close friends share inside
jokes, best friends get special activities, rivals compete, colleagues
develop workplace relationships, neighbours grow close over time.

Activities: invite to lunch, arrange a group outing, visit a friend,
host a dinner, organise a party, celebrate an achievement, give gifts,
share photographs, plan trips, attend public events, enter competitions,
resolve disagreements. Contextual, animated, connected to real state.

---

## 5. Multiplayer as the reason to choose ROOMATE

The target line: _"Come online. Let's meet in ROOMATE."_

**A — shared homes.** Visiting, house rules, guest permissions, shared
activities, group photographs, household events, cooking together,
television, music, dancing, sitting together, furniture interactions.
Ownership and access permissions stay authoritative.

**B — parties and events.** The host selects a venue, invites friends,
sets a description, chooses activities, manages guest access, starts and
ends the event. Guests accept, travel, arrive and greet, socialise,
dance, play, photograph, leave.

**C — mini-games.** Hide-and-seek, dance battles, trivia, charades,
fashion, cooking, racing, photography challenges, scavenger hunts, team
challenges, sports, board games, arcade. **Start with a small number of
exceptionally polished working activities. Do not create twenty empty
mini-game screens.**

**D — shared experiences**, cooperative rather than only competitive:
decorating a home, completing a delivery, running a market stall,
organising a community event, exploring the city, a festival, a
location-based challenge, preparing a group meal. Clear rules,
synchronized state.

---

## 6. Events and activities ecosystem

Daily events, weekly activities, public events, private parties,
community competitions, sports, nightlife, cultural events in ROOMATE's
fictional world, shopping promotions, career fairs, seasonal events,
neighbourhood gatherings, special NPC activities.

An in-game event calendar, surfaced in the phone, on public
noticeboards, in location interfaces, in social feeds, in notifications
and in NPC conversation. Players discover, join, attend and participate,
with real attendance, activity and reward states. **No fake events that
exist only in the calendar.**

---

## 7. A more interactive world

Real physical interactions with animations, positioning, validation and
state transitions — not buttons changing labels.

**Apartment:** sit, sleep, cook, clean, wash dishes, television, read,
computer, decorate, invite guests, music, appliances.
**Restaurant:** enter, find a table, sit, browse the menu, order, pay,
eat, socialise, review where supported.
**Shops:** enter, browse, inspect, try on, purchase, pay, collect, leave.
**Public spaces:** sit, exercise, play, talk, meet people, join an event,
photograph, participate.
**Vehicles:** approach, enter, sit, start, drive, park, exit, travel.

---

## 8. Character creation and personalisation

Audit and expand the existing creator: body proportions, height within
balanced limits, face, eyes, fur, hair where applicable, clothing,
footwear, accessories, colour variations, personality, starting
interests, social preferences, animations and expressions.

Preserve the original raccoon designs. Do not turn the creator into a
generic character generator that loses the game's identity. Consider
saved outfits, multiple looks and animation preview. Responsive and
visually clear.

---

## 9. The phone as a complete digital companion

Wallet, banking, transactions, contacts, direct messages, group chats,
social feed, events, calendar, jobs, shopping, housing, travel,
ride-hailing, delivery, bookings, notifications, profile, inventory,
settings.

**Contextually connected.** A friend sends a party invitation; the player
opens it, accepts; the event joins the calendar; the player navigates to
the venue; the game knows they arrived; they participate; it later
appears in memories. **Everything must be connected. Do not create
disconnected mock applications.**

---

## 10. Careers, business and financial life

Paths: retail, hospitality, restaurant work, healthcare, education,
office, creative, transport, delivery, security, maintenance, property,
entertainment, business ownership.

Job applications, interviews where appropriate, schedules, salaries,
performance, skills, promotions, progression, workplace relationships,
meaningful activities.

**Business ownership:** own a business, hire employees, manage stock, set
prices within limits, serve customers, improve premises, earn revenue,
pay costs, build reputation. **Start with one or two well-designed
models rather than pretending every business type is simulated.**

The economy stays secure, persistent and balanced. All transactions
validated by authoritative backend systems — which in our stack means
the server decides, the client sends intents and never results, and
every client message is validated with zod (`CLAUDE.md` §8).

---

## 11. Transport and travel

Walking, bicycles, motorcycles, cars, taxis, buses, terminals, ferries,
airports where supported. Ride-hailing, shared trips, bookings, vehicle
ownership, parking, customisation where appropriate, travel
notifications, group travel coordination.

Vehicles physically usable and properly positioned. Roads,
intersections, pavements, parking and traffic coherent. **Do not scatter
vehicles randomly. Do not use primitive placeholder vehicles as
production assets.**

---

## 12. Entertainment content

**Indoor:** arcades, bowling, karaoke, cinema, board games, music venues,
dance spaces, indoor sports, creative workshops.
**Outdoor:** parks, sports pitches, public performances, community
events, outdoor markets, photography locations, group competitions,
picnics, outdoor fitness.
**Social:** parties, fashion competitions, group outings, neighbourhood
gatherings, friend challenges, social clubs, hobby groups.
**Personal:** collecting, decorating, photography, skill development,
music, reading, cooking, personal achievements.

Evaluate which fit the established world and the technical roadmap.

---

## 13. Funny without being repetitive — a permanent requirement

The humour engine uses personality, relationships, mood, location,
context, previous interactions, event history, social group and activity
state.

Different humour styles and content variations. Characters must not all
use the same dialogue. Avoid repetitive jokes, forced slang, constant
sarcasm and random behaviour.

> Some moments should be funny. Some should be warm. Some should be
> surprising. Some should be emotional. Some should simply be peaceful.
> This variation is what makes a believable social world.

Implement frequency limits and content history.

---

## 14. Photography and memory

In-game camera, selfies, group photographs, poses, photo mode, camera
positioning, albums, shared photographs, event memories, character
memories.

**A photograph must be captured from the actual game scene. Do not
generate fake photographs unrelated to the player's real experience.**
Privacy controls for shared images.

_Engineering note: a WebGL drawing buffer is cleared once composited, so
a canvas readback returns blank. A real in-game camera has to render to
a target deliberately, not scrape the canvas after the fact._

---

## 15. A more personal world

Daily schedule, personal goals, home routines, social calendar,
relationships, skills, career, achievements, collections, favourite
activities, hobbies, home decoration, clothing, vehicle ownership,
social history.

Different lifestyles: careers and business; friendships and parties;
collecting, decorating and exploration; social events and entertainment.
**Do not force everyone into the same progression path.**

---

## 16. Stronger world feedback

Nearby NPCs notice unusual activity. Friends react to achievements.
Shopkeepers recognise returning customers. Neighbours acknowledge
previous encounters. Characters respond to the environment. Public
spaces get busier during events. A completed event changes social
records. A purchased item appears in the right inventory and location. A
booking produces a real reservation state. A completed job changes
earnings and career state.

**Never fake a world response that does not correspond to a real state
change.**

---

## 17. Audio, music and atmosphere

Distinct audio environments for residential streets, shops, restaurants,
parks, clubs, apartments, workplaces, transport terminals, harbour areas
and events.

Improve footsteps, doors, vehicles, character reactions, conversations,
ambient city sound, UI feedback, music and interaction sounds. Spatial
audio where appropriate. Independent volume settings and accessibility
options.

_Known open items: the street has no footsteps and no room tone, and
footstep cadence does not follow speed._

---

## 18. Performance and technical quality

Audit frame rate, frame-time consistency, CPU, GPU, memory, texture
loading, draw calls, shadow costs, animation costs, NPC simulation,
multiplayer traffic, asset streaming and latency.

Introduce level of detail, occlusion culling, instancing, efficient
animation updates, NPC simulation distance, asset streaming, texture
compression and scalable graphics settings. Do not simulate every
distant NPC at full fidelity. Do not hide performance problems behind
reduced visual quality.

**There is no GPU in the build container.** The flat renders at about
one frame per second here. A frame rate can never be measured or claimed
from this machine; report draw calls, triangles, texture memory and
bundle size. Instanced batching is keyed `surface|colour|opacity`: a new
colour is a new draw call, a thousand copies of an existing colour are
free. In the flat each mesh costs two calls because of the shadow map.
Street measures 37 day / 39 night against a budget of 40
(`docs/GRAPHICS.md` line 194); the flat measures about 125-139 and has
no published budget.

---

## 19. Accessibility and comfort

Text size, contrast, UI scaling, camera sensitivity, movement
sensitivity, control remapping where supported, sound settings,
subtitles, dialogue speed, reduced motion, notification settings,
privacy controls, multiplayer permissions.

The interface must work properly in landscape across supported sizes.
**Interface panels must not obscure the character or important world
interactions** — which is `CLAUDE.md` §3: controls on the edges, the
middle of the screen is the game.

---

## 20. Discovery and retention

Daily activities, weekly challenges, achievements, collectibles, new
social opportunities, community events, career milestones, skill
progression, new locations, personal goals, friend activities,
limited-time fictional events.

Rewards meaningful and balanced. **Avoid aggressive monetisation,
artificial pressure and notification spam. The player should return
because the world is enjoyable, not because the game punishes them for
being away.**

---

## 21. Four districts, four experiences

**MARKET ROW. LAMPSIDE. THE GREEN. SALTMERE.**

Each needs a distinct identity, different NPC personalities and
routines, different social activities, different event opportunities,
different atmosphere, different places to explore and different reasons
to visit — connecting into one coherent world.

Do not introduce new districts or replace established locations without
updating the canonical world design. **Market Row is the first fully
polished demonstration district** — the founder's own sequencing: prove
the experience there before spreading half-finished entertainment
systems across all four.

---

## 22. Suggestions evaluated proactively

For each opportunity: state the player benefit, identify the required
systems, estimate complexity, identify dependencies, check for overlap
with existing work, recommend a priority, add it to the roadmap,
implement when approved.

Classify as **essential / high-impact / valuable / experimental / future
possibility**. Do not turn every suggestion into an immediate task.

---

## 23. Implementation priority

**Do not attempt all of this simultaneously.**

1. **Immediate experience corrections** — character scale and presence,
   default camera framing, animation quality, existing interaction
   improvements, existing humour systems, core NPC personality, core
   social interaction, existing frontend polish.
2. **Social and multiplayer depth** — friend visits, synchronized
   gestures, shared activities, parties, group conversations, social
   invitations, shared memories.
3. **Living world** — NPC schedules, location activities, environmental
   storytelling, world events, day/night routines, social encounters.
4. **Lifestyle expansion** — jobs, business, home life, shopping,
   travel, photography, personalisation, events.
5. **World expansion and polish** — more activity types, deeper district
   identities, additional interiors, more content, advanced social
   features, performance refinement, accessibility.

Adjust the order if repository dependencies show another sequence is
safer.

---

## 24. Agent workflow

**AGENT 1** — world, gameplay, characters, NPCs, camera, animations,
physical interactions, vehicles, environments, multiplayer gameplay.

**AGENT 2** — frontend, phone, social experience, interaction
presentation, HUD, notifications, messaging, activities, events, visual
polish.

Both read the canonical vision, the humour directive and the visual
reference register; inspect their task queues and the existing
implementation; coordinate shared contracts; avoid duplicate systems;
record progress; run tests; provide evidence; continue with the next
unblocked task.

> Do not claim that an agent is working if its task has stopped. Do not
> claim that a feature is complete without actual testing. Do not create
> duplicate documentation.

---

## 25. Testing and evidence

Test through actual gameplay. Before-and-after screenshots for the
character scale and camera changes.

Test: player character default size; camera framing; walking and
running; NPC conversation; facial expressions; group interactions;
multiplayer visits; party activities; social notifications; phone
messaging; shopping; jobs; home activities; vehicle interactions;
district exploration; NPC schedules; day/night changes; performance with
multiple characters; network disconnection; accessibility settings.

Report per feature: status, evidence, files changed, dependencies, known
issues, next action. Status vocabulary:

`NOT STARTED` · `IN PROGRESS` · `BLOCKED` · `IMPLEMENTED` · `TESTED` ·
`NEEDS IMPROVEMENT`

> A screen existing does not mean its underlying feature works. A
> character animation playing does not mean the interaction system is
> complete. A multiplayer invitation appearing does not mean the
> multiplayer activity works.

---

## Further reference categories to build into the library

Character expressions · apartment social life · nightlife · character
customisation · the living city · community activities · digital social
life · photography.

See `docs/refs/experience/00-REFERENCE-INDEX.md` for the twenty-three
references held so far and the eleven lessons drawn from them.

---

## Five recommended roadmap features

- **ROOMATE Memories** — a collection of real experiences: photographs,
  parties attended, friends met, achievements, memorable events, which
  characters can refer to.
- **ROOMATE Community Events** — city-wide events that bring players
  together: competitions, festivals, performances, markets.
- **ROOMATE Home Identity** — homes that represent a personality, host
  guests, can be customised and shown off.
- **ROOMATE Player Businesses** — run a café or shop, hire employees,
  serve NPCs and players, build a reputation.
- **ROOMATE City Adventures** — scavenger hunts, friend challenges,
  exploration missions, unexpected discoveries that reward exploring
  together.

---

## The next milestone: the ROOMATE Social Life Demo

The founder's own strongest recommendation — not all 25 sections, but
one playable, polished slice:

- A properly scaled, expressive raccoon character.
- A well-framed third-person camera.
- A populated Market Row.
- NPCs with distinct personalities.
- Real conversations and funny physical reactions.
- A working friend invitation.
- Two or more players meeting in the world.
- A shared social activity.
- A functioning phone notification.
- A memorable event that the game records.

> One beautiful, properly functioning social experience is worth much
> more than 50 unfinished features.
