# Character quality: faces, comedy timing and authored clips (15 December 2026)

Lane C research pass, asked for by the founder through the coordinator: how
to reach the benchmark for expressive, funny, natural raccoons. Technique
only; nothing copied. Each rule says where it is applied in our code.

## 1. Faces that read at phone size

Rules:

1. **Big simple shapes beat detail.** A face read from the cutaway camera is
   a few dozen pixels tall. Brows are thick bars, the mouth a single bold
   curve, the eyes clear white against fur. Thin lines vanish. Applied:
   `FACE_DRAW` thickens brows (0.85), lengthens them (2.3) and exaggerates
   lift and tilt (1.35 / 1.15) above life.
2. **The brows carry anger, the mouth carries happiness.** Anger reads from
   brows angled down to the nose and narrowed eyes; happiness from a large
   upward mouth curve. Never put angry brows on a smile unless the read is
   meant to be scheming (our `smug`). Applied: `EXPRESSION_DIALS`.
3. **Stylised faces read as more intense than realistic ones**, so push the
   dials past life and keep each expression's silhouette distinct from its
   neighbours (sad vs guilty vs sleepy differ by brow tilt, gaze and lid,
   not only by one dial).
4. **Asymmetry makes a face feel alive and specific.** A perfectly mirrored
   face reads as a mask. One lid lower for smug, frustrated, suspicious and
   annoyed; a skewed mouth for smug. Applied: `FACE_FEEL.asymmetry` drives
   uneven lids in `FaceDriver`; `mouthSkew` in the dials.
5. **Test the face at the size it is played.** Contact sheets are shot at
   phone landscape size, not close-ups only. Applied: `?faces=` sheets.

## 2. Eyes: blinks, darts and the moving hold

1. **A blink is fast to close, slower to open**, roughly 0.07 s down, a
   short hold, 0.12 s up. Applied: `FACE_FEEL.blink`.
2. **Blink on a change of thought.** When the expression changes, the eyes
   blink as the new face arrives (not for surprise, which stares). This is
   the most reliable cue that the character _decided_ something. Applied:
   `FaceDriver.update` starts a blink on an expression change.
3. **Eye darts are quick and then still.** A glance travels in well under a
   tenth of a second and then holds; slow drifting eyes look dead. Small
   corrective movements follow soon after a blink. Applied: glance time
   constant 0.09 s with holds of 1.4 to 4.2 s.
4. **Sleepy eyes blink slower, startled eyes forget to blink.** Applied:
   blink speed scales with lid height; surprise delays the next blink.
5. **Never fully still: the moving hold.** A held pose keeps breathing,
   blinking and a tiny drift in brows and mouth. Applied: `FACE_FEEL.micro`
   on the face and `breath` on the authored clips.

## 3. Comedy timing: anticipation, take, hold, settle

1. **Three parts to every action: anticipation, action, reaction.** The
   anticipation is opposite to the action (crouch before the jump, a lean
   back before the pointing jab). Applied: `react-jump`, `argue-point`,
   `high-five`, `slip-fall` keys open with a counter-move.
2. **A take is ease into the anticipation, pop into the accent, then hold
   and settle.** Reference starting point: about 4 frames at 24 fps easing
   into the anticipation, a fast near-linear move into the accent, the
   accent overshooting and then settling. Applied: surprise and caught faces
   use a short overshoot ("pop") on lids, brows, pupils and mouth in
   `FaceDriver`, tuned in `FACE_FEEL.take`.
3. **Hold the accent long enough to read.** The audience needs the funny
   pose on screen for several frames before anything else moves; the hold
   is the punchline. Applied: `caught-freeze` holds stock-still apart from
   breath for over a second; `slip-fall` holds on the floor before the
   get-up.
4. **The double take**: a glance at the thing, back to what he was doing,
   then the big take. Applied: the `caught` duet sequences a freeze before
   the guilty hide, and the client can chain `look-around` then
   `react-jump`.
5. **Slow in and slow out, but not everywhere.** Gestures settle with an
   ease; impacts (the floor in the slip, the high-five contact) arrive fast
   and stop abruptly. Applied: Catmull-Rom between keys, with doubled keys
   where a hard stop is wanted.
