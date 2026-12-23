# The movement stick (t23-stick)

## Decisions

- **Move is the default**, for a new player and for every older save. Fixed and Off are in Settings, Controls. "Off" is the founder's word for it: nothing is drawn, and it works as Move does.
- **The centre is towed.** Past the rim it follows one travel behind the thumb, so a turn back is felt from the first pixel. Full speed never needs a longer stretch.
- **Near the edge of the glass the travel shortens** to the room there is (never under 22 px), so full speed towards the edge can still be reached.
- **A run starts at 0.9 tilt and ends at 0.8**, so a thumb held on the edge does not flick between the two. The vibration is one 7 ms touch at the start of a run, through the existing vibration switch.
- **The zone** is half the width and 46% of the height upright, 42% by 74% sideways. A press on a button, or within 12 px of one, never starts the stick.
- **The second thumb's buttons.** A browser sends no click for a second finger, so keys did nothing while a thumb walked. `input/secondThumb.ts` sends the click the browser did not.
- **The first lesson** stands at the top on the stick's side. The stick breathes while it is up.
- `hud-layout.spec.ts` holds the drawn pad out of the middle now, not the invisible zone, which covers nothing.

## For other lanes

- `<Joystick onChange />` reads the side, mode, size, strength and feel from the profile. Pass nothing else.
- Numbers: `packages/content/src/controls.ts`. Rules: `apps/client/src/input/stick.ts`.

## Known limits

- A pinch with one finger inside the zone walks him and turns the camera instead of zooming. Both fingers have to be off the zone.
- The three key specs of the older controls wait for the loading door before they press.
- iPhones offer web pages no vibration, so the run is seen there and not felt.
