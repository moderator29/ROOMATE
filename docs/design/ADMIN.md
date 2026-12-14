# Admin and player support

Owner: Lane 6. Sources: the founder's master directive of 14 December, §19
(`docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md`), and the
help and admin sections of
`docs/refs/chat-prompts/2026-12-14-frontend-transformation-camera-world-map.md`.

His rules, in short:

- Every submission enters a real support workflow, with a status, an owner and a reply.
- Permissions are checked on the server, not just by hiding buttons.
- Sensitive actions are logged: who did it, when, and what changed.
- No moderator gets full administrator access.
- No fake admin buttons and no decorative statistics.

## 1. What is built and tested

Migration: `supabase/migrations/20261214170000_roomate_support_and_staff.sql`.
Tests: `tools/db/support.test.sql`, run by `tools/db/test.sh` against a real Postgres 16
with every migration applied, and in CI as the "Database rules" job. The tests play
two players and one person in each staff role, run the full journey, and check every
refusal.

It has **not** been applied to the hosted Supabase project. That is the founder's
call (`CLAUDE.md` §0: nothing irreversible on his accounts without his word).

### Tables

| Table                   | What it holds                                                               | Who reads it                                                | Who writes it                                                                              |
| ----------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `support_tickets`       | kind, summary, detail, safe context, status, timestamps                     | the player who sent it; staff whose role works on that kind | `submit_support_ticket`, `staff_set_ticket_status` only                                    |
| `support_ticket_events` | the public history of a ticket: opened, status changes with a note, replies | whoever can read the ticket                                 | the same two functions                                                                     |
| `staff_members`         | user, one role, who granted it, when                                        | a staff member reads their own row; administrators read all | `staff_grant_role`, `staff_revoke_role`                                                    |
| `staff_audit_log`       | actor, the actor's role, action, target, before, after, time                | administrators and above                                    | internal `staff_audit` only. Append only: nobody can edit or delete a line through the API |

No table has an insert, update or delete policy. Every write goes through a
`security definer` function with an empty `search_path`, and execute is granted only to
`authenticated`.

### Ticket kinds and statuses

- Kinds: `bug`, `interaction`, `visual`, `question`, `feedback`, `behaviour` (a report
  about another player), `assistance`.
- Statuses: `open`, `in_review`, `waiting_on_player`, `resolved`, `closed`.
- Limits:
  - the summary is 3 to 120 characters, and the detail at most 2,000;
  - the context is a JSON object of at most 4 KB;
  - a note is at most 1,000 characters;
  - flood guard: five tickets per player per hour.

### Roles and boundaries

| Permission                                                        | Community manager | Support | Moderator | Administrator | Super administrator |
| ----------------------------------------------------------------- | ----------------- | ------- | --------- | ------------- | ------------------- |
| Read and answer questions and feedback                            | yes               | yes     | yes       | yes           | yes                 |
| Read and answer bug, interaction, visual and assistance tickets   | no                | yes     | yes       | yes           | yes                 |
| Read and act on reports about another player (`behaviour`)        | no                | no      | yes       | yes           | yes                 |
| Search players (`players.read`, logged)                           | no                | yes     | yes       | yes           | yes                 |
| Economy overview and one player's ledger (`economy.read`, logged) | no                | no      | no        | yes           | yes                 |
| Read the audit log                                                | no                | no      | no        | yes           | yes                 |
| Grant or remove community manager, support or moderator           | no                | no      | no        | yes           | yes                 |
| Grant or remove an administrator or super administrator           | no                | no      | no        | no            | yes                 |

Three functions decide all of this, and every policy and staff function reads them:

- `staff_role_can`: the actions a role may take.
- `staff_role_handles`: which ticket kinds a role works on.
- `staff_role_manages`: which roles a role may hand out or take away.

The last super administrator can be neither removed nor stepped down.

### Staff functions

| Function                                                   | Permission                                                                                | Logged                                |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------- |
| `staff_overview()`                                         | `tickets.read`; counts only the kinds the role works on                                   | no (read of counts)                   |
| `staff_set_ticket_status(ticket, status, note)`            | `tickets.update` and the role works on that kind; a note with no status change is a reply | yes, with the before and after status |
| `staff_find_players(query)`                                | `players.read`; 2 to 40 characters; public profile fields only; 25 results                | yes                                   |
| `staff_economy_overview()`                                 | `economy.read`                                                                            | yes                                   |
| `staff_player_ledger(player)`                              | `economy.read`; the last 100 ledger lines                                                 | yes                                   |
| `staff_grant_role(user, role)` / `staff_revoke_role(user)` | `staff.manage` and `staff_role_manages`                                                   | yes                                   |

### The first super administrator

This cannot be done through the API, on purpose. The project owner runs one statement
in the Supabase SQL editor, with the user id from Authentication, Users:

```sql
insert into public.staff_members (user_id, role)
values ('<the founder''s user id>', 'super_admin');
```

From then on, every grant goes through `staff_grant_role` and is in the audit log.

## 2. The player's side (built 14 December, on Lane 5's design system v2)

Built: `apps/client/src/screens/help/` (route `#help`), data in `lib/support.ts`, state in
`state/help.ts`, context in `support/context.ts`. Entry: Pause, then Help, then "Help and
report". Tests: `lib/support.test.ts`, `state/help.test.ts`, `support/context.test.ts`,
shots in `tests/e2e/lane6-help-admin-shots.spec.ts` (`docs/screens/help/`). Not built yet:
the phone key and the dot on the pause row. Lane 35 owns the visual layer from here.

