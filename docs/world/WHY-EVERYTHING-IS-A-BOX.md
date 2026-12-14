# Why everything is a box

Found 8 December, after the founder photographed Market Row three times and
said the same thing each time: the buildings are boxes, the cars are boxes,
the stalls are boxes. He was right, and this is the one line that explains
all of it.

## The finding

`apps/client/src/world/districtMaterials.ts`:

```ts
/** One unit box, shared by every square part in the district. */
const UNIT_BOX = new BoxGeometry(1, 1, 1);
const BLOB = new IcosahedronGeometry(0.5, 0);

export function geometryForBatch(batch: Batch): BufferGeometry {
  return batch === 'blob' ? BLOB : UNIT_BOX;
}
```

There are twenty-one kit parts: road, pavement, marking, base, band, window,
door, shopfront, awning, sign, balcony, roof, stair, trunk, crown, post,
bench, bin, planter, stall, glow.

**Twenty of the twenty-one are drawn with the same cube.** Only `crown` — a
tree's foliage — gets a shape of its own.

So a roof is a cube. A balcony is a cube. A bench, a bin, a planter, a
market stall, an awning, a shop sign, a lamp post, a door: cubes. The whole
district is one cube, scaled 3,000 different ways and painted 40 colours.

`apps/client/src/world/transit/fleet.ts` does exactly the same for vehicles:
`const UNIT_BOX = new BoxGeometry(1, 1, 1)` behind hull, cabin, glass,
wheels and lamps. A car is six cubes. That is why its wheels read as black
squares stuck on the flank.

This was not a shortcut anybody took knowingly. It is what you get when the
first district is built for layout and density — do the lots line up, does
the parade read as a shopping street — and nobody goes back to the
geometry once the layout works. Every frame since has been a layout test
wearing a screenshot's clothes.

## Why it is cheap to fix

Batching is by **shape and material together**: one shape plus one material
is one `InstancedMesh`, which is one draw call, however many copies it draws.
There are four batches today — `box`, `glass`, `blob`, `glow`.

So:

- Giving a part a **better shape in its existing batch** costs nothing at
  all. A bevelled box in place of a hard-cornered one is the same draw call
  and the same instance count. The highlight along a 90-degree edge is most
  of what makes a cube read as cargo rather than as a building.
- Giving a part its **own shape** costs **one draw call for the whole
  district**, not one per object. Every bench in Market Row shares one bench
  geometry.

Measured 8 December at 844x390, from `docs/screens/street/cost-844x390.json`:

| View                 | Draw calls | Triangles |
| -------------------- | ---------- | --------- |
| day, corner shop     | 22         | 150,572   |
| day, market stalls   | 23         | 127,372   |
| night, corner shop   | 24         | 164,492   |
| night, market stalls | 25         | 145,792   |

The budget is 40. **We have fifteen draw calls spare**, which is fifteen new
shapes across the whole district, and we have been spending none of them.

## The order to spend them in

By how much of the screen the part covers, which is how much of the
complaint it accounts for:

1. **Roof** — every building ends in one, and a flat-topped cube is the
   single loudest "this is a box" signal in the frame.
2. **Vehicle hull and wheels** — in flight on the world lane. Wheels want to
   be cylinders, which is the biggest read for the least work.
3. **Balcony and stair** — silhouette against the facade, where the eye goes.
4. **Stall and awning** — the market is the district's centrepiece.
5. **Bench, bin, planter, post** — small, but they are what the player walks
   past at head height.

Window and shopfront stay in `glass`. Road, pavement and marking stay flat
boxes: they are flat in life.

## The rule this leaves behind

A new kit part does not default into `box` because `box` is where parts go.
It gets a shape, or there is a line in `docs/DECISIONS.md` saying why a cube
is the right answer for that thing.
