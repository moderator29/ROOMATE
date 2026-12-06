# ADMIN_MASTER_SPEC — the ROOMATE administration platform

Written 2026-12-05 by Agent A11 for EBEN STUDIO. Commissioned by requirement 6
of `docs/global/00-FOUNDER-BRIEF.md`, which lists twenty-two administrative
areas, seven roles, and one rule that governs all of them:

> Every administrative change should have permissions, audit history and
> approval controls.

That sentence is the spine of this document. It is not a policy we remember to
follow; it is a shape the system is built in. Every write in every area goes
through one path — propose, record, approve, publish — and there is no second
path. See `CONTENT_APPROVAL.md` for the workflow and `ROLES_AND_PERMISSIONS.md`
for who may do what.

---

## Status: Gate 1 first

**Nothing in this document is built until the founder approves Gate 1, the
Clean Demo.** The administration platform is, in its entirety, a later gate. In
the expansion's gate plan it is **Gate 8**, the last of the systems gates,
because it administers content and systems that do not exist until Gates 2 to 7
have landed. `docs/global/15-GATE-PLAN.md` owns the gate numbering; if it and
this document disagree, it wins.

There is one exception, and it is deliberately tiny. See "What Gate 1 should do
now" at the end.

---

## 1. What the platform is

A separate, staff-only web application. Not part of the game client, not in the
player bundle, not reachable from a player's device. It does four things:

1. **Authors content** — country packs, cities, items, prices, events, strings.
2. **Operates the live game** — flags, maintenance, incidents, rollbacks.
3. **Supports and polices players** — accounts, reports, appeals, grants.
4. **Explains what happened** — analytics and an audit log nobody can edit.

It is a tool for perhaps five to fifteen people, most of them not engineers.
Its design target is therefore **clarity over density**: a content manager who
opens it once a week must be able to publish a change without asking anyone.

It is also, honestly, a product in its own right. Building it properly is a
multi-month job for one engineer, and that cost belongs in the plan rather than
in a footnote. `docs/production/` carries the estimate.

---

## 2. The twenty-two areas

Each area below gives: what it does, who may use it, what it reads, what it
writes, and its gate. Roles are abbreviated — SA Super Admin, WA World
Administrator, CA Country Administrator, CM Content Manager, EA Economy
Administrator, MOD Community Moderator, EM Events Manager. "Scoped" means a
Country Administrator sees only the countries assigned to them.

### 2.1 Global overview

**Does.** The landing screen. Live player count by country, sessions in
progress, error rate, the content approval queue, open moderation reports, the
last ten audit entries, and any active incident. One screen that answers "is
ROOMATE healthy right now".

**Who.** All roles, read-only. The panel is filtered by scope: a Country
Administrator's overview covers their countries only.

**Reads.** Presence from the game servers, aggregate analytics, approval queue,
moderation queue, audit log, incident flags.
**Writes.** Nothing, except an operator acknowledging an incident.
**Gate.** 8. A cut-down version arrives with the first operations need.

### 2.2 Country management

**Does.** The register of destinations. Create a country, attach its research,
edit its pack, promote it from Listed to In research to Review to Playable,
assign administrators, retire it. Full detail in `COUNTRY_MANAGEMENT.md`.

**Who.** Create and retire: SA, WA. Edit drafts: CA (scoped), CM. Publish: WA,
or SA.
**Reads.** Country packs, research records, asset bundles, playtest results.
**Writes.** Country pack drafts and their provenance records; publication
status; administrator assignments.
**Gate.** 8 for the tool. The pack schema itself is Gate 2 work
(`docs/global/02-COUNTRY-PACK-SCHEMA.md`); until the tool exists, packs are
authored as files in the repository and reviewed in pull requests. That is a
perfectly good first version and it should be said out loud rather than
disguised.

### 2.3 City management

**Does.** Cities and neighbourhoods inside a country: which exist, which are
open, their districts, their housing stock, their transport, their spawn
points, their capacity.

**Who.** CA (scoped, propose), CM (propose), WA (approve and publish), SA.
**Reads.** Country pack city sections, world-area definitions, housing
inventory, player distribution.
**Writes.** City and neighbourhood records; open and closed status; capacity
limits.
**Gate.** 8.

