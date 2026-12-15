# ROOMATE: Life in the Trenches — master game design

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

The single document that holds the whole game in one picture. Written
2026-12-05 by Agent A11 for EBEN STUDIO, synthesising the founder's three
briefs, the batch 1-10 blueprint, the global expansion and the production plan.

**It points rather than repeats.** Every section ends with where the detail
lives. If this document and a detailed document disagree, the detailed one wins
on its own subject, and this one gets corrected.

**Status.** Gate 1, the Clean Demo, is in build. Everything beyond it is design.
Nothing in sections 6 to 10 exists in the game.

---

## Contents

1. The game in one page
2. The pillars
3. The core loop
4. The flat — Gate 1
5. The simulation layer — what makes it feel alive
6. The player's first hour
7. The world beyond the flat
8. The global layer
9. Administration and live operations
10. Production: gates, cost and risk
11. The rules that do not bend

---

## 1. The game in one page

A 3D multiplayer life sim in a mobile browser. You are a raccoon sharing a flat
with other raccoons, most of them other people. Rent is due on a timer. Needs
tick. The fridge empties. Someone takes your pizza and now you have to decide
what kind of flatmate you are.

The flat sits inside a building, inside a neighbourhood, inside a city, inside a
country, on a world map of a hundred destinations. That nesting is the entire
expansion plan: the game grows outward from a room, and nothing already built
has to be torn up to let it.

One connected world. Every screen is a view onto one persistent state — never
an isolated screen, never a disconnected demo. That is the founder's most
important principle and the architectural constraint everything else obeys.

Tone: warm, funny, slightly feral. Nothing cynical, nothing cruel, nothing
country-specific.

---

## 2. The pillars

**Other people are the content.** The comedy, the friction and the reason to
come back are other players. Systems are judged by whether they create a story
you would tell someone: a shared win, a shared disaster, a petty revenge.

**Every event is a choice with a consequence and a possible reward.** The
founder's rule, not a suggestion. A power cut, a landlord, a missing portion of
food — each presents a decision that costs something and might pay.

**A phone in portrait is the real game.** 390 by 844 is the target, not the
smallest supported size. Joystick bottom left, actions bottom right, nothing
in the thumb's way, nothing that needs hover, 44 pixel targets, safe areas
respected, thirty frames a second on a mid-range Android.

**Nothing on screen is filler.** No lorem, no "coming soon", no emoji, no debug
text, no placeholder copy. A screen with nothing in it yet says something
written on purpose.

**One world, configured, not a hundred games.** A country arrives as data,
assets and localised content. The engine never learns a country's name.

**Finish, approve, expand.** Gate 1 complete and approved before Gate 2 starts.

Detail: `CLAUDE.md`, `VISION.md` sections 1, 6 and 9.

---

## 3. The core loop

```
   wake ──> see what the flat has done to you overnight
     │
     v
   decide ──> needs, chores, money, or the roommate who is annoying you
     │
     v
   act ──> cook, clean, work, prank, chat, shop, watch, sleep
     │
     v
   consequence ──> needs move, money moves, a relationship moves,
     │             an event fires, someone reacts
     v
   progress ──> rent paid or not, level, reputation, new things unlocked
     │
     └──> wake
```

Around that daily loop sit three longer ones: the **rent cycle**, which gives
the week its shape and its deadline; the **relationship arc**, which makes the
same action mean different things depending on who you did it to; and the
**progression arc** — level, skills, possessions, home, eventually travel.

The loop is identical in a flat in any country. Only the data around it changes.
That is deliberate, and it is the reason the global expansion is affordable.

Detail: `gameplay/`, `BUILD_SPEC.md` sections on meters, events and economy.

---

## 4. The flat — Gate 1

One flat, four raccoons, real multiplayer. The scope is small on purpose; the
finish is not.

**Space.** A cutaway dollhouse box seen from a fixed three-quarter camera: two
tall back walls, a floor slab with a visible thickness edge, near walls cut low
so nothing hides the characters. Green panelled lower walls, a pale band above,
warm plank floors, chunky low-poly props in flat colour, soft daylight and real
contact shadows. Rooms: living room, kitchen, bedrooms, bathroom, balcony,
hallways, laundry — each with its own activities.

**Characters.** Four approved raccoons — The Boss, The Bill-Payer, The
Freeloader, The Landlord — matched exactly to the approved T-poses, under 12,000
triangles each, with idle, walk and run blending. Movement is quick to
accelerate, short to stop, and turns to face where it is going.

**Systems.** Needs that tick and objects that change them. A day and clock that
moves and tints the light. An economy with rent as its deadline. Interaction
prompts above objects with a verb list on tap. Events that force a choice.

