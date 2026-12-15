# The graphics standard

The founder's visual-quality directive, 8 December. It sits beside
`docs/DIRECTIVE.md` and is a **separate gate**: a screen can pass the
navigation directive and fail this one, and both have to pass.

Its first sentence is the one that governs every line below it.

---

## 0. The art direction

**Locked 15 December 2026 by the founder: `docs/ART-DIRECTION.md` governs.** The photoreal ruling below was made the same morning and is superseded by it; kept as history.

### Superseded the same day: a real city, real places

**Superseded on 15 December 2026, by the main chat.** The old §0 said this
was "a quality upgrade, never an art-style replacement" and told every lane
to keep the existing environment style. That rule is what kept the world
cartoon. It is replaced by this:

- **The world is realistic.** Towers, skyscrapers, streets, houses,
  interiors, the mall, the airport, cars and crowds aim at the founder's
  photographic references: real materials, real proportions, real light.
  The bar is a busy real city ("Times Square quality"), not a toy town.
- **Only the raccoon characters keep their style.** The approved T-poses
  are preserved. Everything around them goes real.
- **The interface goes with it.** No cartoon panels, no chunky toy type.
  Clean, modern, premium game interface (see `CLAUDE.md` §6).
- **The test:** put a screenshot beside the reference. If a stranger would
  call ours "cartoon" or "a dollhouse", it fails.
- **Honest limit, written down so nobody over-promises:** this runs in a
  phone browser. We aim at the references' direction, materials, light and
  density; a still architect render or a console game's exact finish is not
  reachable in that budget.

### The old §0, kept as history

**This is a graphics-quality improvement task, not an art-style
replacement.** ROOMATE stays a conventional, recognisable 3D life
simulation. Preserve the visual identity, the character designs, the
proportions, the modelling approach, the environment style, the camera and
the overall appearance.

Do **not** turn the game into:

- anime or illustrated graphics
- 2D or flat cartoon graphics
- pixel art
- clay, plastic-toy or miniature-diorama looks
- exaggerated or chibi proportions
- photorealism that makes our characters look like somebody else's game
- any new art direction that fights the existing one

**The test:** someone comparing before and after should _immediately
recognise the same game and the same art direction_. The difference should
be that it now looks significantly more polished, clearer and more
professionally produced.

**HD resolution is not the same as high visual quality.** A game can render
at a high resolution and still look cheap, because its models, materials,
lighting and animation are weak. ROOMATE needs both.

> A note for whoever reads this next, so §0 is not misread. Our raccoons are
> modelled and furred; most of the world around them is not. Giving a roof
> its pitch, a wheel its roundness or a bench its shape is _not_ a change of
> art direction — it is the same art direction, executed. What §0 forbids is
> swapping the look: a new palette, a new camera, a new character design, a
> different rendering idiom. Build what is already there, properly.

---

## 1. Image clarity and resolution

- Render sharply at the device's appropriate native resolution.
- Keep character models, clothing, building edges, road markings, signage
  and interface text crisp.
- Anti-alias to kill jagged edges.
- No blurry textures, pixelated objects, heavy compression or visibly
  stretched assets.
- Appropriate texture resolutions and mipmaps.
- Anisotropic filtering where supported, so road and ground surfaces stay
  clear at a glancing angle.
- Interface text stays sharp independently of the 3D render resolution.
- No needless upscaling, no artificial sharpening.
- Test across landscape resolutions and aspect ratios.

**It must be visible in the running game, not only in a screenshot.**

## 2. Characters

Characters are a central part of ROOMATE. Improve: topology and
proportions; facial detail and expression; eyes, fur, skin and clothing
materials; hair and fur; clothing folds and accessories; natural body
movement; facial animation and eye movement; shadows and contact with the
ground; animation transitions and interaction poses.

The playable raccoons keep their own original designs. NPC humans, animals
and everyone else must reach the same standard. **Never substitute a
generic model for one of ours.**

## 3. World and environmental detail

Buildings, facades, windows. Balconies, rooftops, visible interiors. Roads,
pavement, crossings, markings. Cars, bicycles, vehicles. Street furniture,
signs, planting. Shop interiors and residential rooms. Furniture,
appliances, small objects.

