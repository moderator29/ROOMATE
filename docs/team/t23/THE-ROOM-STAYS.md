# The room stays: the founder's two recordings, 23 December 2026

His words are in docs/refs/chat-prompts/2026-12-22-films-on-stick-moves.md on t23-lead, message 10. The recordings:
(the lead has the recordings) (B, 54 s) and eac17d0e-*.mp4 (A, 33 s). Sheets with times: /tmp/claude-0/s/831840337654/scratchpad/bugvid/{A,B}/. An iPhone, upright, live game (main 37a4bd301).

## What is wrong, as he sees it

1. Furniture "comes by itself" and disappears. Desk, wardrobe, sofa, island, dining table, bathroom fixtures, doors and whole walls fade in and out as he walks (B 0:00 to 0:06, 0:15, 0:23, 0:27, 0:30, 0:35; A 0:02 to 0:20). Neighbouring rooms show through missing walls.
2. He walks to a table, a cabinet or a door and it, or he, vanishes. He cannot pass a door without it (A 0:13 to 0:20).
3. The picture stops: B 7.3 to 8.8, 11.5 to 13.0, 35.0 to 38.8 (3.9 s, the clock stands at 15:14), 41.4 to 44.1; A 15.1 to 16.6, 22.9 to 25.9, 26.6 to 28.5. "so fucking laggy and slow".
4. A solid black square covers him and the Boss at the dining table (B 0:35 to 0:40). It keeps square to the screen and moves with the world.
5. The camera "would just move it a bit and I'm off, it can't see inside". It stands far off, low, outside the room, a third of the picture is ceiling, and it jumps as he turns.
6. He says the same must be found and cured everywhere: beach, airport, trains, shops, friends' homes.

## The cause, as read in the code (check it)

The lens is allowed to stand OUTSIDE the room he is in (`scene/camera/indoorArm.ts`, rule changed on 22 December), so walls (`wallFade.ts`) and furniture (`foregroundFade.ts`, `nearFade.ts`, `acrossTheWall.ts`) are made invisible to see him. Everything he complains of in 1, 2 and 5 follows from that. Suspected for 3: the first fade of a piece changes its material, and the phone compiles a new shader in the middle of a frame.

## The rule from now on

**The world is solid. The camera adapts, never the room.**

- The lens stays inside the room he is in, or in the open doorway behind him. It never stands behind a wall, a shut door or a tall piece.
- When something is in the way the lens comes in, up and over his shoulder, smoothly, never by a jump. It looks where he is going.
- Walls, doors and furniture are never faded or removed because of where he stands. The one exception: something small within arm's reach of the lens itself may soften, and he himself may soften when the lens is almost touching him.
- Close to a wall he is still seen well: his face never fills the phone, and most of the picture is the room, not the ceiling.
- His own drag of the camera always wins, and is kept.
- Nothing appears by itself once the door has opened: a room is complete before he can see it.

## Added 07:05 UTC, his next message, word for word

"Bro this thing are not small thing so find all the cause and also have a default camera flow like in game football dynamic wide is it so that I won't be begging stucked etc and not knowing what to flow make it visual clean and easy bro watch it all you would see all the cause boss is sitting on the ground... many many things not right atall..."

- **The default camera is "Dynamic wide", as in a football game on a phone.** He never has to touch it. It is raised and wide, it keeps the raccoon and what is around and ahead of them in view, it follows by itself with a soft hand, it opens out when they run or come into a big place and comes in when they stop, sit or use something. A new player can walk through the whole flat, out of the door and down the street without once steering the view. Dragging still works and is respected for a while; then it eases back behind the way they are walking. It is one entry in the camera settings with the older choices beside it, and it is what everybody starts with.
- Indoors it still obeys the rule above: inside the room, nothing hidden, nothing vanishing.
- Everybody who sits has a seat that is drawn: the Boss sits on the ground at B 0:34 to 0:40, the Freeloader on nothing at A 0:14 to 0:16. Papers, cups and lamps never hang in the air because their table went away.

## Settled 07:20 UTC: the standard follow camera (this replaces "Dynamic wide" above)

His words: "Bro I didn't say dynamic wide we use think of and research the standard flow for it ... dynamic wide can work for game football game and not work for this kind of game so research and think of the best and use it and flow well that inside the room it flow well outside it flow well every places inside the game should flow very fucking well ... people are going to test the game and all this are solid re audit it all" and "not only flat bro all areas flow of game outside the street inside malls in anywhere everywhere research and make it clean!"

Research read: a survey of third-person camera problems and cures (gamedeveloper.com), one studio's camera write-up (joshhirshfield.substack.com), a follow-camera guide (wayline.io), the spring arm pages of an engine's manual. What they agree on, and what we take:

**One camera: it follows close behind the raccoon and looks where the raccoon goes.** Centred, a little above their head, aimed at the upper chest, tilted slightly down so floor, room and ceiling line are all seen. The same camera everywhere, with a profile per kind of place that eases in as they enter:

| Profile                                                           | Arm                | Field of view (upright) | Tilt     | Raccoon's height in the picture |
| ----------------------------------------------------------------- | ------------------ | ----------------------- | -------- | ------------------------------- |
| Small room, corridor, cabin                                       | about 1.8 to 2.4 m | 68 to 72                | 12 to 16 | 28 to 34 %                      |
| Flat's living room, shop                                          | about 2.4 to 3.0 m | 66 to 70                | 12 to 16 | 24 to 30 %                      |
| Hall, mall, station, airport, club                                | about 3.2 to 4.2 m | 62 to 66                | 10 to 14 | 20 to 26 %                      |
| Street, square, beach                                             | about 4 to 5.5 m   | 58 to 66                | 8 to 12  | 17 to 23 %                      |
| Starting numbers: tune by looking, keep them in packages/content. |

1. **Follow.** While they walk, the view comes round behind them by itself, eased, capped at about 90 degrees a second; small wiggles and side steps do not turn it. Walking towards the lens does not spin it round: it keeps ahead of them, and only turns after a clear stretch that way. Standing still never turns it.
2. **Their own drag.** At once, one to one, full circle, tilt kept between about -5 and 45 degrees. Kept while the finger is down and while they stand. About 2.5 s after letting go, and only while they walk, it eases back behind.
3. **Walls and doors.** A sphere swept from the chest to the lens finds the room there is. Whiskers to both sides see a wall or a door frame coming, so the arm shortens before it arrives. In quickly but eased, never one jump; back out only after about half a second of clear space, and slowly.
4. **Tight against a wall.** Shorter arm, the lens rises to about 40 degrees at most and the view slides to the open side; the lens widens a little. Closer than about 0.9 m the raccoon softens and is never a wall of fur.
5. **Doorways.** Centred behind them and in line with the opening, and through after them.
6. **Small things never move the camera** (cups, stools, plants, lamps, chairs, people). Only walls, shut doors and pieces taller than the lens's own line do. Low pieces are looked over. If a chair or plant is right against the lens it softens; nothing further away ever does.
7. **Turning round, lifts, trains, entering a place:** the first picture stands behind them with the way ahead in view.
8. Using something, sitting, talking: a gentle move to a view of it from inside the same room, and back again.

**Everywhere means everywhere:** each home, landing, lift, the street, every shop, market hall, mall and escalators, food hall, station, platform and train, airport from kerb to gate and cabin, hospital, hotel, bar, clubs, The Green, coast, beach, harbour and boats, car and bike. A table lists each with: walked in the browser, picture looked at, what was wrong, cured or not.