**Interface.** Dark night chrome with a gold brand, taken from the founder's app
board: `#171233` to `#2e2459` surfaces, gold `#f5b427` for primary actions, flat
category colours on ink-outlined cards with a hard bevel, cream for text and for
in-world dialogue panels only. Baloo 2 for display, Nunito for body, Lucide for
icons, no emoji anywhere.

**In the flat**, from the founder's HUD board: a roommates panel, a day and
clock pill, a money chip, needs bars, a radial action wheel, action tags
floating over objects, speech bubbles over characters, a current quest card, an
alert card, and a bottom navigation bar — all re-laid for a phone, with nothing
under the joystick or the action button.

**What "feels like a real game" means here**: a boot and title sequence, a home
screen with a profile and real menu rows, character creation as a screen rather
than a dropdown, settings that persist, loading states everywhere, friendly
failure with a retry, hover-pressed-disabled-focus on every control, sound on
every action, and music that ducks.

Detail: `VISION.md` sections 3, 5 and 7; `VISUAL_TARGET.md`;
`refs/VISUAL_REFERENCE_LIBRARY.md`; `world/`; `ui-ux/`; `BUILD_SPEC.md`.

---

## 5. The simulation layer — what makes it feel alive

The founder calls this one of the biggest missing pieces, and he is right. A
beautiful room with characters standing in it is a screensaver. What turns it
into a world is twelve systems:

| System              | What it must do                                                |
| ------------------- | -------------------------------------------------------------- |
| Character AI        | Make independent decisions, not wait to be told                |
| Daily schedules     | A different routine per character, coherent across a day       |
| Memory              | Remember what you did to them, and for how long it matters     |
| Emotions            | React to the situation and to the relationship, visibly        |
| Navigation          | Walk around furniture and each other without clipping          |
| Object intelligence | Each object advertises the verbs it supports and what it costs |
| Social AI           | Start conversations, answer naturally, give up gracefully      |
| Relationship AI     | Let trust and friendship build and decay over time             |
| Event engine        | Generate incidents that fit the moment, not random noise       |
| World simulation    | Change the environment across the day — light, mess, stock     |
| Autonomy            | Keep acting with no player input at all                        |
| Context awareness   | Respond differently by room, hour and situation                |

The worked example the founder gave is the whole specification in miniature:
you leave dirty dishes; a roommate complains; they wash them, ignore them, or
start an argument — depending on their personality and their relationship with
you. **Coherent routines, not random behaviour.** Random is immediately
legible as random, and it is the single fastest way to make a world feel fake.

Two engineering constraints make this survivable. The rules live in
`packages/sim` as pure deterministic logic with a seeded RNG and a sim clock —
no wall clock, no `Math.random`, no timers — so behaviour is reproducible and
testable. And the server decides everything except the local player's predicted
movement, so four clients always see the same flat.

Detail: `gameplay/`, `technical/`, `global/01-ARCHITECTURE.md`,
`global/00-FOUNDER-BRIEF.md`, `global/01-MISSING-SYSTEMS-BRIEF.md` section 2.

---

## 6. The player's first hour

The test the founder set: someone downloads ROOMATE, opens it, immediately
understands what to do, creates a character, enters the world, learns the
controls and starts enjoying themselves without feeling lost — **and someone
who has played a hundred hours still discovers new things.**

The welcome journey: **Welcome → account (guest play where supported) → choose
your character (name, appearance, outfit, personality) → choose your starting
world → learn the controls → first goals.**

What it must get right:

1. **Playing before signing up.** The first flat is reachable without an
   account. Creating one is offered when the player has something to lose.
2. **Controls taught by doing**, in the flat, in context, never a wall of text.
3. **A first goal in the first minute** — something small, visible, and
   finishable: eat, meet a roommate, find your room.
4. **A reason to come back tomorrow**, stated plainly before the first session
   ends. Usually rent.
5. **Discovery at a hundred hours**, which means content that is not announced:
   rare events, relationship states that only appear after long acquaintance,
   objects that do something unexpected the twentieth time.

Detail: `player-guide/`, `ui-ux/`, `global/01-MISSING-SYSTEMS-BRIEF.md`
section 3.

---

## 7. The world beyond the flat

Designed now so later gates are additive. Nothing here is built.

**The building and the neighbourhood.** Other flats, shared corridors, a
landlord. Then grocers, restaurants, clothing shops, parks, transport hubs,
nightlife. The loop: leave → explore the map → visit → interact or purchase →
complete → return home.

