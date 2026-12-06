# ROLES_AND_PERMISSIONS — the seven roles and what each may do

Written 2026-12-05 by Agent A11. **Design only. Gate 1 first** — see
`README.md` in this folder.

The founder's rule: _every administrative change should have permissions, audit
history and approval controls._ This file is the permissions half. It is also
the file the other admin documents defer to: where any of them describes who may
do something, the matrix here is the authority.

---

## 1. The seven roles

| Role                  | Short | Scope                             | Headcount we expect          |
| --------------------- | ----- | --------------------------------- | ---------------------------- |
| Super Admin           | SA    | Everything                        | 2 to 3                       |
| World Administrator   | WA    | All countries, global systems     | 1 to 3                       |
| Country Administrator | CA    | Assigned countries only           | 1 per active region, growing |
| Content Manager       | CM    | All countries, assets and strings | 1 to 4                       |
| Economy Administrator | EA    | All countries, money              | 1 to 2                       |
| Community Moderator   | MOD   | All countries, players            | 2 or more, in shifts         |
| Events Manager        | EM    | All countries, calendar           | 1 to 2                       |

A person holds one role. Where someone genuinely needs two, they get two
accounts, because an audit entry must say which hat was worn. Temporary
elevation exists for incidents: a Super Admin may grant a capability to a named
account for a named reason with a maximum expiry of twenty-four hours, and the
grant, its use and its expiry are all audited.

---

## 2. The capability matrix

Capabilities down, roles across. Read the symbols as:

- **Y** — may do it, within the role's scope.
- **S** — may do it, but only for the countries assigned to that account.
- **P** — may propose it only: creates a draft and submits it, cannot approve or
  publish it.
- **R** — read only.
- **2** — may do it, but the action requires a second approver who is not the
  author (see section 3).
- **-** — may not do it, and the control is server-side.

### Content and world

| Capability                       | SA  | WA  | CA  | CM  | EA  | MOD | EM  |
| -------------------------------- | --- | --- | --- | --- | --- | --- | --- |
| View global overview             | Y   | Y   | S   | Y   | Y   | Y   | Y   |
| Create or retire a country       | 2   | 2   | -   | -   | -   | -   | -   |
| Edit a country pack draft        | Y   | Y   | S   | Y   | -   | -   | -   |
| Submit a change set for review   | Y   | Y   | S   | Y   | Y   | Y   | Y   |
| Approve a content change set     | Y   | Y   | -   | -   | -   | -   | -   |
| Publish an approved change set   | Y   | Y   | -   | -   | -   | -   | -   |
| Roll back a published change set | 2   | 2   | -   | -   | -   | -   | -   |
| Edit city and neighbourhood data | Y   | Y   | S   | P   | -   | -   | -   |
| Edit world map configuration     | Y   | Y   | -   | P   | -   | -   | -   |
| Edit culture content             | Y   | Y   | S   | Y   | -   | -   | -   |
| Upload assets                    | Y   | Y   | S   | Y   | -   | -   | -   |
| Publish an asset bundle          | Y   | Y   | -   | P   | -   | -   | -   |
| Edit localisation strings        | Y   | Y   | S   | Y   | -   | -   | -   |
| Approve a language for release   | Y   | Y   | -   | P   | -   | -   | -   |

### Systems configuration

| Capability                             | SA  | WA  | CA  | CM  | EA  | MOD | EM  |
| -------------------------------------- | --- | --- | --- | --- | --- | --- | --- |
| Edit travel routes and schedules       | Y   | Y   | P   | -   | P   | -   | -   |
| Edit cabin pricing and fees            | 2   | 2   | -   | -   | 2   | -   | -   |
| Suspend a travel route                 | Y   | Y   | P   | -   | -   | -   | -   |
| Edit airport stage configuration       | Y   | Y   | S   | P   | -   | -   | -   |
| Edit embassy and visa configuration    | 2   | 2   | P   | -   | -   | -   | -   |
| Edit job catalogue                     | Y   | Y   | S   | P   | P   | -   | -   |
| Edit housing catalogue                 | Y   | Y   | S   | P   | P   | -   | -   |
| Edit leaderboard configuration         | Y   | Y   | -   | -   | -   | -   | -   |
| Start or end a leaderboard season      | 2   | 2   | -   | -   | -   | -   | -   |
| Edit invitation quotas and abuse rules | Y   | Y   | -   | -   | -   | P   | -   |

### Economy

| Capability                          | SA  | WA  | CA  | CM  | EA  | MOD | EM  |
| ----------------------------------- | --- | --- | --- | --- | --- | --- | --- |
| View economy dashboard              | Y   | Y   | S   | R   | Y   | R   | R   |
| Edit prices, wages, rents and bills | 2   | P   | P   | -   | 2   | -   | -   |
| Edit cost-of-living multipliers     | 2   | P   | P   | -   | 2   | -   | -   |
| Grant currency to one player        | 2   | -   | -   | -   | 2   | -   | -   |
| Grant currency to a cohort          | 2   | 2   | -   | -   | 2   | -   | -   |
| Claw back currency                  | 2   | 2   | -   | -   | 2   | -   | -   |
| Emergency price freeze              | Y   | Y   | -   | -   | Y   | -   | -   |

### Players and safety