### 2.4 World map management

**Does.** The map the player sees. Which destinations appear, in what order,
their pins and cards, "new" and "coming soon" states, seasonal highlights, and
the routes drawn between them.

**Who.** WA, CM (propose), SA. EM may schedule a temporary highlight.
**Reads.** Country and city status, event schedule, player's own travel
history (for personalisation rules, not for display here).
**Writes.** Map configuration: pin positions, ordering, card copy, visibility
rules.
**Gate.** 8. The map surface itself is Gate 3 or 4.

### 2.5 Travel management

**Does.** The rules of the journey. Routes between countries, journey durations,
cabin classes and their prices, baggage allowances, delay and disruption
probabilities, refund and rebooking rules, and the ability to suspend a route.

**Who.** WA, EA for anything priced, SA. CA may propose for their own country's
routes.
**Reads.** Country pairs, economy tuning, live flight state.
**Writes.** Route table, schedule table, pricing bands, disruption weights,
route suspension flags.
**Gate.** 8, administering the Gate 4 travel system
(`docs/global/07-TRAVEL-SYSTEM.md`).

### 2.6 Airport management

**Does.** Per-country airport configuration: which stages are present (check-in,
security, immigration, baggage, customs, ground transport), their difficulty and
duration, the retail and dining units inside the terminal, and the terminal's
visual variant.

**Who.** CA (scoped, propose), CM, WA (approve), SA.
**Reads.** Airport stage library, country pack, retail catalogue.
**Writes.** Per-airport stage list and tuning; terminal variant; retail slots.
**Gate.** 8.

### 2.7 Embassy and documentation management

**Does.** The documentation simulation: invented visa categories, their
eligibility rules, required in-fiction documents, processing times, approval and
refusal weights, stay durations, extension rules, appointment capacity.

**Who.** WA and SA only, with a mandatory second approver. CA may propose.
**Reads.** Country pack, player travel history, invitation records.
**Writes.** Visa category definitions, eligibility rules, processing tuning.
**Gate.** 8, administering the Gate 5 system
(`docs/global/08-EMBASSY-AND-IMMIGRATION.md`).

**This is the most sensitive area in the platform.** A visa simulation can be
mistaken for advice about real immigration. Two controls are structural, not
advisory: no real visa category name, government body, form or processing time
may be entered — the field validation rejects a value that matches the reserved
list — and every published change carries the standing in-fiction disclaimer.
The second approver exists for this reason alone.

### 2.8 Economy control

**Does.** Prices, wages, rents, bills, taxes, sinks and faucets, per-country
cost-of-living multipliers, currency grants and clawbacks, and the economy
dashboard that shows whether the currency is inflating. Full detail in
`ECONOMY_CONTROL.md`.

**Who.** EA proposes and operates; WA or SA second-approves anything that moves
money for more than one player. Nobody, including SA, may grant currency to a
single account without a recorded reason and a second approver.
**Reads.** Price tables, wage tables, transaction aggregates, player balances.
**Writes.** Tuning tables; grant and clawback records; emergency price freezes.
**Gate.** 8. A read-only economy dashboard is worth having earlier, at Gate 7.

### 2.9 Culture management

**Does.** Per-country cultural content: food, clothing, festivals, greetings,
music, décor, etiquette, social customs. Each entry carries its provenance
record — source, source date, confidence, and whether it is a researched fact
or a gameplay adaptation.

**Who.** CM authors; CA (scoped) proposes and reviews; WA publishes.
**Reads.** Research records, country pack culture sections, asset library.
**Writes.** Culture entries and their provenance.
**Gate.** 8.

An entry without a source cannot be submitted for review. The schema enforces
it. This is the only reliable defence against a stereotype entering the game as
a fact, and it has to be a field, not a habit — see
`docs/global/03-RESEARCH-PROTOCOL.md`.

### 2.10 Jobs management

**Does.** The employment catalogue per country: job types, requirements, shift
structures, pay bands, promotion ladders, availability by city, and the
mini-games each job uses.

