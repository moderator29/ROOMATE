# ADMIN_USER_GUIDE — how to run ROOMATE

For administrators. No engineering knowledge assumed. Written 2026-12-05 by
Agent A11.

**This describes a tool that does not exist yet.** The administration platform
is a later gate; the Clean Demo comes first. When it is built, this guide is
what ships with it, and it is written now so the tool is designed around the
jobs rather than the other way round.

---

## Before anything else: three rules

**1. You cannot break the game by accident.** Nothing you edit goes live until
someone else has looked at it. If you make a mistake in a draft, nobody sees it.

**2. Everything you do is recorded.** Who, what, when, and why. This is not
suspicion; it is how anyone works out what happened when something goes odd at
two in the morning. Write real reasons. "Fix" helps nobody.

**3. If something is live and wrong, stop it first.** There is a Stop button on
events, a Suspend button on routes, and a Freeze button on prices. Use them
without asking. Turning something off is always safe. Turning it back on waits
for a second person.

---

## Signing in

Your own account, your own password, and a code from your phone. Accounts are
never shared, not even for a minute, not even for a handover. If you need
access you do not have, ask a Super Admin — do not borrow someone's login. The
record would have their name on it, and that is a real problem later.

You will be asked for the code again when you do anything that moves money or
affects a person permanently. That is deliberate.

---

## The shape of the tool

Down the left: the areas you can reach. You see the ones your role allows, and
for a Country Administrator, only the countries you are responsible for.

Across the top: your name and role, the approval queue with a count, and the
incident light. If the light is red, read the incident before you do anything
else.

The first screen is the overview: who is playing, where, what is waiting for
approval, what has been reported, and what changed recently.

---

## The twelve jobs

### 1. Change a price

Economy, then Prices. Find the item, type the new number, add a line saying
why. Submit. It goes to an approver, and once they have approved it, to a second
approver, because it is money. When both have signed, it publishes.

If the number you type is well outside what the game expects, the tool will ask
you to confirm and to explain. That is the safety net working. Read it before
you click past it.

### 2. Add a city to a country

Countries, pick the country, Cities, Add. Fill in the name, the
neighbourhoods, the housing, the transport and the spawn points. Save as you
go; nothing is live. When it is complete, Submit for review.

The tool tells you what is still missing. You cannot submit an incomplete city,
and that is faster than finding out after review.

### 3. Add a fact about a country

Countries, pick the country, Culture. Every entry needs a source: where you
found it, when that source is from, how confident you are, and whether it is a
real fact or something we have changed to make the game work.

You cannot save an entry without a source. This is the single most important
rule in the whole tool. ROOMATE represents a hundred real places to people who
live in them, and an unsourced "fact" is how a game insults someone.

### 4. Schedule an event

Events, New. Name it, set when it starts and ends, choose which countries it
runs in, and write what players will see. If it hands out rewards, a second
person must approve, because rewards are money.

Schedule it rather than starting it by hand. A scheduled event starts at the
right local time without anybody staying up.

### 5. Stop an event that is going wrong

Events, find it, Stop. One click, no approval, immediate. Then write what
happened in the incident it opens. Always stop first and explain afterwards.

### 6. Look up a player

Players, search by account identifier or display name. You will see a short
record. If you have the role for it, you can open the full record — and opening
it is itself recorded, so open it when you need it and not out of curiosity.

### 7. Handle a report

Moderation, take the top of the queue. You will see what was reported, the
evidence for that report only, and the player's history. Choose an action,
write a reason in words the player will understand, and confirm.

Suspensions always have an end date. Permanent bans are not yours to give — send
it up with your recommendation.

### 8. Give a player back something a bug took

Players, find them, Restore. Pick what was lost; the tool checks it against the
records and will not let you give back more than the logs show. If it involves
money, a second person approves.

If what you want to do is give someone something they never had, that is a
grant, not a restoration, and it is a different button with stricter rules.

### 9. Publish a new language

Localisation, pick the language. The report shows how much is translated and
what is missing. Nothing publishes with gaps in the player-visible screens.
When it is ready, Submit, and a World Administrator publishes it.

### 10. Upload a new model or sound

Content, Upload. Add the file, say where it came from, who made it, and what
the licence is. No licence, no upload — that is in our rules, not just a
preference. The tool checks the size against the budget and will refuse a file
that would make the game slower to load.

### 11. Undo something that was published

Open the change in History, then Roll back. A second person approves, and it
takes effect in seconds.

Rolling back puts the settings back. It does not take back Coins players have
already spent or items an event has already handed out. The tool will tell you
exactly what it cannot undo before you confirm. Read that screen.

### 12. Find out what happened

Audit, then filter: by person, by date, by country, by area. Every change is
there, with what it was before and after and the reason given. Nobody can edit
or delete this, including Super Admins. It is the one thing in the tool that is
always true.

---

## When things go wrong

| Situation                            | Do this first                                                                  |
| ------------------------------------ | ------------------------------------------------------------------------------ |
| An event is handing out far too much | Stop the event                                                                 |
| A country is crashing players        | Pause the country                                                              |
| Prices look wrong everywhere         | Freeze prices                                                                  |
| A route strands people mid-journey   | Suspend the route                                                              |
| A player is being harassed right now | Mute the other player, then handle the report properly                         |
| You published the wrong thing        | Roll it back, then tell someone                                                |
| You are not sure                     | Stop the thing and ask. Nobody has ever been in trouble for stopping something |

---

## Things the tool will not let you do

Not bugs. Decisions.

- Approve your own work.
- Change money alone.
- Read a player's conversations outside a report you are handling.
- Delete an audit entry.
- Sign in as a player.
- Publish a country fact with no source.
- Publish an asset with no licence.
- Permanently delete a country.

If you need one of these for a reason nobody anticipated, that is a conversation
with a Super Admin and a written decision, not a setting.

---

## Words you will see

| Word                | Means                                                                           |
| ------------------- | ------------------------------------------------------------------------------- |
| **Change set**      | A bundle of edits that travel together and go live together                     |
| **Draft**           | Your work in progress. Nobody but staff can see it                              |
| **In review**       | Submitted and waiting for someone to check it                                   |
| **Published**       | Live in the game                                                                |
| **Rolled back**     | Put back to how it was before                                                   |
| **Country pack**    | Everything that makes one country itself: cities, food, jobs, housing, language |
| **Provenance**      | Where a fact came from, when, and how sure we are                               |
| **Scope**           | Which countries your account is responsible for                                 |
| **Second approver** | A different person who must also agree before something happens                 |
| **Coin**            | The game's only currency. Never a real one                                      |
