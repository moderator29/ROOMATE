# Multiplayer reference library

Twelve screens the founder sent on 9 December, read one by one. This file
lives under `docs/refs/` on purpose: `tools/guards/naming.test.ts` skips that
directory, so reference material may name its source here. **Nothing outside
`docs/refs/` may name another game** — the guard reads every `.md` in the repo
and fails the build. Implementation docs cite these by number.

Each entry says what the screen is, what is on it, what the main action is,
what ROOMATE takes from it, and what ROOMATE must not take.

---

## 01 — Friends list with search and add
`01-friends-list-search-add.png`

A panel pinned to the right of a live 3D world. The world keeps playing at the
left; the panel never takes the whole screen. A search field, the typed query
echoed back as "Results for: lil pumpkin", one result row with a face, a name,
and an **Add Friend** action that appears next to the row rather than in a
separate confirm screen.

**Take:** the world stays visible while you socialise. The search result and
its action sit on the same row, so adding someone is one tap from finding them.

**Note for us:** this panel is a right-hand side sheet, which is exactly the
shape CLAUDE.md section 3 demands for a 390 px tall landscape screen. Good.

---

## 02 — Travel desk, local or online
`02-travel-desk-local-or-online.png`

A character stands at a counter and an NPC asks the question in dialogue:
"You wanna head to a nearby island on **local play**, or some far-off island
using **online play**?" Three replies offered, one of them "Actually, I'm
good." The choice to go online is made **in the world, by talking to someone**,
not in a settings menu.

**Take: this is the single most important screen in the set.** It answers the
founder's closing note — players should feel they are contacting friends to
come and spend time together, not opening a multiplayer menu. ROOMATE should
have a physical place and a person you go to in order to visit someone.

**Take:** an easy way out. "Actually, I'm good" is offered without penalty.

---

## 03 — Launcher friends list with status tags
`03-launcher-friends-with-tags.png`

