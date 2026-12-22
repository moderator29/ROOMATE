# The places and the phone: contract between the shell and the HUD

Agreed 22 December 2026 between the design lane (`t22-design`, the shell: the five places, their routes and their screens) and the HUD lane (`d21-upright`, the HUD and the phone). Navigation it serves: `docs/design/JOURNEYS.md` section 1 (Flat, Me, City, Wallet, Mates, and one gear).

## One phone, one way in

Decided by the coordinator: there is **one key in play and it is the phone** (the founder's words: "the phone HUD"). The phone's home screen **is** the five places. There is no second sheet.

- **The one phone is `apps/client/src/hud/phone/Phone.tsx`** (with `PhoneKey.tsx`, `phone.module.css` and the store `state/phone.ts`), as the HUD lane rebuilt it on `d21-upright`: the kit's ink sheet, about half the screen, one tile style.
- **The HUD lane edits:** the phone's frame (sheet, header, the key and its badge, how it opens, closes and rests input), and what lives on the phone itself: Messages, Notices, Nosy, Tonight.
- **The design lane edits:** what the home screen lists and where each tile goes. That is one module, `apps/client/src/places/` (the five places, their routes, the redirects from old routes, the badge count), which `Phone.tsx` reads in place of its own `APPS` list; and the place screens themselves. The design lane does not restyle the phone's frame, and the HUD lane does not add a destination of its own: a new one goes into a place.
- A change that needs both (a tile's look, a place that wants a count on its tile) is agreed by message first and made by the file's owner.

## What the shell exports

From `apps/client/src/places/index.ts`:

```ts
export type PlaceId = 'flat' | 'me' | 'city' | 'wallet' | 'mates';

/** The five, in order, for the phone's home screen: id, word, icon, route. */
export const PLACES: readonly PlaceDef[];

/** Open the phone. With `at`, go straight to that place. */
export function openPlaces(at?: PlaceId): void;
export function closePlaces(): void;

/** For behaviour: anything that must stand down while the phone is up. */
export function usePlacesOpen(): boolean;

/** Unread messages plus unseen notices: the number on the phone key. */
export function usePlacesBadge(): number;
```

`openPlaces` and `closePlaces` drive the phone's own store (`usePhone`); they do not mount anything. While the phone is open the root carries `data-places="open"` for styling with no React.

Who calls what: the phone key calls `openPlaces()` (home screen: the five places). The coin count in the HUD calls `openPlaces('wallet')`. The pause sheet gains one row, "Places", that calls `openPlaces()`.

## Where things live on the phone

- **Home screen:** five tiles, one per place, then nothing else. The gear (Settings and Help) is top right; **Nosy sits beside the gear**.
- **Messages and Notices live inside Mates**: they are the first two sections of that place, and Mates opens on whichever has something unread, else on the flatmates you live with. It never opens on an empty state.
- A place opened from the phone is that place's screen (a route); Back returns to the phone's home screen, and Back there closes the phone.

## Pause and input

- Opening the phone pauses as the pause sheet does (`usePause`); in a shared flat the sim cannot stop and the world carries on behind, dimmed.
- **Rest:** the phone takes the dismiss hold, and taking it already calls `restInput('overlay')` in `apps/client/src/input/lifecycle.ts` (controls lane, on `t22-controls`). Screens of the shell that open over the game use the same module's `holdInput(): () => void`, as the HUD's choice sheet does. Nobody dispatches a fake `blur`.
- While `usePlacesOpen()` is true the HUD hides the joystick, the action tray and object prompts and takes no gameplay input.

## Size and layers

- **Height:** the sheet's top edge is at `max(12dvh, safe-top + 60px)`, never a fixed share of the screen, so it cannot cover the status row on a small notched phone.
- **The top status row stays visible above the sheet on a phone held upright, dimmed** under the scrim.
- Sideways and wide: a side sheet, as the kit's `Sheet` rule.
- Above the HUD; below toasts and the earned moment.

## Closing

The close key, the scrim, Escape, the back gesture from the home screen, or a drag down on the header (upright). **Pressing the phone key again closes it because the scrim lies over the dimmed row and takes the tap**; the key is not lifted above the scrim. A place can close the phone by sending the player into the world ("Go" on the map calls `closePlaces()`).

On close: the dismiss hold is released, the game un-pauses only if the phone was what paused it, and focus returns.

## Focus

- On open, focus goes to the first place tile; arrows walk the tiles, Tab reaches the gear and Nosy. A controller's shoulder buttons move between places once inside one.
- Focus is trapped in the phone while it is open.
- On close, focus returns to what opened it. **The phone key stays a real, mounted `button`** for that; if the opener is gone, focus goes to the game canvas.

## Routes

Each place is a route (`#/flat`, `#/me`, `#/city`, `#/wallet`, `#/mates`): a reload or a shared link lands on it. Old routes redirect to the place that took their content (`#/jar` to `#/wallet`, `#/den` and `#/profile` to `#/me`, and so on); the table lives in `places/`. Nothing a saved link or the back gesture opens goes dead, and whoever replaces a screen deletes the old one in the same change.

## Order of building

First open to first night (with the rebuilt character creation), then Wallet (commerce owns its content and wiring, the design lane its shell), then the rest. Each journey is shown at 390x844 and 844x390 before the next starts.