**Entry point.**

- A Help row in the pause menu, and a Help key in the phone.
- Never a floating button over the game. Opening it pauses nothing in multiplayer.

**Help screen** (a side sheet in landscape, `CLAUDE.md` §3):

1. A choice of what this is about: Report a bug, Ask a question, Send feedback,
   Report a player, Get help.
2. A summary line, and optional detail.
3. **"Include what the game knows"**, ticked by default and shown in full before
   sending:
   - game version and build;
   - device class (phone, tablet or desktop) and the screen size;
   - the current place and room;
   - the last interaction.

   Never included: a balance, a token, a message, or anything typed elsewhere.

4. **Send.** The confirmation appears only after `submit_support_ticket` returns an id.
   - The confirmation reads: "Sent. Ticket 1042. We'll reply here."
   - A failure keeps what was typed, says why in plain words, and offers Try again.
   - The flood guard's refusal reads: "That's five in an hour. Give us a minute to catch up."
5. Offline, or with no account: the screen says the report needs a connection. It never
   pretends to send.

**Your requests.**

- A list of the player's own tickets, each with its status chip and the newest event
  first.
- A staff reply shows under the ticket, and the Help row carries a dot until it is read.

**Screenshot (later).** An optional capture of the canvas, uploaded to a private
storage bucket with a per-user path and RLS. It is not built: it needs the storage
bucket, which is an account change.

## 3. The staff side (built 14 December)

Built: `apps/client/src/screens/admin/`, its own page `/admin.html` outside the game bundle, data in
`lib/staff.ts`. Tabs are drawn from `staff_me()`, the server's own permission list, so
the screen can never offer more than the database allows. Tests: `lib/staff.test.ts`,
`screens/admin/staffRules.test.ts` (who may grant which role, read from the SQL), shots
in `docs/screens/admin/`. The audit log has no actor or action filter yet.

A separate route, `#admin`. It is shown only when the caller has a `staff_members` row,
and every screen still gets refused by the server if the role is wrong.

| Screen            | Data                                                                                               | Actions                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Overview          | `staff_overview()`: tickets by status, open by kind, the oldest open ticket, the number of players | none. Every number on screen is a real count, or the card is not drawn       |
| Queue             | `support_tickets` (RLS filters by role), sorted by status, then age                                | open a ticket                                                                |
| Ticket            | the ticket, its context, and its event history                                                     | change status with a note, or reply; the status change asks for confirmation |
| Players           | `staff_find_players`                                                                               | open the profile (public fields)                                             |
| Economy (admin)   | `staff_economy_overview`, `staff_player_ledger`                                                    | read only                                                                    |
| Staff (admin)     | `staff_members`                                                                                    | grant and remove, with a confirmation that names the person and the role     |
| Audit log (admin) | `staff_audit_log`, newest first, filter by actor and action                                        | read only                                                                    |

**Sensitive actions.** Granting or removing a role, and closing a behaviour report,
need a second tap on a confirmation that says exactly what will happen. Each one lands
in the audit log on the server, whatever the screen does.

## 4. §19 tools: what exists, what each needs

| Tool                                           | State                        | What it needs before it can be real                                                                                                                                                                |
| ---------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Player management                              | search built (DB)            | sanctions table (mute, suspend), appeal flow; each sanction logged and time-limited                                                                                                                |
| Reports, moderation, player safety             | behaviour tickets built (DB) | sanctions as above; block lists already in social (Lane 4)                                                                                                                                         |
| Support tickets, bug reports, feedback         | built (DB)                   | the screens in §2 and §3                                                                                                                                                                           |
| Economy oversight, transactions                | read-only built (DB)         | an adjustment function (super administrator only, reason required, logged) once the server owns balances                                                                                           |
| Content management, game configuration, events | not built                    | a `game_config` table read by the server with versioned rows; events are rows with a start and end                                                                                                 |
| Analytics, sessions, operational monitoring    | not built                    | PostHog and Sentry (stack, later stages) and the Colyseus room list; shown as links and live counts, never invented figures                                                                        |
| Copilot kill switch (Lane 24)                  | built (DB and screen)        | a `copilot_config` row (enabled, model on or off), read by the server before every copilot call; super administrator and administrator only, reason required, logged; off means local answers only |
| Copilot per-player limits view (Lane 24)       | built (DB and screen)        | read-only view of each player's copilot use against the limits in `content/copilot/tuning.ts` (questions a minute, a day), from a server-written usage table; counts only, never the text          |

**Copilot controls, as built.** The schema is Lane 24b's
(`supabase/migrations/20261214190000_roomate_copilot_controls.sql`, tested by
`tools/db/copilot.test.sql`): one `copilot_config` row says whether the model may answer;
`staff_set_copilot_model` (administrator and up, a reason of 3 to 200 letters, logged)
changes it; `copilot_usage` counts each anonymous player's questions per day and is read
through `staff_copilot_usage`, which logs the read. The staff page's Nosy tab
(`screens/admin/CopilotTab.tsx`) is the screen on those functions. An earlier Lane 6
migration with its own switch was withdrawn before it was applied, so there is one.

## 5. Acceptance

- `tools/db/test.sh` passes: the full journey works (report, saved, staff reviews it,
  status changes, the player sees it); every refusal holds; the audit log records each
  change.
- An e2e spec submits a ticket against a local Supabase, sees the confirmation only
  after the insert, and sees the status change made by a staff account.
- At 844x390 the Help sheet and the admin queue fit without scrolling the frame.
  Controls stay within the v2 tokens.
