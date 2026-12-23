# Meet the Roommates: handoff, 23 December 2026, 11:20 UTC

**The film is finished**: 3:54, 1920x1080, 24 frames a second, -14.1 LUFS, peak -1.7 dBTP. The lead accepted it from the sheets. The founder has both files in the film session's chat and has not answered yet. Nobody has listened to it: it was checked by eye on stills, by measurement, and by speech to text on the new takes.

## What is final, and where

| What                         | Where                                                                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The cut, second by second    | `tools/film-meet/edit.ts`: order, the Bill-Payer's lines, cards, music, end card                                                                                          |
| The shots                    | `tools/film-meet/shots.ts` and `places.ts`; the staged ones are data in `packages/content/src/film/meet/`, played by `apps/client/meet.html`                              |
| The voices                   | `assets/library/voiceover/`; the new lines are `M-01` to `M-34`, words in `tools/voiceover/meet.ts`                                                                       |
| The finished film to look at | `look/final-seconds-*.jpg` (a still a second), `final-joins-*.jpg` (both sides of every cut), `final-words-*.jpg` (captions and cards)                                    |
| The film files and the takes | **Not in git.** On the film machine only, in the session's scratchpad: `Meet-the-Roommates-HD.mp4` (99 MB), `-phone.mp4` (28 MB), `work/home/takes` (49 shots in the cut) |

The machine goes away with its session. If the takes are gone, every shot has to be drawn again before the film can be joined; two lanes took a morning.

## To join it again

A change to a caption, a card, a sound, the music or the length of a piece needs no drawing: change `edit.ts`, then

    npx tsx tools/film/join.ts --edit tools/film-meet/edit.ts --takes <work>/home/takes --out <film.mp4>
    npx tsx tools/film/sheet.ts <film.mp4>

About 15 minutes on a quiet machine; it writes the sheets by itself. Read the lines that begin with SOUND, then look at every sheet.

## To draw a shot again

    git commit ...                                        # a build with uncommitted game code is refused
    tools/film/freeze.sh <new folder>
    npx tsx tools/film/serve.ts <folder> 5353 &
    mv <work>/home/takes/<shot>.* <somewhere>             # a finished take is skipped
    SWIFTSHADER_THREADS=2 SWIFTSHADER_SUSTAINED_THREADS=2 npx tsx tools/film/take.ts \
      --film home=tools/film-meet/shots.ts@http://127.0.0.1:5353 --work <work> --size 1920x1080 --only <shot>

- A second lane needs a lock of its own: `FILM_LOCK=/tmp/roomate-render-2.lock`. `still.ts` reads it too.
- New staged shots go at the **end** of `MEET_SHOTS`, and the length of an old one is not changed: a shot's place on the page is counted from the front.
- The shot list is read when a take starts. Do not leave it half written while a queue runs.

## If the founder wants a second version

- 0:19 to 0:22, `junction`: a raccoon in a purple cap is cut by the lower left corner.
- No bikes in this film; the other two have them.
- 2:09, the mall: two lines follow each other within a tenth of a second.
- Faults of the game that were filmed round are in `faults.md`.

## Traps found in motion

- 'smug', 'laughing', 'gasp' and 'cheeky' can throw a head back so that we see a chin; 'sad' and 'embarrassed' hide a face. Look before you keep one.
- A thing in the paws shrinks away when a beat changes to a clip that does not hold it. Cut before it.
- Look at a shot to its last frame: in `bills` the lens cut to a place inside somebody's head, and that was only seen in the joined film.
- `look` turns the body as well as the head. For two faces in one picture, let both look at a point between them and the lens.
- The film time stands still during `lead` while the bodies' clocks run: a clip that plays once is part way through at the first frame. Use one that loops (`hug-held`).
- The house takes walls away for a lens outside the room: stand inside, or use `ceiling` and `panels`.
