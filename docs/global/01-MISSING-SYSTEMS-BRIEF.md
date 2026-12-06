# ROOMATE — Complete World, Player Experience & Production Systems

The founder's third brief, received 2026-12-05. **Design only; Gate 1 first.**

> Don't just add more locations. Think of everything that makes a world
> believable, playable, understandable, enjoyable, polished and expandable.

The test the founder set: someone downloads ROOMATE, opens it, immediately
understands what to do, creates a character, enters the world, learns the
controls and starts enjoying themselves without feeling lost — **and someone
who has played a hundred hours still discovers new things.**

## 1. Fifteen gameplay areas not yet covered

Pets and animal companions · Vehicles and personal transport · Weather,
seasons and environment · Family and life relationships (kept appropriate to
the game's audience and rating) · Construction and property development ·
Creativity and hobbies · Sports and competition · Media and content creation ·
Emergency and public services · Community and neighbourhood governance ·
Moving and storage · Household management · Entertainment and leisure ·
Knowledge and discovery · Personal businesses and entrepreneurship.

## 2. The intelligence that makes ROOMATE feel alive

**The founder calls this one of the biggest missing pieces.** The game needs a
simulation layer, not characters standing in attractive environments.

| System              | Expected behaviour                               |
| ------------------- | ------------------------------------------------ |
| Character AI        | Characters make independent decisions            |
| Daily schedules     | Different routines for each character            |
| Memory              | Remember meaningful player interactions          |
| Emotions            | Reactions to situations and relationships        |
| Navigation          | Walk around objects and avoid collisions         |
| Object intelligence | Objects expose appropriate interactions          |
| Social AI           | Initiate conversations and respond naturally     |
| Relationship AI     | Friendship and trust develop over time           |
| Event engine        | Generates context-appropriate incidents          |
| World simulation    | Environments change throughout the day           |
| Autonomy            | Characters continue activities without commands  |
| Context awareness   | Reactions depend on location, time and situation |

Worked example: you leave dirty dishes. A roommate complains. They might wash
them, ignore them, or start an argument — depending on their personality and
their relationship with you. **Characters have coherent routines, not random
behaviour.**

## 3. A complete first-time player experience

The welcome journey: Welcome → Create your account (guest play where supported)
→ Choose your character (name, appearance, outfit, basic personality) → Choose
your starting world → learn the controls → first goals.

## 4. The architecture the founder recommends

**Do not build a hundred separate games. Build one ROOMATE engine with a
hundred configurable country worlds.**

```
ROOMATE CORE ENGINE
Characters · Multiplayer · Economy · Inventory · Progression
        ↓
GLOBAL WORLD SYSTEM
Country data · Cities · Travel · Localisation · Events
        ↓
COUNTRY PACKS (Nigeria, Japan, UK, …97 more)
        ↓
GLOBAL ADMIN PANEL
Manage, configure, approve and monitor every world
```

A new country arrives through data, environments, localised content and
configured systems — **without rewriting the core game**.

The founder's own biggest idea: a player has a home, a second home abroad,
international friends and a travel history. Start in Lagos, study in London,
work in Tokyo, visit friends in Dubai, return home for a festival. **Treat the
hundred countries as the beginning, not the ceiling.**

## 5. The documentation structure to build into

The founder specified a `docs/` tree: `gameplay/`, `world/`, `player-guide/`,
`ui-ux/`, `admin/`, `technical/`, `production/`, plus top-level `README.md`,
`GAME_VISION.md`, `MASTER_GAME_DESIGN.md` and `BUILD_SPEC.md`. We are building
it out now, in parallel with the Gate 1 demo.
