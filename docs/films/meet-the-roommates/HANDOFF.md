# Meet the Roommates: handoff, 23 December, 06:45 UTC

For the session that takes this film over. Branch `t23-film-home`, game base `5a733b1b0` (heads, feet and late models cured), film tools of `t23-film-crew` merged. No voices were made for the new film, and no characters were spent.

## What the founder wants now

About three minutes (2:50 to 3:20), as rich as the old film 1, on today's game: ElevenLabs voices, lore, fun, many places. The motto is spoken: "Slow is smooth. Smooth is fast. But living with these raccoons is never smooth." A raccoon tells the film over the pictures. 32 or more spoken lines. At most 5,000 voice characters, retakes included; print the count before and after; never buy, extend or change the plan. Lore only from what the game holds. The motto, the line-up like players before a match, the character select, the morning, 3am, the landlord, the neighbours, a friend's home, the car, the mall, the bills, the hug.

Order of work: script and shot list to the lead first (not waiting for approval), then voices, then the whole film moving at 960x540 with all sound, then 1920x1080 shot by shot. A shot that fails twice is replaced by a simpler one.

Read: `docs/pitch/VO-film1.md`, `docs/pitch/VOICES.md`, `docs/pitch/FILM-CREATIVE-NOTES.md`, `packages/content/src/film/meetRoommates.ts`, `meetSlots*.ts`, `apps/client/src/film1takes`, `docs/founder/COMEDY-LIBRARY.md`, and in `docs/refs/chat-prompts/` the files `2026-12-15-films-define-everything.md`, `2026-12-15-two-long-films.md`, `2026-12-16-interiors-directive.md`.

## The three-minute plan, as far as it goes (UNFINISHED: a frame, not a script)

I had not begun the script. The thread is my breakfast story: a box with YOU on it, eaten; the same roommate eats at every home; at the end five chairs, four taken, and a new box at the fifth. Suggested teller: the Bill-Payer, dry, from his log.

| Part                         | About     | Shots there are                                                              | To be made                                                                          |
| ---------------------------- | --------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Motto and line-up            | 0:00-0:22 | none                                                                         | Motto over the city or the row house; the four walk out like players before a match |
| Morning                      | 0:22-0:32 | `morning`, `box`                                                             | Teller's lines                                                                      |
| Who is who, character select | 0:32-1:05 | `boss`, `billpayer`, `bosslady`, `row`, `freeloader`, `question` (real play) | The select screen itself; the rest of the cast by name                              |
| Bills and the landlord       | 1:05-1:25 | none                                                                         | Old film 1 has both; also in the longer-cut list in `shots.md`                      |
| Out: map, car, mall          | 1:25-1:50 | `map` (real play)                                                            | Car and mall                                                                        |
| Friends' homes               | 1:50-2:20 | `knock`, `nightowl`, `fridge`, `fire`, `protein`, `six`                      |                                                                                     |
| Home, laughing, the hug      | 2:20-2:40 | `home`, `laughing`, `hug`                                                    |                                                                                     |
| Five chairs, 3am, end card   | 2:40-3:05 | `chairs`, `untouched`, end card                                              |                                                                                     |

## What is staged

All staged shots are data in `packages/content/src/film/meet/`, played by `apps/client/meet.html` (`apps/client/src/meet/`), listed for the tools in `tools/film-meet/shots.ts`, cut in `tools/film-meet/edit.ts` (still the 90-second cut). `docs/films/meet-the-roommates/shots.md` has that cut shot by shot.

Scores are from moving drafts, looked at every fifth or sixth frame. "Changed" means changed after its draft and not drawn since.

| Shot                  | Score    | State                                                                                                             |
| --------------------- | -------- | ----------------------------------------------------------------------------------------------------------------- |
| box                   | 9        | Passed. A 1920x1080 take was drawn on the old machine from 2a10b9827 (not in git)                                 |
| morning               | 9        | Passed                                                                                                            |
| nightowl              | 9        | Passed on c2aaa84a7; look once more                                                                               |
| billpayer             | 9        | Changed: the cut to his eyes is one frame earlier, frame 21 showed a shrunken notebook                            |
| boss, bosslady        | 8.5      | Changed: table sliver out of the way; clipboard put away out of the picture                                       |
| freeloader            | 8.5      | Good on c2aaa84a7; his paw in the shirt is cured on this base                                                     |
| row                   | 8.5      | Changed: the Freeloader's last face is 'gasp', 'cheeky' tipped it to the ceiling                                  |
| home                  | 8.5      | Changed: the Boss stood hidden at the back                                                                        |
| knock                 | 8        | Changed: 2 cm further from the wood, and he looks at us after the last rap                                        |
| fire, protein, fridge | not seen | Restaged after weak drafts. The fridge uses the clip 'eat-sandwich': check that the sandwich is really in his paw |
| six                   | not seen | Restaged after a 5.5: the lens is on the open side of the table                                                   |
| laughing, hug         | not seen | Restaged. The hug is only held, then he smiles                                                                    |
| chairs, untouched     | not seen | Good as stills only                                                                                               |
| question, map         | not seen | Real play, on `index.html` of the same build                                                                      |

## Traps found in motion

- 'smug', 'laughing', 'gasp' and 'cheeky' can throw a head back so that we see a chin; 'sad' and 'embarrassed' hide a face. Look before you keep one.
- A thing in the paws shrinks away in view when a beat changes to a clip that does not hold it. Cut, or have it out of the picture.
- A flat's door opens for anybody within about 2.5 m who is not knocking. `knock` gives the door another id so that it stays shut.
- `look` turns the body as well as the head. For two faces in one picture, let both look at a point between them and the lens.
- The film time stands still during `lead` while the bodies' clocks run.
- Stills hide all of this. Judge moving drafts only.

## Commands

    pnpm install
    npx tsc --build && npx vitest run apps/client/src/meet tools/film   # lines finish, marks kept, lens not in furniture
    git commit ...                                                       # a build is named after its commit
    tools/film/freeze.sh <folder>                                        # freezes every film page; calls heavy.sh itself, never nest it
    npx tsx tools/film/serve.ts <folder> 5333 &                          # one port for drafts, another for finals

    # Moving drafts, several shots in one turn; takes its own turns on the render lock, no flock round it
    npx tsx tools/film/take.ts --film home=tools/film-meet/shots.ts@http://127.0.0.1:5333 \
      --work <work> --only morning,box --size 960x540 --draft
    # Finals: the same without --draft, --size 1920x1080, from a build with nothing uncommitted

    # A sheet lies beside every take: <work>/home/draft/<shot>-look-N.jpg

    # Cut, words, voices, music, mix and end card; no lock
    npx tsx tools/film/join.ts --edit tools/film-meet/edit.ts --takes <work>/home/draft --out <film.mp4>
    # A film from stills, for timing only
    npx tsx tools/film/join.ts --edit tools/film-meet/edit.ts --stills <folder> --out <film.mp4>

    # Voices
    npx tsx tools/voiceover/eleven.ts      # read docs/pitch/VOICES.md first; the proxy adds the key

Measured on the old machine: 0.36 to 0.54 seconds a frame at 640x360, 0.8 to 1.0 at 960x540 when others drew too, and 30 to 60 seconds before the first frame of a shot. Loudness of the 90-second paper cut: -14.1 LUFS, peak -1.7 dBTP. Nobody has listened to it.

New voices need a slot in `packages/content/src/film/meetSlots.ts` or the takes' own files for lips; see how `voices` in `packages/content/src/film/meet/suspects.ts` name them.
