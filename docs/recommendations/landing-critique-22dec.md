# The landing page, round two: an honest critique

22 December 2026, lane `d22-landing2`. Written after photographing every section at 390x844, 360x740, 844x390, 820x1180, 1180x820 and 1440x900, and scoring each against the best modern game sites (technique only; nobody else's look is copied or named).

Scores are out of 10, for what a visitor sees today. "Before" is the page as round one left it. "After" is this branch.

| Section (hour)             | Before | After | What holds it back                                                                                                                                                                            |
| -------------------------- | ------ | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero (07:00)               | 7.5    | 7.5   | The strongest screen, but its picture is a composite on the record as retouched. It waits for the media lane's clean shot; nothing here was repainted.                                        |
| The flat (07:30)           | 7      | 7     | The walk through the window is the page's best move. The room and the front are both retouched pictures, and the first thing behind the glass is a close-up of the Boss, whose colour is off. |
| The flatmates (08:30)      | 7      | 7     | Good queue, good names. The cut-outs are retouched. On a phone there is a loose gap between the name and the notes under it.                                                                  |
| A day, in theory (10:00)   | none   | 8     | New. No pictures at all, so nothing to retouch: type, one line of daylight and the game's own figures.                                                                                        |
| The city (12:00)           | 5.5    | 7.5   | Before: the first place had no photograph, so a phone showed half a screen of empty blue. Now Fairlight Square leads, and an unphotographed place has a frame that says so.                   |
| Things that happen (15:00) | 7      | 7     | Real clips, edge to edge. Unchanged.                                                                                                                                                          |
| Rent day (18:00)           | 8      | 8     | The joke of the game in one tap. Unchanged.                                                                                                                                                   |
| What is coming (20:00)     | 7.5    | 7.5   | Honest and clear. On a phone the windows are small and the grid is long.                                                                                                                      |
| Tomorrow (21:00)           | 7.5    | 7.5   | The calendar tears well. Unchanged.                                                                                                                                                           |
| News (22:00)               | 6      | 6.5   | One line suggested turning the phone; it no longer does. Its lead picture is drawn phones (retouched), and the summaries had no keyboard ring; they do now.                                   |
| Early access (23:30)       | 7      | 7     | Unchanged.                                                                                                                                                                                    |
| Questions (03:00)          | 7      | 7     | Unchanged.                                                                                                                                                                                    |
| Move in (07:00) and foot   | 7.5    | 7.5   | The doors are a real ending. The motto key was 40 px tall; it is 44 now.                                                                                                                      |
| Reading pages              | 7.5    | 7.5   | Finished and plain. The three legal pages are drafts and say so; only a lawyer can change that.                                                                                               |

**Whole page: about 7 before, about 7.5 now.** It is not at 8.5. What keeps it from there is not layout or motion: it is that most of its pictures are on the record as retouched and the game they show is being rebuilt. The page is ready to take clean frames the day they land.

## What was weak, in plain words

1. **A hole in the city.** Market Row came first in the strip of places and has never been photographed.
2. **No section said how the game is played.** A visitor met the flat, the cast and the city, and nowhere learnt what a day is.
3. **No figures.** The rent was the only number on the page.
4. **Keyboard gaps.** News headlines and the clip reel took focus with no ring.
5. **A line that leaned on a turn of the phone.**
6. **Nothing tested text size, key size or width on the reading pages.**

## What this round did about each

1. Places are ordered best photograph first (Fairlight Square, the glass house, the mall, the station), and a place without one gets its name on a sheet of snow and the line "No photograph yet."
2. A new stop at 10:00: six hours of a day in the flat, each with the plan, one real figure and what happens instead.
3. Twelve figures, all from the game's tables, held there by `copy/day.test.ts`.
4. Rings on summaries and sideways lists (`site.css`).
5. The news line reworded.
6. `tests/e2e/site-finish.spec.ts`: every page at six sizes for width, 14 px text, 44 px keys, no request to turn, no filler; a Tab walk that checks the ring.

## Still weak after this round

- Every hero, flat, front and cast picture (see `apps/client/src/site/media/pictureRecord.json`).
- The hero's evening and night light is drawn over the morning picture.
- The flatmates section still opens on retouched cut-outs; a layout that needs no cut-out was not built.
- No trailer, no quiz, no player pictures (59 list, numbers 25, 28, 55).
- First paint was measured on this build machine only, not on a phone.

## First paint, measured

The built page (`vite build`, served by `vite preview`, so with no compression), in the build machine's software browser, as a 390x844 phone on a slow connection (1.6 Mbit/s down, 150 ms delay) with the processor slowed four times. Three runs.

| What                                           | Result             |
| ---------------------------------------------- | ------------------ |
| First paint of anything                        | 1.6 to 1.8 seconds |
| Largest picture painted (the hero)             | 4.0 to 4.3 seconds |
| Everything the landing downloads, all sections | 811 KB             |

Not measured: a real phone, the page before this round, and the page behind the host's compression. The hero picture is what the four seconds wait for.
