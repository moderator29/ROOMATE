# ECONOMY_CONTROL — prices, wages and the money supply

Written 2026-12-05 by Agent A11. **Design only. Gate 1 first** — see
`README.md` in this folder.

ROOMATE has one invented currency, the **Coin**, internal code `RMC`, stored as
an integer in minor units and never written with a real currency symbol. That
is settled in `docs/DECISIONS.md` and this file does not reopen it. A country's
cost of living is a multiplier on Coin prices, not a second currency.

Economy control is the area where a single careless edit does the most damage,
because an inflated economy cannot be rolled back — the Coins are already in
players' hands. Every money action therefore carries a second approver.

---

## 1. What the panel controls

| Table           | Contents                                                    | Who proposes               | Who approves     |
| --------------- | ----------------------------------------------------------- | -------------------------- | ---------------- |
| Prices          | Items, food, furniture, clothing, transport, airport retail | EA, CA for local overrides | EA plus WA or SA |
| Wages           | Pay bands per job, per level, per country                   | EA, CA proposes            | EA plus WA or SA |
| Rents and bills | Per property type, per city, plus utilities                 | EA, CA proposes            | EA plus WA or SA |
| Travel          | Cabin class prices, fees, refund rules                      | EA, WA                     | EA plus WA or SA |
| Cost of living  | One multiplier per country, one per city                    | EA                         | EA plus WA or SA |
| Rewards         | Quest, event and achievement payouts                        | EM proposes                | EA plus WA or SA |
| Sinks           | Repairs, fines, taxes, consumables, decay                   | EA                         | EA plus WA or SA |
| Grants          | Currency created for a player or a cohort                   | EA or SA                   | A second SA      |
| Clawbacks       | Currency removed after an exploit                           | EA or SA                   | A second SA      |

Tuning numbers live in `packages/content`, per `CLAUDE.md` section 8. The panel
is a front end onto those values; it is not a second home for them. A published
change set writes a new immutable version of the tuning data, the same way every
other publish works.

---

## 2. Bands, not free text

Every price, wage and rent has a configured **band**: a sensible minimum and
maximum, derived from the tuning model rather than from a feeling. A value
inside its band publishes through the normal flow. A value outside it needs an
explicit override with a written reason, and the override is shown in the diff
in red to the approver.

This single control catches the realistic failure, which is not malice. It is a
tired person typing 50000 where they meant 5000 at the end of a long day, and
nobody noticing until the weekend.

---

## 3. The economy dashboard

The read-only half, and the half that is worth building before the editing half.

| Signal                                                   | Why it is there                                                                                                           |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Coins created and destroyed per day, by source           | The faucets and sinks, side by side. If creation outruns destruction for a week, something is wrong                       |
| Median and 90th-percentile balance, by level and country | A median that climbs while the 90th stays flat is fine; both climbing together is inflation                               |
| Time to afford the standard basket                       | One rent, one week of food, one mid-tier furniture item. The clearest single number of whether the game is getting easier |
| Top earning activities                                   | Where an exploit shows up first                                                                                           |
| Transfer volume between players                          | The other place an exploit shows up                                                                                       |
| Per-country deviation from the model                     | Whether a cost-of-living multiplier is doing what it was meant to                                                         |

Alerts fire automatically on a sustained faucet-to-sink ratio outside its range,
on an activity whose earnings jump beyond a threshold, and on a transfer pattern
that looks like farming. An alert raises an incident; it does not change
anything by itself.

---

## 4. Grants and clawbacks

A grant creates Coins from nothing. It is the single most dangerous action in
the platform, and it is also unavoidable — a bug will eat somebody's rent money
and they will deserve it back.

Rules, all structural:

1. **Two people, always.** An Economy Administrator or Super Admin proposes; a
   second Super Admin approves. No exception, no emergency path.
2. **A reason, always**, in free text, recorded and shown to the recipient.
3. **A cap per action**, configured, above which the grant needs a third
   approver.
4. **A daily total per administrator**, configured, beyond which the account is
   blocked until the next day.
5. **A cohort grant names its cohort by query**, and the query and its row count
   are part of the change set, so the approver knows whether they are approving
   fifty recipients or fifty thousand.
6. **Grants show on the dashboard as a faucet**, beside quest rewards and
   wages. They are never invisible.

A clawback removes Coins after an exploit. It follows the same rules, plus one:
the player is told what was removed and why, and may appeal, because a clawback
against an innocent player is indistinguishable from theft from where they are
sitting.

---

## 5. The emergency controls

Three switches one authorised person may throw alone, because each one stops
damage rather than causing it:

- **Price freeze.** Pins all prices at their current values. Nothing can be
  edited until it is lifted.
- **Disable an earning activity.** Turns off the job, event or mini-game that is
  paying out wrongly.
- **Suspend transfers.** Stops player-to-player currency movement.

Each writes a top-severity audit entry and opens an incident that must be closed
with a written account. Lifting any of them goes through the normal two-person
flow. None of them creates, removes or moves anybody's Coins.

---

## 6. What cannot be undone, and so needs the care

A rollback moves a pointer back to the previous tuning version. It does not
recover:

- Coins already earned at the wrong wage.
- Items already bought at the wrong price.
- Rewards already paid by an event.
- The expectations of players who got used to the wrong number for a week.

Each of those needs a deliberate compensating change set, and the last one is
a design problem rather than an administrative one. This is the reason the band
check, the second approver and the dashboard alerts exist: in an economy, the
cheap controls are the ones that run before the publish.

---

## 7. Monetisation

Real-money purchases are not in scope for any gate currently planned, and
nothing in this document assumes them. When they arrive they bring payment
records, refunds, chargebacks, tax and consumer-protection obligations, and
they bring them to a game played by minors. That is a separate design with a
separate approval chain, and it does not get bolted onto this one.
