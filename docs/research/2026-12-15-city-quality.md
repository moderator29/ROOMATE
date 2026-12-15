# City quality: research pass, 15 December 2026 (Lane A)

A short pass, about twenty minutes, on how to get the compact city to the
founder's benchmark (`docs/ART-DIRECTION.md`: polished stylised realism,
never gritty, never a toy). It covers technique only. Nothing here is copied.
Each rule says what we do, then why, then the source.

## 1. Light and colour

1. **Warm key, cool fill, always.** We use a warm sun or warm window light
   against a cool sky and a cool ambient. The contrast does most of the work
   of looking good. At a winter dusk the street is lit cool blue, and the
   shop windows, the lamps and the car lamps are the warm accents.
   Sources: [80.lv, a stylised San Francisco](https://80.lv/articles/creating-a-stylized-vision-of-san-fransisco),
   [80.lv, a stylised port city](https://80.lv/articles/making-a-stylized-port-city-in-ue4).
2. **Limit the palette, then harmonise it.** We use fewer hues, and every
   facade colour sits in one family. Saturated colour is kept for signs and
   for the characters.
   Source: [80.lv, Lisbon streets](https://80.lv/articles/lisbon-streets-creating-a-futuristic-scene-in-the-overwatch-style).
3. **Windows are light sources with variation.** A lit window gets uneven,
   noise-broken emission, so not every room is on and no two are equally
   bright. This keeps the forms readable at dusk.
   Source: [80.lv, a city at night](https://80.lv/articles/how-to-build-a-melancholic-environment-of-a-city-at-night-with-blender).
4. **Fog carries colour and depth.** We tint the fog with the sky's hue,
   cold blue at dusk, rather than grey, so distance reads as air.
   Source: [the Epic city starter visual styles](https://dev.epicgames.com/documentation/en-us/uefn/tmnt-city-starter-visual-styles-in-unreal-editor-for-fortnite).

## 2. Snow

5. **Falling snow is one draw call that follows the camera.**
   - One `Points` cloud lives in a box round the camera, and its positions
     are wrapped with `mod()` in the vertex shader. The CPU uploads nothing
     per frame; one time uniform drives it all.
   - Turn off frustum culling: the shader moves the vertices, so the CPU's
     bounds are wrong.
   - Attenuate the size by depth.
   - Two rates of fall and a sideways sway keep it from looking like a
     screensaver.
     Sources: [Soledad Penades, snow with shaders](https://soledadpenades.com/articles/three-js-tutorials/rendering-snow-with-shaders/),
     [the GPU rain-box paper](https://classes.cs.uchicago.edu/archive/2022/fall/23700-1/papers/gpu-rain.pdf),
     [three.js forum, points vanishing](https://discourse.threejs.org/t/three-points-disappear-before-exiting-frustum/44064).
6. **Lying snow is a world-space mask, not new geometry.**
   - A world normal and a world position are passed from the vertex shader.
   - Cover = smoothstep on the up-facing normal × world-space noise
     (so it does not swim as the camera moves) × a global amount.
   - Under the cover the material goes white-blue, rough and non-metal.
   - This puts snow on roofs, ledges, kerbs and the tops of cars with no new
     meshes, through one shared `onBeforeCompile`, chained after any patch
     the material already has, with its own program-cache key.
     Sources: [three.js forum, normals in onBeforeCompile](https://discourse.threejs.org/t/how-to-use-the-normal-in-fragment-shader-when-use-onbeforecompile/37167),
     [three.js forum, chaining onBeforeCompile](https://discourse.threejs.org/t/three-js-how-to-modify-a-material-shader-multiple-times/47450/2),
     [jME forum, world normal varying](https://hub.jmonkeyengine.org/t/getting-world-normal-in-fragment-shader/26403).
7. **The road is slush and wet, not white.**
   - Wet means a darker albedo and a much lower roughness: the ground takes
     the sky and the shop light.
   - Standing water goes to near-zero roughness, in noise-masked patches.
   - Slush is grey-white, in noise patches biased to the road's edges and the
     wheel tracks, never a clean white sheet.
     Sources: [Nguyenova, wet roads in driving simulations](https://cescg.org/wp-content/uploads/2021/03/Nguyenova-Rendering-Wet-Roads-in-Driving-Simulations-1.pdf),
     [Jensen, Legakis and Dorsey, wet materials](https://groups.csail.mit.edu/graphics/pubs/wet_materials_egwr99.pdf),
     [Tatarchuk, rain in city environments](https://advances.realtimerendering.com/s2006/Chapter3-Artist-Directable_Real-Time_Rain_Rendering_in_City_Environments.pdf).
8. **Characters never get the cover.** Skinned meshes are skipped: a white
   cap on a raccoon's head reads as a bug, not as weather.

## 3. Crowd life

9. **Groups make a crowd believable.** A share of people stand in twos and
   threes facing each other, take turns to talk (one talks, one listens) and
   now and then react together.
   Source: [Park, Quek and Cao, small groups in crowds](https://people.cs.vt.edu/~yongcao/publication/pdf/park2012_MIG.pdf).
10. **Gaze before interaction.** Two people turn to face each other before
    they wave or chat. People who are standing glance at passing events
    (a car, a fall).
    Sources: [EPFL, gaze in crowds](https://infoscience.epfl.ch/record/159426/files/Cost_Gaze.pdf?version=1),
    [USC, small-group conversation for mid-LOD crowds](https://ict.usc.edu/pubs/Small%20group%20discussion%20simulation%20for%20middle%20Level%20of%20Detail%20Crowds.pdf).
11. **Mundane idles.** Looking round, a weight shift and a scratch, offset in
    time per person, so no two people loop together.
    Source: [A Turing test for crowds](https://arxiv.org/pdf/1911.06783).

## 4. The showcase camera

12. **A camera on a spline, eased in time.**
    - Waypoints sit on a centripetal Catmull-Rom curve, which cannot loop or
      kink.
    - Time is remapped with an ease, so the camera starts and stops gently
      and its speed is otherwise constant.
    - The look-at target is a second curve, so the camera never snaps its
      aim.
    - Few sharp turns: a sharp corner on a spline reads as a bump.
    - "Slow is smooth": a speed a viewer could walk at, never faster than
      about 4 m/s at street level.
      Sources: [Centripetal Catmull-Rom](https://en.wikipedia.com/wiki/Centripetal_Catmull%E2%80%93Rom_spline),
      [three.js forum, camera along a curve](https://discourse.threejs.org/t/moving-camera-smoothly-along-a-geometry-made-out-of-curvepath/1172).

## 5. Keeping it fast on phones

13. **Instance or batch anything repeated.** Snow is one draw call and the
    cover adds none. Cap the DPR at 2 and let the adaptive quality lower it.
    Do not cast shadows from particles or small props.
    Sources: [R3F, scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance),
    [Codrops, efficient three.js scenes](https://tympanus.net/codrops/2025/02/11/building-efficient-three-js-scenes-optimize-performance-while-maintaining-quality/).
14. **One recompile, not one per frame.** The snow amount is a shared
    uniform object, so turning winter up or down never recompiles a shader.
