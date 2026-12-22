# The places sheet: contract between the shell and the HUD

Design lane (`t22-design`) owns the sheet, the five places and their routes. The HUD lane (`d21-upright`) owns the one key in play that opens it. This note is the whole agreement; neither side builds until both have read it. Navigation it serves: `docs/design/JOURNEYS.md` section 1 (Flat, Me, City, Wallet, Mates, and one gear).

## What the key calls

One function, exported by the shell from `apps/client/src/places/index.ts`:

```ts
/** Open the places over the game. `at` picks the place to land on. */
export function openPlaces(at?: PlaceId): void;
export function closePlaces(): void;
export type PlaceId = 'flat' | 'me' | 'city' | 'wallet' | 'mates';
/** For the key's own pressed look, and for anything that must stand down while it is up. */
export function usePlacesOpen(): boolean;
```

The HUD draws the key (its place, size, icon and badge are the HUD's) and calls `openPlaces()` with no argument: the sheet lands on the place the player used last, Flat the first time. A HUD element that belongs to a place may deep-link: the coin count calls `openPlaces('wallet')`. The HUD mounts nothing of the sheet and imports nothing else from the shell.

An unread count on the key is read from `usePlacesBadge(): number` (same module). The shell decides what counts; the HUD only draws the number.

## Pause, and what stands down

Opening the sheet is the shell's job, start to finish. On open it:

1. sets `usePause` (`state/pause.ts`) to paused, so the sim holds exactly as it does for the pause sheet. In a shared flat the sim cannot stop (`holdsSim` says so); the sheet still opens and the world carries on behind it, dimmed.
2. takes the dismiss hold (`ui/dismissStack.ts`), so Escape and the phone's back gesture close the sheet and do not leave the screen.
3. releases every held input: the shell calls the input layer's "release all" (the controls lane's lifecycle hold: joystick centred, held keys dropped, any drag ended) before the first frame of the sheet, so a thumb that was steering does not keep steering under it. **Needed from the controls lane:** the name of that call. Until it exists the shell dispatches the same `blur` the window does when it loses focus.

While `usePlacesOpen()` is true the HUD: hides the joystick, the action tray and object prompts; keeps the top status row (hour, coins) because the sheet does not cover it on a wide screen; takes no gameplay input. It does not need to pause anything itself.

## How it looks and where it sits

Built on the kit's `Sheet` rules: a bottom sheet on a phone held upright covering the lower 88% (the game stays visible above it); a side sheet 420 px wide on a phone held sideways, a tablet and a desktop. Daylight ground. The five places are a bar of icon-over-word keys at the foot (upright) or down the sheet's edge (sideways and wide); the gear is top right. Layer: above the HUD, below toasts and the earned moment.

## How it closes

Any of: the sheet's close key, the scrim, Escape, the back gesture, a drag down on its header (upright), or the HUD's key pressed again. A place can also close it by sending the player into the world ("Go" on the map): it calls `closePlaces()` itself.

On close the shell, in this order: releases the dismiss hold, un-pauses only if it was the one that paused (if the player opened the sheet from the pause sheet, the game stays paused), and returns focus.

## Focus

- On open, focus goes to the selected place's key in the bar; Tab then walks the place's content, and the bar is one Tab stop with arrows inside (the kit's `Tabs` contract). A controller's shoulder buttons move between places.
- Focus is trapped in the sheet while it is open.
- On close, focus returns to the element that opened it. The HUD's key must therefore be a real focusable `button` (not a `div`), still in the document when the sheet closes. If the opener is gone, focus goes to the game canvas.

## Routes

Each place is a route (`#/flat`, `#/me`, `#/city`, `#/wallet`, `#/mates`), so a reload or a shared link lands on it; opened over the game they are the sheet's content rather than a full screen. Old routes redirect to the place that took their content (`#/jar` to `#/wallet`, `#/den` and `#/profile` to `#/me`, and so on; the table lives beside the router). Nothing a saved link or the back gesture opens goes dead.

## Not in this contract

What each place contains; the pause sheet (the HUD lane's, which gains one row, "Places", that calls `openPlaces()`); the key's art.

## Open questions for the HUD lane

1. Is the top status row meant to stay visible over the sheet on a phone held upright, or does the sheet cover it?
2. Does the HUD want `usePlacesOpen()` as a hook, or an attribute on the root (`data-places="open"`) it can style against with no React at all? The shell can give both.
