# Research: reaching the benchmark in the apartment scene

Lane B, 15 December 2026. This is a short research pass (about twenty minutes),
written as rules we apply in Flat 3B and its 3am gate scene. It records
technique only. Nothing here is copied from another product's art.

## 1. Light: placed on purpose, never left to the sky alone

1. **One key, a weaker fill, and bounce placed by hand.** The key is the
   strongest light, and the fill is clearly weaker and opposite it. Bounce is
   added where the eye should go, using point lights with no hard
   specular. Never put in one light and hope the ambient fills the rest
   ([80.lv: realistic interior lighting](https://80.lv/articles/how-to-find-good-lighting-for-realistic-interiors/),
   [80.lv: lighting tips](https://80.lv/articles/lighting-environments-tips-and-tricks)).
   - _Applied:_ at night the clock's sky fill drops to about a third
     (`NIGHT_HOME.fillScale`). The moon through the north windows is the
     key. The lamps and the fridge are the bounce.
2. **Window light is a directed source, not a glow.** A cool key enters
   through the glazing and throws shaped shadows across the floor
   ([80.lv: interior lighting, night and day](https://80.lv/articles/interior-lighting-night-day/)).
   - _Applied:_ a shadow-casting moon key from beyond the north wall, so the
     window frames print on the floor.
3. **A lamp is two lights: the glow of the shade and a pool below it.** It
   also tells a story: a lamp left on at 3am says somebody is up
   ([Unity: atmosphere on a budget](https://unity.com/blog/how-to-create-atmospheric-environments-on-a-budget)).
   - _Applied:_ real point lights replace the painted floor discs
     (`setPoolsPainted(false)` in staged scenes). Warm 2,700 K colours against
     the cool moon give a warm and cool split, which is the cosy read.
4. **The fridge is a practical light.** When the door opens, a cool white
   cone falls across the floor. That is the 3am image, and it is scaled by
   how far the door is open.

## 2. Global illumination, ambient occlusion and cost on phones

5. **Bake what does not move.** A baked lightmap or AO costs almost nothing
   at run time. SSAO needs a depth copy every frame, which is expensive on
   the tile-based GPUs in phones
   ([three.js forum: AO versus lightmaps](https://discourse.threejs.org/t/ambient-oclusion-vs-lightmaps/31333),
   [three.js forum: mobile practice](https://discourse.threejs.org/t/what-are-your-best-practices-for-keeping-three-js-scenes-performant-on-mobile-devices/95775)).
   - _Rule:_ SSAO stays on the high tier only. Phones get contact shadows and
     baked AO.
   - _Next step (logged in IDEAS):_ bake an AO lightmap for the flat's static
     shell. glTF carries it in the emissive slot, swapped to `.lightMap` on
     load.
6. **Limit the real lights that cast shadows.** Each one is a full shadow
   pass. In the gate scene that means two: the moon and one lamp.

## 3. Materials

7. **Fabric needs sheen, not gloss.** Use `MeshPhysicalMaterial` with sheen
   0.5–1, sheenRoughness 0.8 for wool, and a sheen colour that is a
   lightened dye, never near-white (white goes milky under a warm key). Keep
   roughness above 0.6
   ([three.js docs: MeshPhysicalMaterial](https://threejs.org/docs/pages/MeshPhysicalMaterial.html.md)).
   It costs more per pixel, so use it only on the sofa, the cushions and the
   rug.
8. **Tone map neutral, then grade the warmth.** A neutral base curve
   (Khronos neutral, which the flat already uses) keeps colours clean. The
   warm or cool mood belongs in the grade, not in the tone mapper
   ([three.js forum: tone mapping overview](https://discourse.threejs.org/t/tone-mapping-overview/75204)).

## 4. Dressing a lived-in room

9. **Cluster props, don't scatter them.** A few chosen props sit together in
   tight clusters, with some wear and a few things out of line. Dress what
   the camera sees
   ([Pluralsight: set dressing](https://www.pluralsight.com/resources/blog/software-development/dress-importance-set-dressing)).
10. **Every prop tells the story of who lives there.** The gate scene's
    clusters:
    - the pizza box with the last slice on the dining table;
    - the gym bro's labelled meal box in the fridge;
    - dishes in the sink;
    - a hoodie on a chair;
    - takeaway cups;
    - the laundry basket;
    - the TV remote on the sofa.
11. **Keep the stage clear.** The kitchen floor between the fridge, the
    counter and the table stays empty. The dressing goes on surfaces and in
    corners, never in the blocking.

## 5. The cutaway camera and comic timing

12. **Cut only the wall between the camera and the action.** Life-sim
    cutaways that drop every wall read as a floor plan. Keep the far walls
    and the window wall standing for depth (already in `useCameraSideCut`).
13. **Prepare, act, react.** Spend time on the set-up, a short beat on the
    action, then hold on the reaction
    ([Animation Mentor: timing](https://animationmentor.com/?p=39163)).
14. **Hold before the punchline.** The pause just before the climax plays
    best: a silent beat, both characters still, before the line
    ([Animation Mentor: timing](https://animationmentor.com/?p=39163)).
15. **The rule of three.** Two similar beats set a pattern, and the third
    breaks it. In the gate scene: two raccoons caught, then the third
    "caught" one is the one who calls them out.
16. **Contrast in timing.** A slow approach against a fast grab. The camera
    drifts slowly and never cuts during a line, and it pushes in only on the
    reveal ("slow is smooth, smooth is fast").