**Jobs and the economy.** Delivery, restaurant work, office assistant, cleaner,
retail, freelance, then your own business. Salaries and pay days, rent and
bills, a bank balance, savings, shopping, promotions, and the unexpected
expense that wrecks a plan. Find → apply → shift → tasks → payment → spend or
save.

**Social.** Friends and relationships, invitations, parties, pranks, arguments
and resolutions, co-op games, household meetings, reputation. Shared sessions,
shared objectives, emotes, and a relationship history that remembers.

**Activities.** Cooking challenges, cleaning competitions, video games, dancing,
sports, shopping challenges, fishing, household competitions.

**Random events.** Power cuts, water problems, unexpected visitors, missing
food, broken appliances, rent reminders, roommate disputes. Every one a choice,
a consequence and a possible reward.

**The in-game phone.** The player's hub inside the fiction: Messages, Contacts,
Bank, Jobs, Map, Calendar, Shopping, Social. It is how a growing game adds
surfaces without adding chrome to the 3D view — because the interface must
complement the 3D world, never overwhelm it.

**Fifteen areas the founder added later**, each of which earns its place by
connecting to the rest rather than sitting beside it: pets, vehicles, weather
and seasons, family and life relationships (kept appropriate to the rating),
construction and property development, creativity and hobbies, sports,
media and content creation, emergency and public services, community
governance, moving and storage, household management, entertainment and
leisure, knowledge and discovery, and personal businesses.

Detail: `gameplay/`, `world/`, `VISION.md` sections 4 and 8,
`global/12-WORLD-AREAS.md`, `global/14-BEYOND-THE-BRIEF.md`.

---

## 8. The global layer

A hundred playable country destinations, international travel, country
lifestyles, cities, economies, airports, embassies, invitations, jobs, housing,
events and global rankings. **An expansion of the original vision, not a
replacement**: players keep their identity, possessions, friendships and
progression wherever they go.

> Every country should feel like its own world, not just a different background
> on the same map.

### The architecture, in four lines

```
ROOMATE CORE ENGINE      characters, multiplayer, economy, inventory, progression
        v
GLOBAL WORLD SYSTEM      country data, cities, travel, localisation, events
        v
COUNTRY PACKS            Nigeria, Japan, the United Kingdom, and 97 more
        v
GLOBAL ADMIN PANEL       manage, configure, approve and monitor every world
```

**One engine, a hundred configurable worlds.** A country arrives as a versioned
pack plus an asset bundle, authored in a tool, published to a CDN, loaded by the
city a player flies to. The code never learns a country's name.

### Research, and the honest part

Nineteen pack sections cover cities, housing, food, transport, work, money,
language, social life, calendar, architecture, daily rhythm and regional
diversity. Every country-specific value is wrapped in a provenance record —
source, source date, confidence, and whether it is researched fact or gameplay
adaptation — and that wrapper is enforced by the schema, not by anyone's good
intentions.

Researching a hundred countries to that standard is two to three years of one
person's full-time work. So the plan ships a **catalogue of a hundred and a
research pipeline**: ten deep at launch, the rest promoted from listed to
playable as research clears review, with the map honest about which is which.

### Travel as gameplay

Not a loading screen. Invitation → preparation → simulated documents → flight
search → cabin class → payment → departure → security → boarding → flight →
arrival → immigration → baggage → customs → ground transport → destination.
Four cabin classes, schedules, prices, refunds, rebooking, delays, missed
flights, baggage, airport retail and rewards, configurable per country.

### Documents, handled carefully

Passport, invitation letters, travel purposes, invented visa categories, forms,
submission, appointments, status, approval and refusal, stay duration,
extensions, study and work pathways, return travel — with embassy, consulate,
immigration and visa centre as distinct places.

This is the most sensitive system in the game. It is designed so it cannot be
mistaken for legal advice: invented category names, a fictional document style,
no real form, body or processing time reproduced, a standing in-fiction
disclaimer, and a reserved-terms check that blocks a publish rather than
warning about it.

### Social across borders, and rankings

Invite friends abroad, host visitors, throw parties, visit each other's flats,
travel as a group, compete, attend festivals, study abroad, work abroad,
relocate, own homes in several countries. **Travelling never erases
home-country progression** — the guarantee the whole system is built around.

Eleven leaderboards rather than one: global, country, city, wealth, career,
social, property, travel, hospitality, events and mini-games, plus seasonal
international competitions, with anti-cheat and ranking integrity treated as
part of the design rather than a patch.

Detail: `global/INDEX.md` and its sixteen files — architecture, pack schema,
research protocol, three worked packs, travel, embassy, social, economy,
admin panel, world areas, visual programme, beyond-the-brief, gate plan, risks.

---

## 9. Administration and live operations

