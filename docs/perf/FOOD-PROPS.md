# Food props: when to build them

A note for lane load, to go with `LOADING-RULES.md`. Nothing schedules these builds yet.

## The rule

1. **Nothing on the way in.** No food is built before the first frame of the flat.
2. **The label sheet once, up front, off the first frame.** Call `labelSheet()` (`scene/props/food/labels.ts`) in the first idle moment, after Mona Sans has loaded. Every food then prints from the one 1024 texture.
3. **One food per idle moment.** `foodParts(kind, height, fine)` shapes a food the first time and copies it after that. Never loop over `FOOD_KINDS` in one go.
4. **The first food is the slow one.** Give it a moment of its own, before the player can open a cupboard.
5. **Across the room, ask for the far one** (`fine` false): under 300 triangles.

Each food paints its own label on its first build, which sends the sheet to the graphics card again. That is another reason to space them out.

## The numbers

Shape, label and merge, near level, at 4x CPU throttle in Chromium on the shared build machine, 22 December 2026. The machine was busy and the same food varied up to several times between runs, so read them as sizes, not as a phone's times.

| What | Time |
|---|---|
| The label sheet, empty | 3 to 4 ms |
| The first food built in a fresh page (seven tried) | 75 to 165 ms |
| A food once the code is warm, the middle of 29 | 17 ms |
| The slowest once warm (the noodle pail) | 46 ms |
| All 29 one after another, first to last | 750 to 1,290 ms |

"Once warm" is the lower of two runs, one through the list and one back through it, so no food is charged for being first. The difference between the first food and a warm one is the browser compiling the code and drawing its first text, not the food. Not measured: the upload of the sheet on a real phone.

The code is 10.9 KB as served.