**Who.** CA (scoped, propose), CM, EA for pay bands, WA publishes.
**Reads.** Job definitions, economy tuning, city data.
**Writes.** Job catalogue entries, availability, pay bands (via Economy).
**Gate.** 8.

### 2.11 Housing management

**Does.** Properties: apartment and house types per city, rent bands, purchase
prices where progression allows, furnishing catalogues, capacity, and which
properties are open for new tenancies.

**Who.** CA (scoped, propose), CM, EA for prices, WA publishes.
**Reads.** Property catalogue, city data, occupancy, economy tuning.
**Writes.** Property definitions, availability, rent and price bands.
**Gate.** 8.

### 2.12 Events management

**Does.** The calendar. Global events, per-country festivals, seasonal
competitions, limited-time content, their start and end times, their rewards,
their eligibility, and the ability to stop one that is going wrong.

**Who.** EM authors and schedules; WA or SA approves anything with a reward
attached; CA proposes country events; SA.
**Reads.** Event catalogue, calendar, reward tables, participation analytics.
**Writes.** Event definitions and schedule; live start, pause and stop.
**Gate.** 8. An events tool is one of the three most valuable things here
because events are how a live game keeps people coming back, and a scheduled
event that cannot be stopped is an incident waiting to happen.

### 2.13 Leaderboard management

**Does.** The eleven ranking boards: configuration, season boundaries, reward
tiers, recalculation, and the removal of entries found to be cheated.

**Who.** WA configures; MOD removes a cheated entry with a reason; SA.
**Reads.** Ranking data, anti-cheat flags, season state.
**Writes.** Board configuration; season start and end; entry removals and
corrections.
**Gate.** 8, administering the Gate 7 system.

A removal is a moderation action, not an edit: it is visible to the player, it
is appealable, and it is in the audit log with the evidence attached.

### 2.14 Player management

**Does.** Accounts, progression, inventory, travel history, support actions,
and the handling of data requests. Full detail in `PLAYER_MANAGEMENT.md`.

**Who.** MOD for support and safety actions; SA for account deletion and data
export; EA for balance corrections with a second approver; everyone else
read-only and, for most roles, on a redacted view.
**Reads.** Account records, progression, transactions, session history, reports.
**Writes.** Account state (active, suspended, banned), display name resets,
restoration of lost items, data exports and erasures.
**Gate.** 8. A minimal support view — look up an account, see its state, suspend
it — is needed as soon as the game is open to the public, which is earlier.

### 2.15 Invitation management

**Does.** The international invitation system: invitation quotas, abuse
thresholds, expiry rules, host eligibility, and the review of invitations
reported as spam or harassment.

**Who.** MOD reviews reports; WA configures; SA.
**Reads.** Invitation records, relationship graph, report queue.
**Writes.** Quota and expiry configuration; invitation revocations; host
eligibility suspensions.
**Gate.** 8, administering the Gate 6 system.

### 2.16 Localisation management

**Does.** Every string in the game: source text, translations, context notes,
screenshots, status, and the per-language completion report. Also the in-game
greeting and dialogue packs, which are content rather than interface.

**Who.** CM authors and imports; per-language reviewers approve; WA publishes.
**Reads.** String catalogue, translation memory, usage locations.
**Writes.** Strings and translations; language enable and disable.
**Gate.** 8. The string catalogue and the key discipline are Gate 2 work; doing
them late is a rewrite of every screen, so Gate 1 should already route its
copy through keys. See `docs/global/01-ARCHITECTURE.md` section 4.3.

### 2.17 Content management

**Does.** The asset library: models, textures, animations, audio, icons and
images. Upload, version, tag, licence record, budget check, and the binding of
an asset to the content that uses it.

**Who.** CM uploads and tags; WA publishes a bundle; SA.
**Reads.** Asset library, usage map, size budgets, `ASSETS.csv` licence records.
**Writes.** Assets and versions; bundle composition; licence metadata.
**Gate.** 8.

Two rules carry over from `CLAUDE.md` section 12 and are enforced here: an
asset without a recorded licence, source URL, author and date cannot be
published, and a bundle that breaks the download budget is blocked rather than
warned about.

