# Critique: the mall, nightlife, people and vehicles shots

Lane 9, 14 December 2026, late night. Docs only. This uses the same method as the two
critiques before it. The work was merged onto `1441cab1` before judging.

**What was judged:**

- **`docs/screens/mall/`:** Quay Galleria (Lane 20). Atrium, balcony, entrance,
  escalator, lift and parking, with harness panels and night views.
- **`docs/screens/nightlife/`:** Lane 13. The corner and the lane, by day and night, at
  four sizes. Also a low-tier night view, the door, the overview and the parade.
- **`docs/screens/people/`:** Lane 22, commit `7e8eca11` (17:28). Airport check-in, the
  gate, the airport hall, and the Mend ward and bed.
- **`docs/screens/vehicles/`:** the gallery family, the hatchback and van turnarounds,
  and Lane 19's maker identity and work-in-progress cars (`ed41fc7e`, 19:12).

**Judged against:**

- `QUALITY-BOARD.md` (interiors, city, vehicles), with its frame names.
- `2026-12-14-neat-streets.md`.
- The founder's words:
  - "the frontend upgrade … every little thing";
  - §9: "a proper dealership experience … visually strong 3D vehicle previews";
  - "Sleeping (a raccoon lying in a bed, the player and every NPC) must be finished and
    proven".

**Labels:**

- Priority: **P1**, **P2** or **P3**, as before.
- Owners:
  - **L20:** the mall.
  - **L13:** nightlife.
  - **L22:** people at work.
  - **L1:** travel and visits.
  - **L19/L30:** vehicles.
  - **L26:** light.
  - **L2:** performance.
  - **L3:** characters and animation.

---

## 1. The verdict

**The mall is architecture without a mall.**

- Done well: timber slats with light lines, a vaulted skylight, stone columns, glass
  balustrades, a glass lift and planters. This is the right building.
- Missing:
  - every shopfront is a blank white or grey panel;
  - nobody is in it;
  - the parking level has no cars, bays or columns.

**Nightlife has the best night light in the build.**

- Neon in one family, festoon lights, and wet reflections, at a neat density.
- Missing:
  - foreground objects (cars, tree canopies, bins) render as black silhouettes;
  - the shopfronts are blank lit panels.

**People: the occlusion speckle again, and a sleeping fail.**

- The occlusion dither turns nearby NPCs to noise.
- `mend-bed2-npc-upright` shows an NPC standing on a bed. The founder asked for sleeping
  to be finished and proven.
- All of it is on the old purple HUD.

**Vehicles: Lane 19's work-in-progress sedan is the first real car.**

- It has spoked wheels, a grille, plates, an interior and about 15,000 triangles.
- The gallery family beside it is the same orange box in five lengths. A "coach" that is
  a long car is not a coach.

---

## 2. The mall (`mall/`)

### Atrium, balcony, escalator, lift (day)

- **Passes:**
  - Matches `arch/ref-mall-atrium-skylight.jpg` in grammar.
  - Slatted timber soffits with linear light, stone columns with joints, a vaulted
    skylight.
  - Glass balustrades, real escalators with steps (in `escalator`), the glass lift.
  - The sculpture over the void.
  - Benches and planters on a rhythm: neat.
- **Send-backs:**
  - **P1 L20:** every unit is a blank panel. QUALITY-BOARD interiors and
    `veh/ref-mall-gallery-boutiques.jpg` read as a mall because of the shopfronts. Each
    unit needs:
    - a lit display;
    - a sign from Lane 11's brand bible;
    - a counter and stock visible through the glass;
    - open or shut shutters by hour.
      Start with the six units in the atrium frame.
  - **P1 L20+L22:** nobody is in the mall at 13:00. Apply the neat-street caps for a
    pedestrian street (10 to 20 people per 50 m by day): shoppers with bags, a cleaner,
    a guard, staff behind counters.
  - **P2 L20:** the wide lens leans every column outward at the frame edges. QUALITY-BOARD
    asks for verticals kept vertical. Narrow the field of view, or use a two-point
    correction for the review camera.

### Entrance (day and night)

- **Send-backs:**
  - **P1 L20:** the escalator in the entrance frame is a flat grey slab with no steps,
    at a steep angle. Use the same model as the escalator frame.
  - **P1 L26:** `entrance-night` and `atrium-night` are lit the same as by day. The
    skylight and the glass front stay pale.
    - At night, the skylight goes dark blue.
    - The light lines carry the space.
    - The entrance glass shows the lit street outside.

### Parking

- **Send-backs:**
  - **P1 L20:** a beige room with two lifts. A car park needs:
    - bays painted on the floor;
    - columns on a grid with numbers;
    - parked cars;
    - ramp arrows;
    - a pay machine;
    - a lower ceiling with strip lights.
      Without these, the room does not read as parking.

### Harness panels (`*-panel`)

- **Pass:** draw calls, triangles and textures reported, as BUILD-FLOW's gate asks.
- **Send-back, P1 L20+L2:** the panel reports **10.7 MB of textures** for the mall
  alone. The first-load budget is 8 MB (CLAUDE.md §9).
  - Say whether the mall loads after the first screen.
  - Say whether these are KTX2.
  - Bring the stone and timber sets under a per-place budget.
  - Also: 109 draw calls at the entrance. Report the target.

---

## 3. Nightlife (`nightlife/`)

### Corner and lane (day and night, four sizes)

