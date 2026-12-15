# Style frames: two 30-second videos for the founder (15 December 2026)

The founder is deciding the art direction from two in-game videos. Nothing
spreads to the rest of the game until he approves one.

## The target: a polished, stylised life sim

His standard is the founder's life-sim reference: a well-known life-sim
expansion set in a city. It is not named here because the name guard bans
other games' names.

It is **neither photoreal nor cartoon.** It looks like this:

- **Real proportions and real object shapes.** Furniture, kitchens, doors and
  cars look like the real thing, with clean, softened, slightly rounded
  forms. No blocks, and nothing toy-like.
- **Real materials, cleaned up.** Wood grain, fabric and stone are present
  but tidy: little grime, a gentle sheen.
- **A bright, warm, appealing palette.** Colour is confident but tasteful.
  Not the gritty desaturated grade, not sepia, and not neon toy colours.
- **Soft, warm light.** Sunny daylight, soft shadows, warm bounce indoors,
  cosy lamp pools.
- **High finish everywhere.** Every object is complete, rooms are fully
  dressed and lived in, and streets are full of life.
- **Ours, not a copy.** The raccoon roommates are the stars. Small raccoon
  mischief details are in the world, and the signage and products are our
  own. Copy nothing of theirs: no characters, logos, UI, plumbob-like
  markers or layouts.

## Frame 1: Flat 3B (Agent B, branch `real-look`)

- **Camera:** the classic life-sim home camera. A three-quarter view from
  above, with the walls cut down so we see into the rooms. The camera glides
  slowly and orbits once.
- **The flat:** a fully dressed, appealing modern apartment. Living room,
  kitchen and a bedroom glimpse, with real furniture (Sketchfab, refined),
  plants, art, rugs, lamps and a window with a city view.
- **Life:** three or four raccoon roommates doing things, smoothly animated:
  - one cooking at the hob;
  - one on the sofa with a phone;
  - one walking across the room and sitting down;
  - one tidying or carrying something.
    Use the existing life clips and sim behaviours; stage them if needed.

## Frame 2: the neighbourhood street (Agent A, branch `real-world`)

- **Camera:** behind the player raccoon as it walks down a lively,
  appealing city street. The camera follows smoothly, with one slow
  sweeping move.
- **The street:** shopfronts with dressed windows and awnings,
  apartment buildings with balconies, trees, planters, benches, lamps,
  bikes and real cars driving by. Sunny afternoon light.
- **Life:** other raccoons walking, chatting, sitting at a cafe table.
  Lively, friendly and clean; not gritty New York.

## The videos

- **Length and quality:** 30 seconds each, 1280x592 (landscape phone
  shape), smooth 30 fps, H.264 MP4.
- **No interface:** the HUD is hidden. These judge the world; the interface
  gets its own frame later.
- **Smooth capture:**
  - If live recording stutters (software GL is slow), capture frame by frame
    with a controlled clock. Override `requestAnimationFrame` and
    `performance.now`, step 1/30 s, screenshot each frame, then join them
    with ffmpeg.
  - A video is an offline capture, not a frame-rate claim.
- **Saved to:** `docs/screens/style-frames/frame-1-flat.mp4` and
  `frame-2-street.mp4`, plus three stills from each.
- **Review:** look at the stills against the target above and iterate before
  calling it done.
