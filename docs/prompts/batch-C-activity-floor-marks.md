# Batch C — the mark on the floor under a raccoon who is doing something

From lesson 9 in `docs/refs/experience/00-REFERENCE-INDEX.md`, taken from
reference 18: under each dancer there is a bright burst **on the floor**.
From a raised camera the floor is most of what you can see, so the floor
is where activity reads from — not the silhouette, which is small and
often behind furniture.

This is the cheapest readability win available at our camera. We already
have `decal` in `apps/client/src/scene/props/shapes.tsx`, and instanced
batching is keyed `surface|colour|opacity`, so each of these costs one
colour once and every copy after the first is free.

Flat, top-down, radially symmetric where possible, because our camera yaw
is fixed at 45° and a mark with an obvious "up" will read crooked.

=== COPY FROM HERE ===

You are an art director producing a reference sheet for a cosy stylised 3D
life-simulation game about raccoons sharing a flat in a city. The game's look is
chunky low-poly cartoon: simple rounded forms, flat matte colours, almost no
texture detail, warm and friendly, a little toy-like.

This sheet is a set of FLOOR MARKS — flat decals that sit on the ground directly
underneath a character to show, from above, what that character is busy doing.
They are seen from a high angle on a small phone screen held sideways, so each
one must read instantly as a flat pattern on the floor.

Produce ONE image containing EXACTLY FIFTEEN separate floor marks arranged on a
clean grid, five across and three down.

Rules, all of which matter because each mark will be cut out on its own:

- Pure plain white background, the same white behind every mark.
- Even, generous gaps. Nothing overlaps, nothing touches, nothing crosses a cell.
- Each mark whole and fully inside its own cell, nothing cropped.
- Drawn as seen from DIRECTLY ABOVE, perfectly flat, with no perspective, no
  thickness and no side visible. These are patterns on a floor, not objects.
- Every mark fits inside a circle and is roughly as wide as it is tall.
- Prefer marks that look the same when turned — radial, symmetrical, or built
  from repeated elements around a centre. Avoid any mark with an obvious top.
- Leave the very centre of each mark clear or faint: a character will be standing
  there and must not be hidden.
- One consistent chunky outline weight, soft rounded ends on every stroke.
- A small warm palette: creams, warm golds, soft reds, muted greens, soft blues.
  Flat fills only, no gradients, no gloss, no glow, no sparkle, no blur.
- Absolutely NO text anywhere. No letters, no numbers, no words, no punctuation
  drawn as a symbol, no captions, no labels of any kind.
- No logos, no brands, no trademarks, no real products.
- Nothing identifying a real country: no flags, no national colours, no real
  currency symbols.
- No faces, no people, no animals, no hands, no footprints, no shoe prints.
- No drop shadows, no cell borders, no grid lines, no watermark.

The fifteen floor marks, in this order, left to right, top to bottom:

1 dancing: eight short curved petals radiating from an open centre, like a
flower seen from above. 2 music playing: three concentric broken rings, each ring
made of short dashes. 3 cooking: a ring of six small rounded puffs, like steam
seen from above. 4 cleaning: a flat spiral of two and a half turns with a soft
rounded end. 5 a mess: an irregular blotch with six or seven blunt lobes around
its edge. 6 talking: two overlapping rings, offset so they form a lens shape
where they cross. 7 an argument: a ring made of sharp zigzag, like a flattened
saw edge. 8 sleeping: three soft nested crescents, stacked and fanning outwards.
9 working: a ring of twelve short radial ticks of alternating length. 10 eating:
a ring of four rounded wedges with gaps between them, like a plate cut in
quarters. 11 playing a game: a flat lattice of small squares arranged in a
diamond. 12 performing: a wide circle with twelve long tapered rays radiating
outward, longest at the edge. 13 celebrating: a scatter of nine small flat
shapes — rounded rectangles, triangles and discs — spread evenly in a ring. 14
waiting: a simple double ring, one thick and one thin, with nothing inside. 15
sulking: a single ring drawn with a broken dashed line, slightly squashed.

Flat, top-down, chunky, warm, friendly, hand-made feeling. Fifteen cells, five
across and three down, one floor mark in each, white background, no text
anywhere.

=== COPY TO HERE ===
