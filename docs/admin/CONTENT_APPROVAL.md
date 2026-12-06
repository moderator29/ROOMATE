# CONTENT_APPROVAL — draft, review, approval, publish, rollback

Written 2026-12-05 by Agent A11. **Design only. Gate 1 first** — see
`README.md` in this folder.

This is the single write path for the whole administration platform. Country
packs, city data, culture entries, prices, jobs, housing, airport stages,
embassy rules, events, strings and assets all travel it. There is no second
path and no direct edit of live data, for anyone, including Super Admin.

---

## 1. The change set

The unit of work is a **change set**, not a field. One change set holds every
edit that belongs together — a new city, its housing, its jobs and its strings —
and it is the thing that is reviewed, approved, published and rolled back.

A change set carries:

| Field                 | Notes                                                                                                    |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| Identifier            | Stable, short, quotable in a conversation                                                                |
| Title and description | Written by the author, for a human reviewer                                                              |
| Area                  | Country, economy, events, localisation, assets, systems                                                  |
| Scope                 | The countries it touches, for permission checks                                                          |
| Entries               | The individual record edits, each with before and after                                                  |
| Provenance            | For country-specific values: source, source date, confidence, and researched-fact or gameplay-adaptation |
| State                 | One of the seven below                                                                                   |
| History               | Every transition, who made it, when, and why                                                             |
| Approvals             | Who approved, when, and any note                                                                         |
| Published version     | Set on publish; the thing a rollback points back to                                                      |

A change set that touches money, a country's existence, or a player's
irreversible state needs a second approver. The list is in
`ROLES_AND_PERMISSIONS.md` section 3.

---

## 2. The states

```
                 ┌──────────────── request changes ──────────────┐
                 v                                               │
  [Draft] ──submit──> [In review] ──approve──> [Approved] ──publish──> [Live]
     │                     │                        │                   │
   discard               reject                 withdraw            roll back
     │                     │                        │                   │
     v                     v                        v                   v
 [Discarded]          [Rejected]               [Draft]            [Rolled back]
```

**Draft.** The author edits freely. Nothing is visible to players. Validation
runs continuously and shows what is still missing: a culture entry without a
source, a price outside its sanity band, an asset over budget, a string with no
translation in an enabled language.

**In review.** Submitted, and locked against further editing by the author. A
reviewer sees a field-by-field diff, the provenance of every country-specific
value, and the result of the automated checks. The reviewer approves, rejects
with a reason, or requests changes with a reason — which returns it to Draft
with the comments attached.

**Approved.** Passed review, not yet live. A second approver signs here when the
change set needs one. An approved change set may be scheduled, which is how a
festival goes live at midnight local time without anyone sitting up for it.

**Live.** Published. The published configuration is written as a new immutable
version; the pointer moves; game servers pick it up. Nothing is edited in place.

**Rejected / Discarded / Rolled back.** Terminal, retained, searchable. A
rejected change set is not deleted — the reason it was rejected is often the
most useful thing in the system six months later.

Only a change set in Draft can be edited. Only a change set in Approved can be
published. Only a change set in Live can be rolled back. The transitions above
are the complete set; there is no manual state override.

---

## 3. Who may make each transition

| Transition         | Who                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------ |
| Create draft       | Anyone with an edit capability in that area                                                |
| Submit             | The author, or anyone with the same edit capability                                        |
| Request changes    | An approver for the area                                                                   |
| Reject             | An approver for the area                                                                   |
| Approve            | An approver for the area, who is not the author                                            |
| Second approval    | A different approver again, for the actions listed in `ROLES_AND_PERMISSIONS.md` section 3 |
| Publish            | World Administrator or Super Admin                                                         |
| Schedule a publish | Same as publish; Events Manager for events                                                 |
| Roll back          | World Administrator or Super Admin, with a second approver                                 |
| Discard a draft    | The author, or Super Admin                                                                 |

**An author can never approve their own change set.** Not by holding two roles,
not by a flag, not in an emergency. The emergency path is a different thing —
see section 6.

---

## 4. The automated checks

These run on every submit and block it when they fail. They are the part of
review that should never depend on a tired human.

1. **Schema.** The change validates against the versioned zod schema for its
   area.
2. **Provenance.** Every country-specific value has a source, a source date, a
   confidence grade, and a researched-or-adapted flag. Missing any one of them
   blocks the submit. This is the anti-stereotype guard, and it is a field
   check rather than a reviewer's judgement because a reviewer's judgement does
   not survive the ninetieth country.
3. **Reserved terms.** No real visa category, government body, airline, company
   or official form name appears in player-visible text. The reserved list is
   maintained alongside the embassy configuration.
4. **Economy bands.** Any price, wage or rent outside its configured band needs
   an explicit override with a reason; it is not silently accepted.
5. **Budgets.** An asset bundle that breaks the download budget blocks. The
   budget is the one in `CLAUDE.md` section 9, not a new one.
6. **Licences.** An asset without licence, source URL, author and date blocks,
   per `CLAUDE.md` section 12.
7. **Localisation.** A new player-visible string blocks a publish to a language
   where it is untranslated — the fallback is the source language, and the
   report says how many strings are falling back.
8. **References.** Nothing published may point at a record that does not exist
   or is itself unpublished.

---

## 5. Publishing and rollback

A publish writes a **new immutable version** of the affected configuration to
storage and moves a pointer. Game servers read the pointer at session start and
on a signal; a session already in progress finishes on the version it started
with, so nobody's flight lands in a country that changed mid-air.

A rollback moves the pointer to the previous version. It is one action, it takes
effect in seconds, and it needs a second approver — not because rolling back is
dangerous, but because rolling back the wrong thing is.

Three things a rollback cannot undo, and the panel says so before it is
confirmed:

- Currency already spent by players under the new prices.
- Items already granted by a live event.
- A player's own actions taken in a city that has since been closed.

Those need a compensating change set, authored deliberately. Pretending a
pointer move fixes them is how an economy gets quietly broken.

---

## 6. The emergency path

Some things cannot wait for a reviewer: an event handing out a hundred times
the intended reward, a route crashing every session, an offensive string that
reached production.

The emergency path is **not** an approval bypass. It is a small set of
pre-approved, reversible switches that one authorised person may throw alone:

- Stop a live event.
- Suspend a travel route.
- Freeze prices at their current values.
- Disable a feature flag.
- Enter maintenance mode (this one still needs two people).

Each switch turns something **off**. None of them changes content, grants
anything, or touches a player's account. Each writes an audit entry at the
highest severity and raises an incident that must be closed with a written
account of what happened. Turning something back on goes through the normal
path.

Anything that is not on that list waits for a second person, however urgent it
feels at the time.

---

## 7. What the audit entry records

Every transition writes one entry, in the same database transaction as the
change itself. If the audit write fails, the transition fails.

| Field                             | Why                                                            |
| --------------------------------- | -------------------------------------------------------------- |
| Actor, role and scope at the time | A later change of role must not rewrite history                |
| Action and change set identifier  | What happened, to what                                         |
| Timestamp, server-side            | Not the client's clock                                         |
| Before and after values           | The whole point                                                |
| Reason                            | Required on reject, rollback, override, grant, ban and erasure |
| Approval chain                    | Who approved, when, with what note                             |
| Request origin                    | Address and session, for incident review                       |
| Hash of the previous entry        | Makes deletion at the database level detectable                |

Nobody may edit or delete an entry. There is no code path and no grant. A
request to remove personal data from the audit log is handled by tombstoning the
player identifier, which leaves the chain intact and the action still visible.