### 2.18 Analytics

**Does.** Country popularity, retention, session length, funnel completion for
onboarding and travel, economy health, event participation, crash and error
rates, and device and performance distribution.

**Who.** All roles see the aggregate dashboards for their scope. Export of
anything that could identify a player: SA only.
**Reads.** Event streams and aggregates.
**Writes.** Saved queries and dashboards only.
**Gate.** 8. Basic aggregate analytics is Gate 7; the decision to collect an
event has to be made before the event exists, so the event taxonomy is designed
early even though the dashboards come late.

ROOMATE will have players who are minors. Analytics is designed to answer
product questions from aggregates, not to profile individuals, and the retention
period for raw event data is bounded. `docs/technical/` carries the detail.

### 2.19 Permissions

**Does.** Administrator accounts, role assignment, country scoping, temporary
elevation with an expiry, and the review of who can do what. Full detail in
`ROLES_AND_PERMISSIONS.md`.

**Who.** SA only. A Super Admin cannot grant themselves a capability without a
second Super Admin approving it, and the system requires at least two.
**Reads.** Admin accounts, roles, scopes, sessions.
**Writes.** Accounts, role grants, scopes, elevations, revocations.
**Gate.** 8, and it is the first thing built inside that gate, because every
other area depends on it.

### 2.20 Audit logs

**Does.** An append-only record of every administrative action: who, what, when,
from where, the before and after values, the approval chain, and the reason
given. Searchable, filterable, exportable.

**Who.** Everyone reads their own actions. WA and SA read everything. Nobody
writes, edits or deletes — including Super Admin. Export: SA.
**Reads.** Itself.
**Writes.** Automatically, by every other area. There is no manual entry.
**Gate.** 8, and it is built second, immediately after permissions. An audit log
added later is not an audit log; it is a log that starts when someone
remembered.

### 2.21 Moderation

**Does.** The report queue: player reports of harassment, cheating, offensive
names, offensive built content and spam invitations. Triage, evidence, action,
notification, appeal.

**Who.** MOD operates; WA and SA review appeals and handle anything involving
another administrator; SA for permanent bans.
**Reads.** Reports, chat and interaction logs for the reported window, player
history, prior actions.
**Writes.** Moderation actions and their reasons; appeal outcomes; notifications
to the player.
**Gate.** 8, with a minimal queue needed as soon as the game is public.

A moderator sees the evidence for the report they are handling, not a general
window onto any player's conversations. Access is per-report, time-bounded and
logged.

### 2.22 Content approvals

**Does.** The queue that every other area feeds: what is waiting, who it is
waiting on, how long it has waited, what changed, and the approve, reject and
request-changes actions. Full detail in `CONTENT_APPROVAL.md`.

**Who.** Approvers by area, per `ROLES_AND_PERMISSIONS.md`.
**Reads.** Every pending change set in the system.
**Writes.** Approval decisions; publication; rollback.
**Gate.** 8, built third, after permissions and audit.

---

## 3. The three structural controls

Requirement 6 asks for permissions, audit history and approval controls on every
administrative change. Making that real means a single write path.

**One change set.** No area writes directly to live data. An administrator edits
a draft; related edits group into a change set; the change set is submitted,
reviewed, approved and published as a unit. A change set is the only thing that
can become live, and it is also the only thing that can be rolled back.

**One permission check.** Capability, scope and area are checked server-side on
every request, from one table, by one middleware. A client that hides a button
is a courtesy, never a control.

**One audit record.** Written by the same code path that performs the write, in
the same database transaction. If the audit write fails, the change fails. The
table is append-only, with no update or delete grant for any application role,
and its rows are hash-chained so that a deletion at the database level is
detectable.

Two further rules apply to the dangerous actions, listed in
`ROLES_AND_PERMISSIONS.md`: a **second approver** who is not the author, and a
**reason** that is a required free-text field and is shown to anyone affected.

---

## 4. The seven roles, in one paragraph each

**Super Admin.** Everything, including administrator accounts, permanent bans,
data erasure and audit export. Deliberately rare: two or three people. Cannot
act alone on anything irreversible.

