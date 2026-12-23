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
