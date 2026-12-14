# Acknowledgements of the master directive (14 December 2026, evening)

Each lane records here that it has read `docs/QUALITY-BAR.md` (including "Added 19:00") and
`docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md` in full, and what it
changes in its own work as a result. One entry per lane; add yours below the last.

## Lane 7: people at work, interiors and costumes

Read in full on 14 December: QUALITY-BAR.md with the 19:00 addition, the master directive
(both documents in the prompt, all 24 + 7 sections), and the reference frames `ref-*.jpg`,
`room-in-void.png` and `inside-wardrobe.png`.

What I own under it: every interior. Lane 2 owns the exteriors; we meet at the
building's walls, and my interiors use Lane 2's lighting and materials pipeline as soon
as it lands.

What changes in my work, in this order:

1. **No void, first.** Every interior stands inside its building, on its street, with
   the city around it: the storeys below, pavement, road, the terrace next door, the
   block behind, sky and haze. Windows are cut through the walls with frames and glass,
   so the outside view is the real one. The ceiling shows in section on the walls the
   camera looks at. A test fails if the camera sees void.
2. **Colliders on every furniture piece**, with Lane 6, which owns the collision bug. A
   content rule says which kinds are solid, and a test walks every interior's furniture.
3. **The interior upgrade**, to `ref-residential-street`'s modern, clean style for homes:
   cream render and dark brick, dark fascia lines, glass rails, clean edges; full-height
   walls with doors between rooms; per-style colour and material sets; modern
   furniture, plants, rugs, lamps and working TVs (the Mend's too). Flat 3B keeps its look
   unless the founder rules.
4. **Full interiors for malls, restaurants and clubs** (directive §8 and §6): atrium,
   escalators, lifts, shopfronts, food court, toilets, information desk, seating; a
   restaurant's counter, menu, kitchen, tables and the order-pay-wait-eat flow; a club's
   door, reception, bar, dance floor, lights and seating. Each place looks like itself.
5. Then the work I had in hand: work kit on sockets (parked, half done), CAST-AT-WORK,
   the construction site and the courthouse.

How I prove it: screenshots at 844x390, 780x360, 1180x820 and 1440x900 from the playing
camera, set beside the reference frames, reviewed by me before every hand-back, with the
statuses kept in `docs/TODO.md`.
