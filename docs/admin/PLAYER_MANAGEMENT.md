# PLAYER_MANAGEMENT — accounts, support, safety

Written 2026-12-05 by Agent A11. **Design only. Gate 1 first** — see
`README.md` in this folder.

Player management is the area where the cost of getting it wrong falls on a
person rather than on a number. It is therefore the area with the least
discretion: the smallest default view, the shortest list of people who can see a
full record, and a reason field on every action.

ROOMATE is a game about raccoons sharing a flat. Its audience will include
minors. That single fact decides most of what follows.

---

## 1. What an account is

| Element       | Ownership | Notes                                                                   |
| ------------- | --------- | ----------------------------------------------------------------------- |
| Identity      | Personal  | Display name, avatar, created date, country of residence in the fiction |
| Progression   | Personal  | Level, skills, achievements, travel history                             |
| Possessions   | Personal  | Inventory, wardrobe, furniture, property deeds                          |
| Money         | Personal  | Balance in Coins, transaction history                                   |
| Relationships | Shared    | Friendships, invitations, household membership                          |
| Households    | Shared    | The flats a player belongs to, and their shared finances                |

The personal and shared split is the founder's, from `docs/VISION.md` section 4.
It matters here because an administrative action on a shared object affects
people who did not do anything — removing a player from a household changes
somebody else's rent.

---

## 2. The three views

**Redacted view.** The default, available to most roles. Account identifier,
display name, state, level, country, created date, last seen, and whether there
are open reports. No contact details, no transaction detail, no conversation
history.

**Full record.** Super Admin, World Administrator and Community Moderator only.
Adds progression detail, inventory, transactions, session history and prior
moderation actions. Opening it writes an audit entry naming the record, which is
the point: looking is itself an action.

**Evidence view.** Only inside an open moderation report, only for the time
window the report covers, only for the reported interactions. It expires when
the report is closed. There is no general search across players'
conversations, for anyone, including Super Admin, because a tool that can do
that will eventually be used to do that.

---

## 3. Support actions

| Action                         | Who                         | Second approver              | Reason required | Player told                     |
| ------------------------------ | --------------------------- | ---------------------------- | --------------- | ------------------------------- |
| Reset a display name           | MOD, WA, SA                 | No                           | Yes             | Yes                             |
| Restore lost items or progress | MOD proposes, WA or SA acts | Yes, if it involves currency | Yes             | Yes                             |
| Correct a balance after a bug  | EA proposes                 | Yes                          | Yes             | Yes                             |
| Unstick a session or location  | MOD, WA, SA                 | No                           | Yes             | No, unless it changed something |
| Re-send an invitation          | MOD                         | No                           | No              | No                              |
| Merge duplicate accounts       | SA                          | Yes                          | Yes             | Yes                             |

**Restoring and granting are different things.** A restoration puts back what a
bug took; it is evidenced by the transaction log and it is capped at what the
log shows. A grant creates value from nothing, it is an economy action, and it
lives in `ECONOMY_CONTROL.md` with the second-approver rule attached. The panel
does not let one be filed as the other.

---

## 4. Safety actions

| Action                         | Who | Second approver | Appealable | Expiry                               |
| ------------------------------ | --- | --------------- | ---------- | ------------------------------------ |
| Warn                           | MOD | No              | No         | n/a                                  |
| Mute from chat                 | MOD | No              | Yes        | Always time-bounded                  |
| Remove offensive display name  | MOD | No              | Yes        | n/a                                  |
| Remove offensive built content | MOD | No              | Yes        | n/a                                  |
| Remove a leaderboard entry     | MOD | No              | Yes        | n/a                                  |
| Suspend an account             | MOD | No              | Yes        | Always time-bounded, maximum 30 days |
| Suspend hosting or invitations | MOD | No              | Yes        | Time-bounded                         |
| Ban permanently                | SA  | Yes             | Yes        | n/a                                  |

Every action: a reason the player is shown in plain language, an appeal route,
and an audit entry with the evidence attached. A player who is suspended learns
what rule they broke, not merely that they broke one.

An action against an account that holds an administrator role can only be taken
by a Super Admin, and it notifies every other Super Admin. Self-moderation by an
administrator is blocked.

---

## 5. Appeals

1. The player appeals from inside the game, in one tap from the notice.
2. The appeal enters a queue visible to World Administrator and Super Admin —
   **never to the moderator who took the action.**
3. The reviewer sees the original evidence, the reason given, the player's
   history and the appeal text.
4. The outcome is upheld, reduced or overturned, with a reason, and the player
   is told.
5. An overturned action reverses everything it caused, including anything the
   player lost while suspended.

Appeal outcomes are a metric on the moderation dashboard. A moderator whose
actions are overturned often is a training problem, and the dashboard is how
anyone finds out.

---

## 6. Data requests

| Request           | Who may act | Second approver | What happens                                                                         |
| ----------------- | ----------- | --------------- | ------------------------------------------------------------------------------------ |
| Export my data    | SA          | Yes             | A machine-readable file of the account's own data, delivered to the verified contact |
| Delete my account | SA          | Yes             | Identity and contact erased; shared records tombstoned, not deleted                  |
| Correct my data   | SA          | No              | Through the normal support actions                                                   |

Erasure tombstones rather than deletes where other people's records depend on
the row: a household's rent history, an audit entry, another player's friend
list. The identifier is replaced, the relationship stays coherent, and nothing
that identifies the person remains. The audit chain is never broken, because an
audit log with holes in it is not an audit log.

Minors, verification of the requester, and retention periods are legal questions
this document does not answer. They are flagged in `docs/global/16-RISKS.md` and
they need an actual lawyer before the game takes an account from a real person.

---

## 7. What the panel deliberately cannot do

- Read a player's conversations outside an open report.
- Sign in as a player, or control their character.
- Change a player's progression without a record and a reason.
- Delete an audit entry.
- Search across players by contact detail rather than by account.
- Export player data without a second Super Admin approving it.

Each of these is a feature someone will ask for during an incident. Each is
absent by design, and the reason is written here so the answer is already
settled when the question comes under pressure.