A tall left rail of friends. Each row has a face, a name, a status line ("In
the Launcher"), and **two or three small tags** — Chill, Funny, Quests, Make
Friends, Zero Build, Mic Off, Driving, PvP. The tags say what that person is
up for, not what they are doing.

**Take:** tags are how you find someone to do a thing with when you do not
know who is free. ROOMATE's version would be mood and intent: Chores,
Cooking, Chilling, Up For Anything, Quiet. That is far warmer than a
green dot, and it is cheap to build.

**Do not take:** the density. Eight rows of three tags is unreadable at
390 px tall.

---

## 04 — Player card with user actions
`04-player-card-user-actions.png`

Tap a person in the world and a card opens over the scene with their picture,
their name, their status note, a mic level meter, then a grid of actions:
Avatar Display, Favorite, Clone Avatar, **Friend Request**, User Voice,
**Block User**, Gift. The focused action has a label along the bottom
confirming what it will do.

**Take:** one card, every action you might want about a person, reachable from
looking at them in the world rather than from a menu. Block sits in the same
grid as Friend Request — safety is not buried.

**Take:** Gift is a first-class action next to Friend Request. ROOMATE already
has a proven `send_coin`; a gift action on the player card is a short step.

---

## 05 — Session privacy levels
`05-session-privacy-levels.png`

A list of session types down the left — Public, **Invite Only**, Crew, Closed
Crew, Closed Friend — and the selected one explained in a large panel on the
right: "Other players can only join you if you invite them to play in this
session." Two greyed rows show options not available right now.

**Take:** privacy is a **list of named levels**, not a toggle, and choosing one
shows you a plain sentence about who can reach you. ROOMATE's apartment needs
exactly this: Anyone, Friends, Invited Only, Closed.

**Take:** unavailable options stay visible but greyed, so you learn the system
exists before you qualify for it.

---

## 06 — Party list, joinable
`06-party-list-joinable.png`

A compact overlay on the left of a game scene. One **Start Party** button at
the top, then a "Joinable" list: party name, member count, the members' first
names, and a time. One row has a small broadcast mark.

**Take:** you can see who is already together and **join an existing group**,
rather than only being able to start your own. The member names being listed
is what makes it feel like people, not lobbies.

---

## 07 — Recruitment criteria panel
`07-recruitment-criteria-panel.png`

A dense form, annotated 1-8 in the screenshot: what you are doing, your
objective, a comment with a 192-character limit, roles with slots, **Form a
Private Party with a password**, completion conditions, and language.

**Take:** the comment field and the role slots. Saying "need one more for
cooking" in your own words is how a request becomes human.

**Do not take:** this form. It is eight sections of checkboxes and it would
be hostile on a phone. ROOMATE takes the *idea* — say what you want, say how
many you need — and expresses it in two fields, not thirty.

---

## 08 — Crew roster and session setup
`08-crew-roster-and-session-setup.png`

Two panels on a warm painted background. Left: the crew roster, your name at
the top and three empty rows each reading **"Invite a friend"**. Right:
session setup — Mode, Ship, **Crew: Closed**, Microphone: Ready. A single wide
**Set Sail** button underneath, with the keyboard shortcuts spelled out along
the bottom edge.

**Take: the empty seats are the invite buttons.** You see three empty chairs
and tap one to fill it. That is far better than an "Invite" button somewhere
else, and it tells you the capacity without stating a number.

**Take:** open or closed crew is decided in the same place as everything else
about the trip, right before you commit, not in a settings screen.

---

## 09 — Group finder, three columns
`09-group-finder-three-columns.png`

Three parallel columns — **Nearby**, **Friends**, **Clan** — each a scrolling
list of names with small symbols. A banner above offers "Search or Create a
Listing". A live chat runs down the right. The footer reads "83 Friends
Online".

**Take:** three different ways to find someone, side by side, with no mode
switch. Nearby is the one ROOMATE lacks entirely and most needs: the people
currently in the same part of town as you.

**Do not take:** the three-column layout at phone size. On a 390 px tall
screen this becomes one column with three filter chips across the top.

---

## 10 — Creation gallery grid
`10-creation-gallery-grid.png`

A grid of player-made homes and households, each a photograph with a title, a
creator name, a heart count and a download count. A left rail of filters:
content type, sort by popular or newest, category of household or room.

**Take:** social life that works **when your friends are offline**. Someone
can visit your decorated flat, or copy your room, without you being there.
This is the answer to "a shared environment should not depend on the host
being online".

**Take:** heart and download counts as the only score. No rank, no level.

---

## 11 — People browser with tabs
`11-people-browser-tabs.png`

A grid of player tiles, each a thumbnail of that person's avatar or room, with
four tabs across the top: **Nearby, Friends, Recent, Subscriptions**, plus a
search. A **Code** button sits top right. Offline people are shown greyed but
still present, with an add-friend affordance on every tile.

**Take: "Recent"** — the people you just played with, offered before you have
to decide whether to friend them. ROOMATE should remember who was in your flat
last night and let you add them tomorrow.

**Take:** a join **Code** as a peer of the friends list, for the case where
your friend is not in your list yet.

**Do not take:** the colour. This is a purple-gradient interface and CLAUDE.md
section 6 bans exactly that look.

---

## 12 — The founder's own system-to-reference table
`12-system-to-reference-table.png`

His summary of which product teaches which system, and the line that matters
most: "The references are not all multiplayer life simulators. That's
intentional. We want to learn the strongest individual systems and combine
them into one coherent ROOMATE experience."

---

## What ROOMATE takes, in priority order

**P0 — the ones that change how the game feels**

1. **Going to visit someone is a place in the world, not a menu** (ref 02).
   A travel desk, a bus stop, a door buzzer. You walk to it and talk to
   someone. This is the founder's closing requirement made concrete.
2. **Named access levels on your flat** (ref 05), each with a plain sentence:
   Anyone / Friends / Invited only / Closed.
3. **Empty seats as invite buttons** (ref 08). Show the four places at the
   table; tap an empty one to invite.
4. **One player card holding every action about a person** (ref 04), opened by
   looking at them in the world — including Block, not buried.

**P1 — the ones that make it a social world**

5. **Nearby** (refs 09, 11): who is in this part of town right now.
6. **Recent** (ref 11): who was in your flat last night, addable tomorrow.
7. **Mood tags** (ref 03): Chores, Cooking, Chilling, Quiet, Up For Anything.
8. **A join code** (ref 11) beside the friends list.
9. **Join a gathering already under way** (ref 06), with member names shown.

**P2 — valuable, later**

10. **Your flat is visitable while you are offline** (ref 10).
11. **A short note on a request**, in the player's own words (ref 07), capped
    short.

---

## Rules carried into every one of these

- The world stays on screen. These are side sheets, never full-screen menus,
  never bottom sheets — a landscape phone is 390 px tall.
- No purple-gradient web-app look (ref 11 is what to avoid).
- No emoji. Lucide icons and the game's own art.
- Nothing here is copied: these are techniques, not layouts, and no label from
  any of these screens may appear in ROOMATE.
- No country, city, currency, flag or landmark. Money is the Coin.
