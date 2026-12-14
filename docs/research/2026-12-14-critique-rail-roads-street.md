# Critique: rail, roads and street shots

Lane 9, 14 December 2026, late night. Docs only. The same method as
`2026-12-14-critique-lane36-lane25.md`.

**What was judged** (merged at `a150837c`):

- `docs/screens/rail/`:
  - Riverside Central (Lane 14), commit `49d6e93b`, 19:19.
  - Aerial, forecourt, concourse, platform and train interior, by day and night, at four
    sizes.
- `docs/screens/roads/`:
  - The Lane 21 road kit, commit `158e765c`, 18:54.
  - Junction and residential, by day, night and wet, at four sizes.
- `docs/screens/street/`:
  - The corner shop and market stalls, by day and night, from 11 December (`56981c3f`).
  - The Mend front, desk and ward, from 14 December 16:38 (`c41f5d12`).
  - `motion/` market bursts, from 10 December (`4b840cf6`).

**Judged against:**

- `docs/research/QUALITY-BOARD.md` §2 (city), §3 (roads) and §5 (landscape).
- The founder's words:
  - `2026-12-14-neat-uncrowded-streets.md`: "don't make it crowded … make it organized neat
    street".
  - `2026-12-14-frontend-transformation-camera-world-map.md`: "A busy shopping street
    should feel like a busy shopping street. A residential neighbourhood should feel
    inhabited."
- The gate in `docs/BUILD-FLOW.md`: outdoor work shot by day and by night, with draw
  calls, triangles and texture memory reported.

**Priorities and owners:**

- **P1** blocks the bar at a glance. **P2** shows on a second look. **P3** is polish.
- Owners:
  - **L14:** rail.
  - **L21:** roads.
  - **L10:** city and buildings.
  - **L26:** light.
  - **L1/L22:** people.
  - **L5/L35:** interface.
  - **L31:** the W items.

---

## 1. The verdict

**Rail is the strongest new place tonight.**

- The concourse has:
  - a timber slatted ceiling;
  - a departures board;
  - glazed walls with the city behind;
  - people seated on benches.
- At night, the concourse floor carries a warm reflection. That is the board's "light
  is the material" (QUALITY-BOARD §2).
- What holds it back is the city around it:
  - box towers with one repeated window texture and flat black roofs;
  - an empty forecourt plaza.

**The road kit is the right grammar in the wrong light.**

- The grammar is right:
  - kerb radii;
  - tactile paving;
  - zebra crossings;
  - jointed slabs;
  - wet reflections.
- By night, the buildings go pure black with flat orange squares for windows.
- The residential night shots are near-black frames.
- No shot has a car or a person in it.

**The street folder is stale.**

- Every shot predates the 19:00 interface ruling, and the corner-shop pair is three days
  old.
- The camera frames the asphalt, not the place.
- The market bursts are the opposite of the founder's "neat street".
- **Retake it all before anyone judges it.**

---

## 2. Rail (`rail/`)

### Aerial (`day-aerial`, `night-aerial`)

- **Passes:**
  - The station reads as the landmark: a white vaulted roof, a forecourt and a crossing.
  - The night windows light up in a believable scatter.
- **Send-backs:**
  - **P1 L10:** every tower is the same box: one window texture, a flat black roof, no
    base, no top. QUALITY-BOARD §2 asks for:
    - a base, a middle and a top;
    - a height hierarchy;
    - roof plant;
    - setbacks.
      Use the W-02 lot recipes here first. This is the frame the founder sees when he asks
      "is it a city".
  - **P2 L10:** the forecourt's trees are a single small lollipop repeated on a grid.
    Use two species, larger canopies, and planters at bench height
    (`bar/ref-plaza-bollards.jpg`).

### Forecourt (`day-forecourt`, `night-forecourt`)

- **Passes:**
  - The "RIVERSIDE CENTRAL" lettering is readable.
  - A glazed front with the departures visible through it.
  - Bollards along the kerb.
  - The night pools of light on the plaza.
- **Send-backs:**
  - **P1 L14+L10:** the plaza is a pale empty field taking the lower half of the frame.
    Give the 30 m between kerb and doors a structure:
    - a paving pattern in long bands toward the doors;
    - a taxi rank and drop-off bay;
    - cycle stands;
    - a map totem;
    - two kiosks;
    - benches under the trees.
      Keep it neat (§5), but not empty.
  - **P2 L10:** the low buildings beside the station are the same box as the towers.
    A station square wants a ground-floor café and shop row, lit at night.

### Concourse (`day-concourse`, `night-concourse`)

- **Passes:**
  - The best interior frame in the build tonight.
  - The slatted ceiling with downlights.
  - The board with real departures.
  - The platform-number sign "34" in the transit blue.
  - Seated people, scattered naturally.
- **Send-backs:**
  - **P2 L26:** the daytime floor is a blown-out white with no reflection and no seam
    pattern. Use a polished stone with large joints and a little roughness variation, so
    it holds the ceiling lights the way the night floor already does.
  - **P3 L14:** add a ticket hall element in frame: gates, a ticket machine row, a café
    counter.

### Platform (`day-platform`, `night-platform`)

- **Passes:**
  - The trains in livery with doors.
  - The yellow tactile line.
  - The canopy strip lights.
  - The vanishing perspective.
- **Send-backs:**
  - **P1 L14:** the platform surface looks smeared, as if the texture is stretched along
    the platform. Re-map the slab texture at world scale (1 m slabs), with joints.
  - **P2 L26:** at night the canopy strip lights bloom to a white flare at the top of the
    frame. Clamp the bloom on emissive strips.
  - **P3 L14:** furniture along the platform: benches, a bin, a timetable screen, the
    help point.