6. **Overlap and follow-through: body parts never start and stop
   together.** The hips lead, the chest, head and arms follow a beat later.
   Applied: `CLIP_FOLLOW` delays each part by a few hundredths of a second.
7. **Exaggerate for the camera distance, consistently.** Every clip is
   pushed past real motion by the same house amount; reviews compare clips
   side by side, not alone.

## 4. Real-time face technique on the web

| Technique                                                  | Cost in three.js                                                                                                | Fit for our raccoons                                                                                                                    |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Morph targets (blend shapes)                               | Extra vertex data per target, uploaded with the model; one more attribute fetch per target in the vertex shader | Needs authored targets per model; our 19 models come with none, and adding them grows the download (first-load margin is about 0.27 MB) |
| Bone face (jaw, lid, brow bones)                           | Extra joints and skin weights; cheap at run time                                                                | Needs re-rigging and re-skinning every model; painted faces would still not move                                                        |
| Layered face textures (decal atlas swaps)                  | A texture per expression set; a draw call or texture swap                                                       | Download cost per character; blends badly between expressions                                                                           |
| **Procedural face drawn in the fur's own shader (chosen)** | No new mesh, texture or draw call; a few uniforms and fragment math on the head only                            | Eases continuously between any dials, lit and shadowed like the fur, zero download cost                                                 |

Morph targets are the industry default when artists author targets; when
they do not exist and download is the hard limit, a shader-drawn face is the
better fit. The decision is recorded in `docs/DECISIONS.md`.

## 5. Authoring clips on an existing rig

1. **Work in the rig's rest frame.** Read each bone's rest world rotation
   (from the inverse bind matrices) and apply turns in that frame, then
   convert back to the bone's local space. The same numbers then bend every
   rig the same way, whatever its joint axes. Applied:
   `apps/client/src/scene/clips/authorClips.ts`.
2. **Rest poses must match for any retarget**; Mixamo-style hand and thumb
   twists are a known trap, so authored clips leave the fingers at rest.
3. **Key poses first, in-betweens by curve.** Strong silhouettes at the keys,
   then a smooth spline between them; sample at 30 fps.
4. **Every clip blends with the 17 existing clips** through the mixer's
   cross-fade, so authored keys start and end near the house stance.

## Sources

- Blender Studio, Sprite Fright, "The illusion of simplicity":
  https://studio.blender.org/blog/sprite-fright-the-illusion-of-simplicity
- Blender Studio, stylised character expression tests:
  https://studio.blender.org/training/stylized-character-workflow/timelapse-snows-expression-tests/
- CUNY City Tech expression guide (PDF):
  https://openlab.citytech.cuny.edu/woolley-comd2313fa17/files/2016/12/ExpressionGuide.pdf
- Disney Research, designing animated characters for children (stylisation
  and perceived intensity):
  https://la.disneyresearch.com/wp-content/uploads/Designing-Animated-Characters-for-Children-of-Different-Ages-Paper.pdf
- Game Developer, the 12 principles of animation in video games:
  https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games
- School of Motion, how to animate character takes:
  https://www.schoolofmotion.com/blog/how-to-animate-character-takes
- Twelve basic principles of animation (overview):
  https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation
- Reconstruction of eye movements during blinks (blink and saccade timing):
  https://arxiv.org/pdf/0802.2201
- Babylon.js forum, morph targets versus bones:
  https://forum.babylonjs.com/t/morphtargets-vs-bones/7940
- three.js forum, best approach for real-time facial morphing:
  https://discourse.threejs.org/t/best-approach-for-real-time-facial-morphing-nose-chin-lips-in-three-js/87032
- three.js forum, fixing SkeletonUtils retarget:
  https://discourse.threejs.org/t/fixing-skeletonutils-retarget-and-retargetclip-functions/65149
- Adobe community, Mixamo thumb rotation:
  https://community.adobe.com/t5/mixamo-discussions/what-is-wrong-with-mixamo-thumb-rotation-and-how-to-fix/td-p/13271724