A hundred countries is only affordable if adding one is an authoring job. That
is what the administration platform is for: twenty-two areas, from the global
overview and country management through travel, airports, embassy, economy,
culture, jobs, housing, events, leaderboards, players, invitations,
localisation, content and analytics, to permissions, audit logs, moderation and
content approvals.

Seven roles — Super Admin, World Administrator, Country Administrator, Content
Manager, Economy Administrator, Community Moderator, Events Manager — against a
real capability matrix, with scope enforced server-side.

One founder rule shapes all of it: **every administrative change carries
permissions, audit history and approval controls.** That means a single write
path — draft, review, approve, publish, rollback — with no direct edit of live
data for anyone, a second approver on everything that touches money or a
person's account permanently, and an append-only audit log that not even a
Super Admin can alter.

The stack is the one the repository already uses: Supabase for data, auth and
storage, Vercel for the panel as a separate deployment on a separate domain,
PostHog and Sentry as already named. Nothing new is invented.

**The platform is Gate 8 in its entirety.** Honest cost: three to five months
of one experienced engineer, with the first month spent on permissions, audit
and approvals before a single content screen exists.

Detail: `admin/ADMIN_MASTER_SPEC.md` and the rest of `admin/`;
`global/11-ADMIN-PANEL.md`.

---

## 10. Production: gates, cost and risk

| Gate                   | Delivers                                                                | Can it earn?                                    |
| ---------------------- | ----------------------------------------------------------------------- | ----------------------------------------------- |
| **1 Clean Demo**       | One flat, four raccoons, needs, clock, economy, multiplayer, full shell | No                                              |
| 2 Foundations          | Persistent identity, loadable world data, localisation keys             | No                                              |
| 3 Second country       | One more country end to end, proving the architecture                   | No                                              |
| 4 Travel               | The journey as gameplay                                                 | No                                              |
| 5 Documents            | The embassy and immigration simulation                                  | No                                              |
| 6 International social | Invitations, hosting, group travel, cross-border presence               | No                                              |
| 7 Economy and rankings | Global economy, eleven leaderboards, anti-cheat                         | First gate that can                             |
| 8 Administration       | The panel and the content pipeline                                      | No, but it is what makes 100 countries possible |

Gate 1 is approved by the founder before Gate 2 begins, and each later gate is
planned and approved before it is implemented. Every stage carries scope,
dependencies, technical approach, files affected, acceptance criteria, testing,
regression checks and approval requirements. Working systems are never
overwritten without a written justification.

**The honest risks**, in the order they are likely to hurt:

1. **Research volume.** A hundred countries at this standard is years. Mitigated
   by the catalogue-plus-pipeline plan, not by lowering the standard.
2. **Scope against a demo that is not yet approved.** Three briefs of ambition
   sit on top of one unfinished flat. The gates exist for this.
3. **The documentation simulation being mistaken for advice.** Mitigated
   structurally, in the schema and the publish checks.
4. **Economy inflation.** Irreversible once Coins are in players' hands.
   Mitigated by bands, second approvers and dashboard alerts.
5. **Mobile performance as the world grows.** The budgets are fixed and tested
   against, not aspired to.
6. **Moderation load in a social game with minors in it.** Needs real people
   and a real policy, not only a queue.
7. **The administration platform's cost being discovered late.** It is written
   down here instead.

Detail: `production/`, `global/15-GATE-PLAN.md`, `global/16-RISKS.md`.

---

## 11. The rules that do not bend

- **Gate 1 first**, complete and approved by the founder, before anything else.
- **Mobile first.** 390 by 844 is the target. Test at 390x844, 360x780,
  820x1180, 1180x820 and 1440x900, phone first, every time.
- **Thirty frames a second** on a 2021 mid-range Android, sixty on a recent
  iPhone. First load under 8 MB. Each raccoon under 12,000 triangles.
- **One connected world.** Every screen is a view onto one state.
- **Every event is a choice with a consequence and a possible reward.**
- **No filler.** No lorem, no "coming soon", no emoji, no debug text, no
  generic purple-gradient web-app look.
- **Nothing copied.** The apartment references are screenshots of other games:
  we match palette, camera, scale and weight, and we copy no art, no logo, no
  interface and no layout. No asset without a recorded licence.
- **Global by default.** No country, currency, flag, landmark or slang. One
  invented currency, the Coin.
- **Rules in `packages/sim`, tuning in `packages/content`**, the server decides,
  the client sends intents, zod validates every message.
- **Nothing ships unproven.** Run it, test it, screenshot it, re-audit it with
  a reviewer who has not seen the work.

Where this document and `CLAUDE.md` disagree, `CLAUDE.md` wins.