| Capability                          | SA  | WA  | CA  | CM  | EA  | MOD | EM  |
| ----------------------------------- | --- | --- | --- | --- | --- | --- | --- |
| Look up a player account (redacted) | Y   | Y   | S   | -   | Y   | Y   | -   |
| View a player's full record         | Y   | Y   | -   | -   | -   | Y   | -   |
| Reset a display name                | Y   | Y   | -   | -   | -   | Y   | -   |
| Suspend an account, time-bounded    | Y   | Y   | -   | -   | -   | Y   | -   |
| Ban an account permanently          | 2   | P   | -   | -   | -   | P   | -   |
| Restore lost items or progress      | Y   | Y   | -   | -   | 2   | P   | -   |
| Remove a leaderboard entry          | Y   | Y   | -   | -   | -   | Y   | -   |
| Handle a moderation report          | Y   | Y   | -   | -   | -   | Y   | -   |
| Decide an appeal                    | Y   | Y   | -   | -   | -   | -   | -   |
| Export a player's data on request   | 2   | -   | -   | -   | -   | -   | -   |
| Erase a player's data on request    | 2   | -   | -   | -   | -   | -   | -   |

### Events

| Capability                        | SA  | WA  | CA  | CM  | EA  | MOD | EM  |
| --------------------------------- | --- | --- | --- | --- | --- | --- | --- |
| Author an event                   | Y   | Y   | P   | P   | -   | Y   | Y   |
| Attach rewards to an event        | 2   | 2   | -   | -   | 2   | -   | 2   |
| Schedule an event                 | Y   | Y   | P   | -   | -   | -   | Y   |
| Start, pause or stop a live event | Y   | Y   | -   | -   | -   | -   | Y   |

### Platform

| Capability                              | SA  | WA  | CA  | CM  | EA  | MOD | EM  |
| --------------------------------------- | --- | --- | --- | --- | --- | --- | --- |
| View analytics dashboards               | Y   | Y   | S   | Y   | Y   | Y   | Y   |
| Export analytics containing identifiers | 2   | -   | -   | -   | -   | -   | -   |
| Manage administrator accounts           | 2   | -   | -   | -   | -   | -   | -   |
| Grant or revoke a role                  | 2   | -   | -   | -   | -   | -   | -   |
| Grant temporary elevation (max 24h)     | 2   | -   | -   | -   | -   | -   | -   |
| Read the audit log, all actions         | Y   | Y   | S   | R   | R   | R   | R   |
| Read own actions in the audit log       | Y   | Y   | Y   | Y   | Y   | Y   | Y   |
| Export the audit log                    | 2   | -   | -   | -   | -   | -   | -   |
| Edit or delete an audit entry           | -   | -   | -   | -   | -   | -   | -   |
| Toggle a feature flag                   | Y   | Y   | -   | -   | -   | -   | -   |
| Enter maintenance mode                  | 2   | 2   | -   | -   | -   | -   | -   |

The last row of the platform block is the important one. **No role, including
Super Admin, may alter the audit log.** The application has no code path for it
and the database grants no update or delete on the table.

---

## 3. The second-approver rule

A capability marked **2** cannot be completed by one person. The author submits;
a different account holding an approving role for that area approves; only then
does it publish. The approver's identity, the time, and any note they leave are
part of the audit entry.

It applies to exactly this list, and the list is short on purpose — a second
approver on everything becomes a rubber stamp:

1. Anything that creates, destroys or hides a country.
2. Anything that changes money: prices, wages, grants, clawbacks, event rewards,
   cabin pricing.
3. Anything irreversible for a player: permanent ban, data erasure.
4. Anything that changes who can do things: roles, elevations, account creation.
5. Rollbacks, season boundaries, maintenance mode, and embassy configuration.
6. Any export that contains data identifying a player.

Where only one role can approve and the author holds it, the approval falls to
Super Admin. This is why the system requires at least two Super Admins; a
one-person deployment has no second approver and therefore no control.

---

## 4. Scope

A Country Administrator's account carries a list of country codes. Scope is
enforced in three places, and all three are required:

1. **Row-level security** on every scoped table, so a direct query returns
   nothing outside scope.
2. **The capability check** in the mutation middleware, which compares the
   target's country against the account's scope list.
3. **The audit entry**, which records the scope in force at the time, so a later
   widening of someone's scope does not retroactively explain an old action.

Global records — the world map, travel routes between countries, leaderboard
configuration — have no country and are therefore outside every Country
Administrator's scope by construction, not by a rule someone has to remember.

---

## 5. Sessions and accounts

- Staff accounts are individual. No shared logins, no role accounts, no service
  account that a person signs in as.
- Second factor is mandatory for every role. There is no exception for
  read-only roles, because read-only roles can see player data.
- Sessions expire after eight hours of inactivity, and any **2** action
  re-prompts for the second factor regardless of session age.
- An account with no sign-in for ninety days is suspended automatically and
  needs a Super Admin to restore it.
- Leaving the team revokes the account; it is never reused or renamed.

---

## 6. What a new role would have to justify

The seven roles are the founder's. Adding an eighth needs a written reason in
this file, a dated line in `docs/DECISIONS.md`, and a column in the matrix above
filled in completely — no role is defined by what it is called, only by what it
may do.
