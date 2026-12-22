# The places sheet: a contract between the HUD and the shell

Proposed by the HUD lane, 22 December 2026. Not agreed yet: design answers the open points at the end before either lane builds. The five places are in `JOURNEYS.md`.

## Who owns what

| Part | Owner |
|---|---|
| The key in the HUD: its place, size, badge, and when it hides | HUD (`hud/`) |
| The sheet's store and the hold on the game under it | HUD |
| What is in the sheet: the five places and the gear | Design (shell) |
| Routes, titles, and what back does inside a place | Design (shell) |

## The key

- It is today's phone key, top right beside pause. No new key goes on the screen.
- It calls `usePlaces.getState().open()` and nothing else. It never names a route.
- Messages, Nosy and Notices stay in the phone, reached from the sheet's first row. The phone's other apps leave it, because each one is inside a place.

## The sheet

- One store, `state/places.ts`: `isOpen`, `open()`, `close()`.
- The HUD mounts one component from design in the shared `Sheet`: `<PlacesList onPick={(place) => void} />`. It draws five rows and the gear, and closes nothing itself.
- Held upright it is a bottom sheet at half height; on a wider window, a side sheet.
- Picking a place closes the sheet, then calls `go(route)`. Design supplies the map from place to route.

## The hold

- `Sheet` already registers with `ui/dismissStack.ts`, and `input/lifecycle.ts` rests the stick, keys and gamepad from that. Neither lane adds a hold of its own.
- Solo play pauses its clock while the sheet is open. In a shared flat only this player's controls rest: the room goes on.
- While a choice, a confrontation or a staged scene holds the game, the key is hidden.

## Back and escape

1. Escape, the scrim, the close key and a pull down each close the sheet and return to play, exactly where it was.
2. The phone's own back gesture does the same: opening the sheet adds one history entry.
3. Inside a place opened from play, back at its top level returns to play, never to the Flat place. The router keeps `play` as where it came from.
4. Escape inside a place stays with `state/useEscapeBack.ts`.

## The badge

- One number on the key: unread messages plus unseen notices, from one selector, `useUnread()`, in `state/`. It replaces the sum inside `PhoneKey.tsx`.
- The matching row in the sheet shows its own share. Opening the sheet clears nothing; opening the thing does.
- Places never badge for shops, offers or streaks.

## Open for design

1. Does the gear in the sheet open Settings directly, or the pause sheet?
2. Do Messages, Nosy and Notices stay in the phone, or move into Mates?
3. Which route name does each place get, and does `den` become `me` before or after this ships?
