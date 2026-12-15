# ROOMATE documentation

Everything written about ROOMATE: Life in the Trenches lives here. This page is
the map. Thirty seconds should be enough to find anything.

**New here? The live direction is four files:** `founder/FOUNDER-DIRECTION.md`, `ART-DIRECTION.md`, `founder/COMEDY-LIBRARY.md` and `TODO.md`. They outrank everything else in this folder. The rest is background and history: the design, contracts and research are still useful for facts and ideas, and any look they describe is translated into the locked art direction.
`MASTER_GAME_DESIGN.md`, then `TODO.md` to see where the build actually stands.

---

## Start here

| File                    | What it is                                                                     |
| ----------------------- | ------------------------------------------------------------------------------ |
| `GAME_VISION.md`        | What ROOMATE is, who it is for, why it is different. Two pages, for anyone     |
| `MASTER_GAME_DESIGN.md` | The whole design in one place, pointing at the detail rather than repeating it |
| `../CLAUDE.md`          | How the team works. Outranks everything in this folder                         |
| `VISION.md`             | The team brief: brand, art bar, the batch 1-10 world, what Gate 1 means        |
| `BUILD_SPEC.md`         | The engineering source of truth: scope, data models, build order               |

## The live state of the build

| File           | What it is                                                               |
| -------------- | ------------------------------------------------------------------------ |
| `TODO.md`      | The task list. Current. Start here to know what is done and what is next |
| `DECISIONS.md` | One dated line per decision already taken. Do not re-decide these        |
| `IDEAS.md`     | Proposed, not approved. Waiting on the founder                           |
| `BACKLOG.md`   | Known work not yet scheduled                                             |

## Design, by area

| Folder          | What is in it                                                                |
| --------------- | ---------------------------------------------------------------------------- |
| `gameplay/`     | Systems the player touches: needs, chores, events, jobs, social, progression |
| `world/`        | The apartment, the neighbourhood, and the twenty world areas                 |
| `player-guide/` | The game explained to a player: onboarding, controls, how everything works   |
| `ui-ux/`        | Screens, components, tokens, motion, accessibility, mobile layout            |
| `technical/`    | Architecture, networking, data, performance, services                        |
| `production/`   | Gates, sequencing, estimates, risks, what things cost                        |
| `global/`       | The hundred-country expansion: country packs, travel, embassy, rankings      |
| `admin/`        | The staff administration platform: areas, roles, approvals, audit            |

Each folder has its own `README.md` or `INDEX.md` listing its files.

## Art direction

| Path                               | What it is                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------------- |
| `refs/`                            | The founder's reference images. The visual source of truth                       |
| `refs/VISUAL_REFERENCE_LIBRARY.md` | Every reference catalogued: what it shows, what we take, what we must never copy |
| `refs/README.md`                   | The short version                                                                |
| `refs/characters/README.md`        | The approved raccoons                                                            |
| `VISUAL_TARGET.md`                 | Measured values for the world: palette, walls, floors, camera                    |
| `screens/`                         | Screenshots of the real build, at the five required sizes                        |

## Working references

| Path            | What it is                                                            |
| --------------- | --------------------------------------------------------------------- |
| `SOURCES.md`    | Where to get libraries, assets, sounds, fonts, and under what licence |
| `NETWORK.md`    | Hosts the build needs, and reference material worth studying          |
| `prompts/`      | The founder's prompts, in order. A prompt outranks `BUILD_SPEC.md`    |
| `../ASSETS.csv` | Every third-party asset: file, source, licence, author, date          |
| `../CREDITS.md` | Attribution for anything used under CC-BY                             |

---

## Which file wins

1. `../CLAUDE.md`
2. A prompt in `prompts/`
3. `VISION.md` for the interface and the brief; `VISUAL_TARGET.md` for the world
4. `BUILD_SPEC.md`
5. Everything else

`DECISIONS.md` settles anything none of the above covers.

## What is built and what is not

Only Gate 1, the Clean Demo, is being built: one flat, four raccoons, needs, a
clock, an economy and multiplayer. Everything in `global/` and `admin/` is
design for later gates and **nothing in them exists in the game**. The founder's
rule is Gate 1 first, approved, then expand incrementally.