### Train interior (`day-interior`)

- **Passes:**
  - Poles, transverse seats, the city through the windows.
  - A raccoon seated. Sitting works here.
- **Send-backs:**
  - **P2 L26:** the ceiling is a flat grey slab with no light line. Add the lit strip down
    the car, ad frames above the windows, and grab handles.
  - **P2 L14:** there is no night interior shot. A night ride with lit city windows
    passing is the moment worth proving.

---

## 3. Roads (`roads/`)

### Junction (`junction-day`, `junction-night`, `junction-wet`)

- **Passes:**
  - The kerb radius and the jointed slab pavement.
  - Tactile paving at the dropped kerb.
  - A zebra crossing and lane arrows.
  - Shadows from the buildings.
  - The wet variant's reflections and puddles: the board's `video/1ce1749c-13.jpg` moment.
- **Send-backs:**
  - **P1 L26+L10:** by night, the facades are pure black and the windows are flat,
    fully lit orange squares of one value. Fix:
    - a moon or sky fill, so the facades read;
    - windows lit at 30 to 60%;
    - each lit window with a varied warm-to-cool value and an interior card or blind,
      not a flat fill.
      See W-23.
  - **P1 L21+L22:** the junction has no car, no signal, no person. A junction is proven
    by:
    - a signal cycle;
    - a car stopped at the line;
    - two people crossing.
      Keep it neat (§5).
  - **P2 L21:** the pavement corner has no street furniture: no signal poles, no
    bollards at the kerb, no bin, no sign. QUALITY-BOARD §3 asks for all of these.

### Residential (`residential-day`, `residential-night`, `residential-wet`)

- **Passes:**
  - Verges, hedges and a footpath on each side.
  - Lamp posts on a rhythm.
  - The road's camber and its edge.
- **Send-backs:**
  - **P1 L10:** the houses read as long single-storey sheds: white bands over black
    walls, repeated with no gap.
    - QUALITY-BOARD §1 and `high/ref-modern-duplex-street.jpg` ask for detached homes
      with a stone base, cladding above, garden gaps and driveways.
    - This frame is the one that most contradicts the residential reference.
  - **P1 L10:** the background towers are untextured white extrusions. They read as
    placeholders. Give the skyline stand-ins a facade atlas and a roofline (W-24).
  - **P1 L26:** the night and wet frames are nearly black from edge to edge, despite the
    "brighter residential lamps" commit.
    - Lift the night exposure and the sky fill.
    - Give each lamp a visible pool on the road and the verge.
    - Light porches and windows.
    - The founder judges a near-black frame as broken, not as night.
  - **P2 L21+L19:** no parked cars and no driveways. A residential street is read
    through its cars and gates (`bar/ref-residential-street.jpg`).

---

## 4. Street (`street/`)

All of these shots predate the 19:00 neutral interface. They carry the purple HUD and
gold chips.

### Corner shop and market stalls (`day-/night-corner-shop`, `day-/night-market-stalls`)

- **Passes:**
  - The NPC cast is present.
  - The "1 other here" presence pill.
- **Send-backs:**
  - **P1 owner of the street harness (L10):** the camera frames 80% asphalt and a car
    roof. The corner shop and the stalls are cut off at the top edge. Re-frame at the
    QUALITY-BOARD's street camera:
    - the shopfront in the upper two-thirds;
    - the pavement in the lower third;
    - the horizon at about a fifth of the height.
  - **P1 L5/L35:** retake on the v2 HUD.
  - **P2 L26:** at night, the raccoon is lit and the shop is not. A corner shop at night
    is its lit window and sign (`bar/ref-night-corner-cafe.jpg`).
  - **P2 perf owner (L23):** `cost-844x390.json` reports about 430,000 triangles for the
    corner shop at 844x390. Report it against the scene budget in the hand-back, and say
    what is drawing it (likely the NPC cast).

### The Mend (`the-mend-front`, `-desk`, `-ward`)

- **Passes:**
  - Complete, down to the little things:
    - a front desk with a nurse;
    - a queue rope;
    - waiting chairs;
    - a ward with curtained beds and drip stands.
  - This matches CLAUDE.md §2's hospital list.
- **Send-backs:**
  - **P1 camera owner:** the occlusion dither turns the foreground NPCs into speckled
    noise (desk and ward). It reads as a rendering fault. Use a smoother fade, or fade
    only what blocks the player.
  - **P2 L5/L35:** "Drag to walk." overlaps the joystick's top edge. Retake on the v2
    HUD.
  - **P2 L1:** the front shot is a close crop of a bench and a sign. Show the building:
    the entrance, the clinic teal theme, the name.

### Market bursts (`motion/`)

- **Send-backs:**
  - **P1 L22+L1:** twenty-odd people packed around the raccoon, the same green-hoodie
    model repeated four or more times. This is exactly what the founder ruled out: "don't
    make it crowded … make it organized neat street".
    - Cap the crowd (see the neat streets board, §5 there).
    - No identical outfit twice in a frame.
  - **P2:** these are from 10 December. Archive them under `before/`, so nobody reads
    them as current.

---

## 5. What to send first

1. Night exposure and window light, for roads and the city (L26 + L10). Near-black
   frames read as broken.
2. The residential houses and the skyline stand-ins (L10): sheds and white pillars.
3. The street folder retaken on the v2 HUD, with the place in frame (L10, L5).
4. Crowd caps and no repeated outfits (L22 + L1). This is the founder's neat-street
   ruling.
5. People, cars and signals at the junction (L21 + L22).
6. The rail forecourt given structure, and the platform texture re-mapped (L14).
