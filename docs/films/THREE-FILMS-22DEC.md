# The films brief (22 December 2026, evening)

Lead: the main conversation (SendMessage to "main"). The founder's own words today, typed to the lead:

> "So now what I want you to do is the films you start 3 from it now the film 4 or is it 5 that's just all areas in game you get me redo it all and recapture and get that with all the other ones up ... make sure all videos is done get 5 agents for all the films okay and work fully well high end!! ... Clean ... 3 should be done first the 3 with fomo clean lovely ... That would do best for our pitching and attractive always cross check character flow in the films okay and also other things bugs etc in the game and the videos correct fix recapture and keep going that's 3 films 5 agents high end pump it harder!!!"

His pause on films is lifted. All old footage is gone from this machine and out of date: everything is captured new, from the current game.

## The three films, in order of finishing

1. **The World** (`t23-film-world`): every area in the game, day into night. The FOMO film: "all of this, and you are not in it". Old source: film 4 (`WORLD_SHOTS`, tools/film4, apps/client/src/film4).
2. **Meet the Roommates** (`t23-film-home`): who they are, one morning, the breakfast. Old source: film 1.
3. **The City Never Sleeps** (`t23-film-night`): the friends' night out you should have been on. Old source: film 2.
   Take Off (film 3) follows after these.

**Length.** The first cut of each is a tight 75 to 95 seconds at 24 frames a second: that is what a pitch can hold, and it can be finished to a high standard here. Only the strongest shots are in it. His earlier range (2:20 to 3:20) stays the plan for the long cut, which reuses the same takes. Shot lists mark which shots belong to which.
**FOMO is built, not said:** friends already laughing when we arrive, an empty chair, a message he missed, the group photo with a gap. No text begging anyone to join, no price, no "free", no invented player numbers, no "Coming soon".
**Opening 3 seconds** of each: a joke or a view nobody expects. **End:** a joke, then the ROOMATE end card.

## Read first

CLAUDE.md; docs/pitch/FILM-QUALITY-BAR.md; docs/pitch/FILM-CREATIVE-NOTES.md; docs/pitch/THREE-FILMS.md; docs/films/*; `git show origin/d21-films:docs/films/RESUME-22DEC.md` (known faults, the newer tools);
in docs/refs/chat-prompts: 2026-12-15-films-define-everything.md, 2026-12-16-film2-v1-review.md, 2026-12-16-films-quality-bar.md, 2026-12-17-three-films-sit-clip-knock.md; docs/ART-DIRECTION.md; and /home/user/lanes/BRIEF.md for limits, quality and machine rules (all still binding).

## What he has already rejected (never again)

Legs standing on or inside a sofa cushion; a raccoon through the box he sits on; heads through seat backs or through each other; a face behind showing in front; tails hanging through a car; a knock that touches nothing; a mouth too big or wide; see-through bodies; empty malls, streets and airports; captions on the bottom edge; blocky buildings; the lens inside a body or a wall.

## Five agents

| Agent | Checkout and branch        | Owns                                                                                                   |
| ----- | -------------------------- | ------------------------------------------------------------------------------------------------------ |
| crew  | film-crew, t23-film-crew   | one renderer, queue, join, mix, captions, end card, contact sheets for all three films (tools/film/**) |
| world | film-world, t23-film-world | The World                                                                                              |
| home  | film-home, t23-film-home   | Meet the Roommates                                                                                     |
| night | film-night, t23-film-night | The City Never Sleeps                                                                                  |
| check | film-check, t23-films      | character flow in every shot; the game's own faults, fixed with a test the old code fails              |

A film agent does not fix the game or the tools: it sends `check` or `crew` a precise fault (shot, frame, picture, what is wrong) by SendMessage, and goes on with another shot. `check` tells the film agents the fix's hash. Nobody edits another agent's checkout.
Game fixes land as small commits on `t23-films`, which the lead hands to the coordinator, so the players get them too.

## Base

Prepared on origin/d22-ready 8662778b1 (nearest to round two). **No final frame is rendered until the lead sends the round two hash.** Until then: shot lists, scripts, sets, stills. Drafts are for judging, never kept.
All final takes of one film come from one frozen build.

## Machine (4 cores, no GPU, shared by everybody)

- Rendering is software drawing: the render lock is the bottleneck. One render at a time on the machine: `flock -w 1500 /tmp/roomate-render.lock timeout 170 <script>`, one page load per turn, many frames.
- Everything heavy through `ROOMATE_HEAVY_SLOTS=1 tools/dev/heavy.sh`.
- One shared, built, frozen game served by `crew` for stills, instead of five dev servers. Your own dev server only while you change a set, and closed after.
- Measure the seconds per frame before planning; report measured numbers only.
- Raw frames and takes go to /tmp/claude-0/s/831840337654/scratchpad/<checkout>/, never into git. Nothing over 2 MB is committed without asking the lead.

## No money

No generator, no new paid voice. Use the voices already in assets/library/voiceover and the sound already in the repository. If a new line is badly needed, write it in your list and tell the lead; the film must work without it (captions carry it).

## Proof and rhythm

1. Shot list first (docs/films/<film>/shots.md): per shot the place, who, the action start to end, lens, length, sound, joke, and what could go wrong with bodies.
2. Stills: start, middle and end of every shot, looked at by you at full size. `check` looks at them too.
3. A moving draft at half size of the three hardest shots.
4. Then, on the round two build, final takes, contact sheet every second, every join looked at, fix, take again.
   Report to the lead when the shot list with first stills is ready, when blocked, and at each finished film. Honest scores; the lowest line is the score. Under 8.5 it is not finished.

## Added by the founder, 20:49 UTC, word for word

> "Also in the films make it show different kind of homes and roommates going to other friend house different looks capture more new areas built the map flow to see the map flow etc working in the game and all new areas flows etc build the film also around there too so they understand this is a very big deep and industry game you feel me let the film sell it out well!"

What that means for each film:

- **All three:** real play is on screen, not only staged scenes: the interface, a thumb, the map. The viewer must understand it is one big connected game.
- **world:** the map is the thread. Open the city map, pick a place, the route draws, he goes there and arrives: the same trip in the map and in the world. Every new area and district. Different homes, seen from outside and inside.
- **home:** he goes to a friend's house. At least three homes with clearly different looks (the Loft and others that exist in the game), the knock, the host's welcome, how each raccoon lives.
- **night:** friends meet up through the map (where are you, live marker, route, the ride), then a last stop at somebody else's home.
  Only what works in the current game. A flow that is broken goes to `check`, who fixes it in the game or says it cannot be filmed.

## Base, corrected 20:49 UTC

Prepare on origin/claude/blissful-cray-scx7vo: the coordinator pushes the round two state there within minutes. Merge it at your next clean point (fetch, merge, `pnpm install --frozen-lockfile --prefer-offline`). The lead sends the final hash. Do NOT film the new "first ten minutes" of the HUD lane: nobody has played it through and it is not in round two.
