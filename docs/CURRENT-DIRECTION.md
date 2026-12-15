# What we are building to, right now

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

**Last set by the founder: 14 December 2026, night.** The master plan is `docs/BUILD-FLOW.md`; the architecture reference is `docs/refs/benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`; the starting board is `ref-six-category-board.jpg` in the same folder. The life-sim look is retired everywhere, Flat 3B's interior included.

(Previously set: 10 December 2026.)

This page exists because he ruled, that day, that the repository had gone
stale against him:

> "Stop following this references follow the one I'm sending on chat for last
> 24 hrs okay this one is the old dated stuffs all the ones and stuffs you see
> in the and in the md be following things I'm sending in chat be it prompt
> and images refs and stuffs to follow don't read from any md or anything
> okay update everything and agents everything so you guys know the clean
> directive"

So the order of authority is:

1. **What he has said and sent in chat most recently.**
2. `CLAUDE.md`.
3. Everything else, this page included.

A document in `docs/` is a record of a decision he made. It is never a reason
to ignore something he has since said. When a file disagrees with his chat,
his chat wins and the file is corrected that day.

---

## Live — the 10 December material

| What                                               | Where                                                                                                            | Governs                                                                                                 |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Identity boards (menu, creator, four-screen board) | `docs/refs/identity/`                                                                                            | Interface, brand, hierarchy, purple and gold                                                            |
| Accessory sheets, nine of them, about 165 objects  | `docs/refs/accessories/`                                                                                         | Every wearable, and which socket it hangs on                                                            |
| His two redrawings of our own screens              | `docs/refs/current-build/`                                                                                       | His reaction to the game as it stands. Direction, not evidence — see that folder's README               |
| Approved raccoon T-poses                           | `docs/refs/characters/`                                                                                          | The characters. **Not superseded**: every 10 December directive says they are preserved, never replaced |
| The five directives of 10 December                 | Recorded as rulings in `DECISIONS.md`, as work in `QUEUE.md`, as findings in `AUDIT-2026-12-10-MASTER-PROMPT.md` | Identity, experience, customisation, research and quality, humour                                       |

## Superseded — kept as history, matched to by nothing

- `docs/refs/01-concept-board-final.jpg` and `02-concept-board-original.jpg`.
  He named the concept board directly and called it "the old dated stuffs".
- `docs/refs/03` to `06`, the green apartment boards.
- `docs/refs/07-raccoon-character-mood.jpg`.
- Any page in `docs/` that points at those as the target. They are corrected
  as they are found, not deleted: what we decided and why is worth keeping.

Superseded does not mean wrong at the time. It means nothing new is built to
it.

## Two things waiting on him, and nobody should guess at either

**The flat's interior.** The green boards governed what the apartment looks
like — walls, floors, prop style, daylight — and they are now superseded.
Nothing he has sent since shows an interior.

Until he rules, the flat keeps exactly the look it has. Nobody restyles it on
a hunch, and nobody quietly makes it purple because the interface is purple:
purple and gold is the **interface**, and the two were never the same thing.
This is raised with him.

**An upright dog.** He asked for dogs on the street — _"I want the street to
be filled with raccoons dogs Townsend people etc"_ — and `places.json` gives
five regulars to them, all jobs done standing up. The only dog on any sheet
we have is drawn **on four legs**, and the character pipeline rigs bipeds on
the Mixamo skeleton, so the one that was generated came back as a quadruped
folded upright: a brown mass with no muzzle and no silhouette, the largest
thing on the street. It has been pulled from the roster rather than shipped
or regenerated, and the file is kept so nothing is bought twice.

One image unblocks it: **a dog standing on two legs, dressed like the
townsfolk beside it**, on a sheet. The four townsfolk from the same sheet
came out right, so the pipeline is not the problem — the pose in the drawing
is. 51 credits from there. `docs/BACKLOG.md` A-069.

## What this changes for a lane

- Open the live references above before any visual work. Write your two lines
  on what you are matching, as `CLAUDE.md` §5 asks.
- If something in `docs/` tells you to match a superseded board, it is out of
  date. Follow this page, and fix that file in the same commit.
- If a founder message in chat contradicts this page, the message wins. Put it
  on `QUEUE.md`, record the ruling in `DECISIONS.md`, and correct this page.