**World Administrator.** The global systems — world map, travel, embassy
configuration, leaderboards, cross-country events — and the final approver for
most content. Cannot manage administrator accounts and cannot grant currency.

**Country Administrator.** One or more assigned countries. Proposes everything
inside them: cities, culture, jobs, housing, airports, local events. Approves
nothing outside their own scope, publishes nothing on their own.

**Content Manager.** Models, textures, animations, audio, icons, strings and
translations, across all countries. Authors and uploads; publishes only with a
World Administrator's approval.

**Economy Administrator.** Prices, wages, rents, sinks, faucets and currency
operations. The only role that may propose a currency grant; never the only
person who approves one.

**Community Moderator.** Reports, appeals, suspensions, name resets, leaderboard
entry removals, invitation abuse. No access to content, economy or
configuration, and no permanent bans.

**Events Manager.** The calendar: authoring, scheduling, starting, pausing and
stopping events. Rewards need a second approver because rewards are money.

The full matrix — twenty-eight capabilities against seven roles — is in
`ROLES_AND_PERMISSIONS.md`.

---

## 5. The stack

The repository already uses Supabase and Vercel. Nothing here invents a new one.

| Layer                   | Choice                                                                                              | Why                                                                                                                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Database                | Supabase Postgres                                                                                   | Already the planned backend (`CLAUDE.md` section 7). Admin tables live in a separate `admin` schema in the same project, so a change set and the game data it touches commit in one transaction. |
| Authentication          | Supabase Auth, email plus mandatory second factor, staff accounts only                              | The game uses anonymous auth; staff accounts are a different provider configuration in the same project. No shared credentials, no service-account logins.                                       |
| Authorisation           | Row-level security plus one server-side capability check                                            | RLS is the floor, not the ceiling: scope columns on every admin table, and a capability middleware in front of every mutation.                                                                   |
| Admin web app           | Vite plus React, deployed to Vercel as a separate project on a separate domain                      | Same stack as the client, so there is one toolchain to maintain, but a separate deployment so the admin bundle can never reach a player.                                                         |
| Server actions          | Supabase Edge Functions for mutations and approvals                                                 | Keeps the write path and the audit write in one place. The Colyseus game server stays out of the admin path entirely; it reads published configuration, it never serves the admin panel.         |
| Asset storage           | Supabase Storage, with the existing glTF-Transform pipeline for processing                          | Already the asset toolchain.                                                                                                                                                                     |
| Published configuration | Immutable, versioned JSON written to storage and served through the CDN; game servers pin a version | A publish is a new version plus a pointer move; a rollback is a pointer move back. No live game process is edited in place.                                                                      |
| Analytics               | PostHog, already named in `CLAUDE.md` section 7                                                     | Aggregates only in the panel; raw export restricted.                                                                                                                                             |
| Error tracking          | Sentry, already named                                                                               | Admin project separate from the game project.                                                                                                                                                    |

New dependencies this would add, each needing a dated line in
`docs/DECISIONS.md` at the time, not now: a table and form library for the panel,
and a diff renderer for the review screen. Nothing else. No new database, no new
hosting provider, no new identity provider.

**What this costs, honestly.** The platform as specified is roughly three to
five months of one experienced engineer, with the first month spent entirely on
permissions, audit and the approval workflow before a single content screen
exists. Shipping the content screens first and retrofitting the controls is
faster for about six weeks and then permanently worse, so it is not offered as
an option.

---

## 6. What Gate 1 should do now

Almost nothing, and that is the point. Three habits cost nothing today and are
expensive to add later:

1. **Route player-visible copy through string keys**, not literals, so
   localisation is a data job rather than a rewrite. Already argued in
   `docs/global/01-ARCHITECTURE.md` section 4.3.
2. **Keep tuning numbers in `packages/content`**, never in system code. Already
   a rule in `CLAUDE.md` section 8. It is also what makes an economy panel
   possible rather than a refactor.
3. **Give every content record a stable identifier** that is not its array
   index or its display name, so an audit entry can point at something that
   still exists after a rename.

That is the whole Gate 1 obligation. No admin tables, no admin routes, no admin
code.