Right scale, right proportions, believable placement. **Detailed materials
rather than flat coloured surfaces wherever appropriate.**

## 4. Lighting and atmosphere

Daylight with a real sun direction. Soft ambient. Dynamic shadows where
supported, and contact shadows. Interior light. Streetlights and headlights.
Emissive signs and lit windows. Reflections on surfaces that deserve them.
Night. Wet-road reflections in rain. Weather-aware light. Day-to-night
transitions.

A glowing sign should light what is near it. A reflection should correspond
to the actual environment. A shadow should give an object weight.

**Avoid excessive bloom, overexposure and neon everywhere.**

## 5. Materials and surfaces

A coherent physically based approach where supported. Different surfaces
must look different: glass reads as glass, metal reflects, concrete is not
plastic, wood has character, fabric is fabric, tarmac is rough, water
answers the light. No obvious tiling, no uniformly smooth everything.

## 6. Camera and viewing

Landscape first. The world stays readable from the normal gameplay camera;
the character is visible and framed; movement is smooth; buildings have
depth; multi-floor buildings can be inspected and walked; zoom does not
destroy quality; the player always knows where they are and what they are
looking at; important objects are not buried under interface.

Consistent camera behaviour across interiors, streets, buildings and travel.

## 7. Performance

Quality must not make it unplayable. Identify the renderer and the real
bottleneck first, then use the technique that fits it.

Watch: frame rate and frame-time consistency, GPU and CPU load, texture
memory, draw calls, polygon counts, shadow-map cost, lighting cost,
overdraw, loading and streaming, level of detail, occlusion culling,
instancing and batching.

Sensible quality levels per device. High settings where the hardware allows,
scalable settings below. **Never silently degrade the visual identity.**
Dynamic resolution and reduced effects only where appropriate, and tested.

> This container has no GPU: `/dev/dri` does not exist. **No frame rate may
> ever be claimed from here.** Report draw calls, triangles, texture memory
> and bundle size, which are measurable, and say plainly that frame rate is
> not.

## 8. The twelve shots

Graphics are not complete because a scene loaded. Capture and inspect:

1. Character close-up
2. Character full body
3. Apartment interior
4. Number 14 exterior and its visible floors
5. Market Row street
6. A road junction with traffic
7. The city by day
8. The city by night
9. Rain and wet surfaces
10. A shop interior with lit signs
11. Distant buildings and the wider world
12. The landscape HUD at each resolution

For each: name what is visibly wrong, and fix it.

## 9. The gates

Before any visual upgrade is called done:

- no blurry or low-resolution primary assets
- no visibly broken proportions
- no excessive jagged edges
- no flat, lifeless lighting
- no distracting texture repetition
- no inconsistent material quality
- no obvious shadow or reflection artefacts
- no interface text going soft at any resolution
- no unacceptable performance regression

Record the resolution, the browser environment, the settings and what was
measured.

## 10. How to work

**Audit the renderer and the assets first.** Say what is already good, what
needs upgrading, and what is technically holding the result back. Then fix
the highest-impact weakness and show before-and-after frames from the
running game.

**Do not spend a session writing a graphics plan. Implement, test, inspect,
improve.**

Compare against our own references in `docs/refs/`. Never copy another
game's assets or identity — `tools/guards/naming.test.ts` fails the build
over it.

---

## Where we actually are, 8 December

Measured, not remembered.

- `docs/world/WHY-EVERYTHING-IS-A-BOX.md`: twenty of twenty-one district
  kit parts shared one `BoxGeometry(1,1,1)`. Roofs and vehicles now have
  their own shapes. The rest do not.
- Street at 844x390: **24 draw calls by day, 26 at night, budget 40.** Each
  new shape costs one draw call for the whole district, so roughly fourteen
  remain unspent.
- Materials: `MeshLambertMaterial` with `flatShading`, one flat colour per
  part. **No texture map anywhere in the district.** This is §5, untouched.
- Lighting: emissive windows and lamp pools at night, no dynamic shadows
  beyond a ground blob, no reflections, no wet road. §4, part done.
- The crowd body is a capsule with a sphere for a head. §2, not started.