- **Passes:**
  - Neon outlines in one family per frontage.
  - Festoon lights in the trees.
  - The "Glass Cat" marquee readable at 780x360.
  - Wet road reflections.
  - Few people: matches the neat-street board (`bar/ref-night-corner-cafe.jpg`).
  - The low-tier night view degrades gracefully (reflections dropped, neon kept).
- **Send-backs:**
  - **P1 L26:** foreground cars, tree canopies and the bin render as solid black
    silhouettes. They take a third of `corner-night`. Fix:
    - a fill from the neon and lamps on nearby objects (light probes or a baked
      ambient);
    - car paint that catches the signs.
      A dark object should still show its shape.
  - **P2 L13:** the shopfronts are blank panels by day (grey) and by night (cream). Give
    them displays and interiors, the same as the mall send-back.
  - **P2 L13:** by day, the street is grey slabs and grey glass, with less colour than at
    night. Add awnings, planters and a painted facade or two, so the day street is worth
    visiting.
  - **P3 L19:** the cars are low-poly blocks. They will be replaced by the Lane 19/30
    models. Note it in the hand-back, so nobody judges the street on them.

### Door, overview, parade (desktop only)

- **Send-backs:**
  - **P1 L13:** shoot these three at all four sizes.
  - **P1 L13:** the queue at "the deep end" is a row of dark shapes. The queue is the
    reason for the shot. Light the faces from the door neon.
  - **P2 L13:** the overview's lower half is a black roof mass. Lift the camera, or
    light the roofs (W-23).
  - **P2 L26:** the parade's headlights flare to a white blob at the bottom-left. Clamp
    bloom on headlights, as for the rail canopy lights.

---

## 4. People (`people/`)

All of these are on the old purple HUD, from 17:28. Retake them on v2.

- **P1 L3+L22: sleeping is not proven.** `mend-bed2-npc-upright-844x390` shows an NPC
  in a suit standing upright on the ward bed. The founder asked for sleeping to be
  finished and proven: the player and every NPC lying in a bed.
  - Add a shot of a lying NPC in the ward.
  - Add a shot of the player lying in the flat's bed.
  - Add a test that the lie pose is used whenever an NPC is assigned a bed.
- **P1 camera owner:** at check-in and in the ward, the NPC nearest the camera dissolves
  into a speckle. This is the same occlusion dither as in the street and Lane 25 shots.
  It shows in more places than any other single defect tonight. Fix it once.
- **P2 L1:** the airport hall and gate show a beige floor and two café tables. The
  airport theme's signal yellow, the gate signs, the departures board and the window
  wall onto aircraft are missing. That is the airport's identity
  (`next/ref-airport-tower-terminal-rail-carpark.jpg`).
- **P2 L1:** check-in desks have purple, dithered tops. Use one desk material from the
  kit, with a lit desk-number sign above each.
- **Pass:**
  - The ward is complete: curtained bays, a drip stand, a trolley, a sharps bin.
  - The airport hall has seated travellers and a queue behind a rope. People are in
    their places.

---

## 5. Vehicles (`vehicles/`)

### Lane 19's work in progress (`lane19-wip-*`, `lane19-identity-*`)

- **Passes:**
  - The first car that reads as a car: a grille, lamps, plates, mirrors, spoked
    wheels, an interior.
  - About 15,000 triangles near, with LODs at about 3,900 and 760.
  - The twelve makers' marks, each with a tier and a one-line voice, in one system.
  - The night lamp lineup proves fronts and rears per maker.
- **Send-backs:**
  - **P1 L19:** the panels look melted. The wheel arches bulge, and the body has lumpy
    reflections. Fix:
    - smooth shading with hard edges only on panel lines;
    - flatter body normals;
    - a clear coat;
    - wheels that fill the arches.
      Compare `video/5c27d63f-03.jpg` for stance.
  - **P1 L19+L2:** the label reports **112 draw calls**. The maker lineup reports 1 call
    for the whole kit, so 112 may include the street behind the car. Say which.
    - If it is the car alone, it breaks the coordinator's ruling: four materials for a
      near car, with the lamps folded into one emissive atlas.
    - In that case, merge the meshes by material.
  - **P2 L30:** shoot the car on the showroom set (`veh/ref-cruiser-bike-grand-tourer.jpg`
    staging): a three-quarter view, a floor reflection and a dark set. This is what the
    forecourt send-back asks for.

### The gallery family (`gallery-*`, `hatchback-*`, `van-*`)

- **Send-backs:**
  - **P1 L30:** fourteen kinds share one orange box with a cabin strip. Sedan, hatchback
    and compact are near-identical; the coach is a long car; the motorcycle is blocks.
    This is gap 4 in `2026-12-14-quality-gaps.md`, unmoved.
    - Retire the family from any frame the founder sees.
    - Replace kind by kind with the Lane 19/30 pipeline: the coach and the motorcycle
      first, because their silhouettes are wrong, not just plain.
  - **P2 L30:** the turnarounds (front, quarter, rear, side, wheel) are a useful format.
    Keep it for every new model.

---

## 6. What to send first

1. **Sleeping proven:** an NPC lying in the ward and the player lying in the flat
   (L3 + L22).
2. **The occlusion speckle, fixed once:** it is in the street, people and Lane 25 shots
   (camera owner).
3. **Mall shopfronts and people** (L20 + L22, with L11's brand bible).
4. **The mall's 10.7 MB of textures, and the car's 112 draw calls explained** (L20, L19,
   L2).
5. **Night fill on dark foreground objects** in nightlife (L26).
6. **Vehicle panels smoothed**, the gallery family retired kind by kind (L19, L30).
7. **Night in the mall**, and the parking level made a car park (L20, L26).
