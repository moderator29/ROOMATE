# Recommendations: the gameplay HUD and the upright phone

What, why, size (S under a day, M one to three days, L more), and where it stands.

| #   | What                                                                                  | Why                                                                           | Size | Status                                     |
| --- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ---- | ------------------------------------------ |
| 1   | One ink material for every key, chip and sheet over the world, with the site's values | The HUD was brown glass over brown rooms, and each hour repainted it          | S    | Built                                      |
| 2   | Keys drawn at 36 and 40 px, pressed at 44                                             | Smaller to the eye, no harder to hit                                          | S    | Built                                      |
| 3   | Gold and glow on the main action only                                                 | One look tells you what to do                                                 | S    | Built                                      |
| 4   | An objective that folds to its name and a progress ring                               | The brief and reward are one tap away and never stand over the room           | S    | Built                                      |
| 5   | The roommate list folds to one chip, and locked rows say why with a lock              | Four stacked chips, half of them dead, looked broken                          | S    | Built                                      |
| 6   | The flame is an outline until today is kept, then filled gold                         | The streak mark means something at a glance                                   | S    | Built                                      |
| 7   | Bottom sheets with a grab handle upright, side sheets sideways                        | The world stays in view and a thumb can close anything                        | M    | Built                                      |
| 8   | Put the keys the player never uses to sleep after a minute, and wake them on a touch  | A quieter screen without hiding anything for good                             | S    | Next                                       |
| 9   | Let the player move and size the stick and the action arc in Settings                 | Hands differ more than phones do                                              | M    | Next                                       |
| 10  | The objective points at its target: a tap on it turns the camera towards the thing    | Nobody should have to guess where the sink is                                 | M    | Next, with `controls`                      |
| 11  | One piece of news at a time: the objective and the rent line take turns               | Two cards could arrive in the same second                                     | M    | Built for those two; invites still to join |
| 12  | A one-hand layout for large phones, with every key inside one thumb's arc             | Many people play standing up                                                  | M    | Next                                       |
| 13  | A first try on a real iPhone and a mid-range Android                                  | Nothing here has been held in a hand; only a device can settle reach and heat | S    | Needs the founder                          |

## The kit, for a thumb on a phone (for the design lane)

| #   | What                                                                             | Why                                                                                                                     | Size |
| --- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---- |
| 14  | `kit/Sheet` should read `--keyboard`                                             | A field in it is covered by the phone's keyboard                                                                        | S    |
| 15  | `kit/Sheet` should close on a flick, not only a 96 px drag                       | A short, quick pull is how phone sheets close                                                                           | S    |
| 16  | `kit/Sheet` should stay on the bottom edge on an upright tablet                  | At 820 px wide it becomes a side sheet and hides the scene                                                              | S    |
| 17  | `IconButton` needs an ink plate for use over the world                           | Its quiet tint has no ground to tint there; `hud.module.css` sets it by role today                                      | S    |
| 18  | `Toast` needs a one-line size, one at a time                                     | At 56 px it stands over the status bar                                                                                  | S    |
| 19  | Take the main key, the joystick, the objective chip and the edge tab from `hud/` | They are built on the kit's tokens and belong in the kit                                                                | M    |
| 20  | `kit/Spinner` and the running bar need to keep turning under reduced motion      | `global.css` stops every animation with `!important`; `ui/Spinner` says otherwise since 22 December, the kit's does not | S    |

## Built on 22 December

| What                                                                                                | Why                                                   |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Two levels: thin still glass for what always stands, a solid lifted plate for what has just changed | The eye goes to the change, not to eight equal plates |
| Tap the gold key for the one thing, hold it for everything it can do                                | Most taps want the first thing                        |
| The Do menu is one column at the thumb's edge                                                       | Five pills of five widths floated over the raccoon    |
| Each need shows its level under its mark                                                            | Three marks in one ink looked alike                   |
| Go shows a turning ring while a journey starts                                                      | A dimmed key looked broken                            |

## Plan: where the day's end shows when playing together (nothing built)

The server will send `dayDone {day, clean, paid, amountMinor}` to each player when the room's day ends.

1. **One place.** The recap card (`screens/parts/DayRecap.tsx`) is already where a day ends. The bonus is one more row in its money band, not a second card.
2. **Paid:** "Clean flat bonus" with the coin mark and the amount, counting up in gold with the rest of what was earned.
3. **Clean but not paid:** no row. The player cannot act on the reason, and a zero reads as a loss.
4. **Not clean:** "The flat was grimy. No bonus." in the quiet ink, because tomorrow can be different.
5. **Late or early.** The message and the card can arrive in either order. Keep the last `dayDone` by its day; the row unfolds if the card is already open. A message for another day is not shown.
6. **The purse moves once.** The amount is already in the server's purse, so the card shows it and never adds it. The "+N" by the purse stays quiet for that change while the card is open.
7. **Paid once.** Today the client adds `PURSE.dayBonus` itself when any day ends (`state/dayRecap.ts`). It has to stop doing that in a flat whose server pays the bonus, before the server's payment is switched on.
8. **Alone, nothing changes.** Offline has no message and the card is as it is today.

Size: S for the row and its two states, once the message is on the client.
