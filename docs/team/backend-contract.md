# Backend contract: holds

From lane `backend` (branch `t22-backend`), 22 December 2026. For `motion` and anyone who draws another player. The schema is the truth: `packages/shared/src/holds.ts`. The purse has its own page, `docs/team/purse-contract.md`. This page is the readable version. Ask the lead before changing either file.

Status words used below. **Built**: in the branch with tests. **Shape fixed**: the wire shape will not change, the server side is being built now. **Next**: agreed, not started.

---

## 1. Holding a shared thing (built)

A seat, a bed, a cooker or a till is held by one player at a time. The client asks; the server decides; everybody reads the answer from the room state.

### What the client sends

| Message   | Payload                                | When                                                                                  |
| --------- | -------------------------------------- | ------------------------------------------------------------------------------------- |
| `claim`   | `{ requestId, objectId, verb, seat? }` | The player picks the action. Again on arrival. Again every 15 s while still using it. |
| `release` | `{ objectId? }`                        | The action ends or is interrupted. With no `objectId`, everything this player holds.  |

- `verb` is any interaction verb (`sit`, `nap`, `sleep`, `cook`, `use` and the rest of `INTERACT_VERBS`).
- **The server picks the seat and returns it in `claimResult`. The client takes the seat from the answer.** `freeSeat` on the client is only for predicting and for choosing what to ask for; never seat a raccoon from it.
- `seat` in the request is a wish, read only in a shared place (street, shop) where the server does not hold the furniture's data. Even there the seat to use is the one in the answer.
- Never send `by`, a position or a capacity. Unknown fields make the whole message invalid.

### What comes back

To the asker only, `claimResult`:

```ts
{ ok: true,  requestId, objectId, seat, phase: 'approach' | 'settled' }
{ ok: false, requestId, objectId, code: 'unknown' | 'not-that' | 'taken' | 'too-far' | 'too-soon', by? }
```

To everybody, in room state, `state.holds` (a map keyed by slot: `chair-1`, or `sofa#0` and `sofa#1` for a shared thing):

```ts
{
  (objectId, seat, by /* session id */, verb, phase);
}
```

To the holder only, when the server lets go for them, `holdEnded`: `{ objectId, seat, why: 'walked-away' | 'not-renewed' | 'never-arrived' | 'dropped' }`.

### The life of a hold

1. **Pick.** Send `claim`. Standing at the thing: `settled` at once. Further off (up to 14 m): `approach`, and the thing is yours for 10 s while you walk. Asking again does not extend those 10 s.
2. **Arrive.** Send `claim` again for the same object. Within 1.9 m of its standing point or its centre it becomes `settled`.
3. **Keep.** Send `claim` again every 15 s (`HOLDS.renewSeconds`). A settled hold lasts 45 s without one. This is how a client that crashed out of its action lets go.
4. **Leave.** Send `release`.

The server also lets go when the holder leaves the room, when they walk more than 3.2 m from the thing, and 15 s after their connection drops. A player who reconnects inside those 15 s still has the seat. All numbers are `HOLDS` in `packages/content/src/net/multiplayer.ts`.

### Rules the action system can rely on

- One hold per player. A granted claim for a second thing releases the first; a refused one keeps it.
- Which seat is free is `reservations.ts` in `packages/sim`, the same rule the flatmates use. A sofa takes two sitters or one sleeper. Nobody sits on a sleeper and nobody naps on a sitter. The sitter may lie down on their own sofa.
- Draw another player's sit or lie from `state.holds`: `by` is the session, `objectId` and `seat` go into `restFrameFor(object, verb's anim, seat)` from `bodies`. `approach` means they are walking to it: do not seat them yet.
- A refused claim must not start the action. `taken` carries `by` so the prompt can say who.
- A hold does not cost the purse and does not prove the action happened. It only says who has the thing.

### Not yet

- The client side: nothing in `apps/client` sends `claim` yet. `motion` owns that call; say if the shape is wrong for the action system before building on it.
- Shared places check one holder per named seat but cannot check distance or seat count, because the server does not hold a place's furniture. Needs a per-place object list from `world`.
- Doors are not held. `bodies` ties a leaf to where bodies are, and positions are already shared, so two clients agree without a message.

---

## 2. The purse

Moved to `docs/team/purse-contract.md`, the one page for money, owned things and clothes.
