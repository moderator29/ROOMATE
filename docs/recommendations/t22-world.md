# World lane recommendations (t22-world, from 22 December 2026)

What, why, size, and whether it is built, next, or needs the founder.

| # | What | Why | Size | State |
| --- | --- | --- | --- | --- |
| 1 | Turned, bent and eased shapes in the prop builder (`lathe`, `tube`, `soft` in `scene/props/shapes.tsx`) | Every built prop was limited to boxes and ten-sided drums, which is where the toy look came from. Merged shapes add no draw call. | S | built |
| 2 | Close-range props rebuilt from those shapes: coat stand, stools, pouf, WC, basin, desk, mug, bottle | They fill a third of an upright phone screen | M | built |
| 3 | The TV shows the game's own footage (four stills, dissolving) | The vector drawing read as another product | S | built |
| 4 | A triangle ceiling for the flat's built props (`builtCost.test.ts`) | So detail cannot quietly spend the room's budget | S | built |
| 5 | Baked panorama of our own lane outside every window, per time of day, on the existing horizon cylinder | The window view is a void; one texture on a draw that already exists | M | next |
| 6 | Bring Fern Close into the game as a walkable place: the bungalow on its plot, path, porch, real front door into the furnished rooms, roof and street walls that lift when the player is inside | The best exterior work is only in a harness; a home must have an outside | L | next |
| 7 | Hold small props until the modelled table under them is drawn | A mug appears seconds before its table and reads as left on the floor | S | next |
| 8 | Place the 20 approved `kit-street-*` models on Market Row in place of box lamps, benches and bins, instanced | The Row is the first outdoor frame and the site's hero shot promises more | M | next |
| 9 | Door leaves with panels, frame depth and a lever handle | Every door is one flat slab; waits for lane `bodies` to finish `AutoDoors.tsx` | S | next, with bodies |
| 10 | A summer and a winter state for outdoor proof pictures | Snow hides road paint, lawns and roofs in every picture, against bright leafy boards | S | needs the founder (season choice) |
| 11 | Readable shop signage at 390 wide from `city/shopBrands.ts` | Identities exist as data; fronts show colour blocks | M | next, with the avenue |
