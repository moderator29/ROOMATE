# ROOMATE story bible: "The Fourth Name on the Door"

**Lane 8, 14 December 2026.** Written to section 15 of the founder's
world-expansion directive (`docs/refs/chat-prompts/2026-12-14-world-expansion-camera-admin-copilot.md`)
and to his story-mode prompts of 10 December. His test for it: _"funny,
emotional, memorable and grounded in the everyday-life world of ROOMATE"_,
_"not a list of disconnected missions"_, _"not a small tutorial disguised as
a campaign"_, and _"a story mission that cannot save or resume is not
finished"_.

This file is the writer's room. The playable data lives in
`packages/content/src/story/` and the rules in `packages/sim/src/story/`;
where the two disagree with this page, the code is what ships and this page
is corrected the same day.

---

## 1. Premise

You are the fourth raccoon to move into Flat 3B, Number 14, Market Row. The
other three have lived there long enough to have a system. The system does
not work, but it is theirs.

On your first morning the Landlord slides a note under the door: **the
building is being inspected at the end of the month, and any flat that is
behind on rent, damaged or "a nuisance to the street" will not be renewed.**
Flat 3B is all three.

The story is about whether four raccoons who do not much like each other
can keep a home together for one month, and what each of them has to give
up to do it. It is not about saving the world. It is about the fridge, the
rent, a broken lift, a borrowed jacket, a market stall, a bandstand gig, a
night in The Mend and, at the end, whose name is still on the door.

**The one-line pitch:** _a month to keep the flat, four raccoons who cannot
agree on bins._

## 2. Setting

The story happens in the world the player already walks. No story-only map.

| Place                 | What it is in the story                                                       |
| --------------------- | ----------------------------------------------------------------------------- |
| Flat 3B, Number 14    | Home, the battleground, the thing at stake.                                   |
| The stair and landing | Where neighbours are met and overheard. Flat 3C works nights and sees all.    |
| Market Row            | The street. Shutters, crates, late buses, the place gossip travels.           |
| Market Hall           | Cheap food, Pell's stall, the first errand and the last market-day showdown.  |
| The Green Crate       | The grocer who never haggles. A moral test about honest prices.               |
| The Late Shelf        | Mirek's corner shop, where The Freeloader has a tab nobody else knew about.   |
| Second Thread         | Second-hand clothes. The borrowed-jacket side story.                          |
| Nail and Bucket       | The part the lift needs. The Caretaker's arc.                                 |
| Fairlight Square      | The bandstand, the fountain, "finding people". The festival finale.           |
| The Mend              | The hospital. Chapter four's night. Nobody is in danger; everybody is scared. |
| Lampside, The Green   | Opened later by the world, used by chapters five and six.                     |

The setting is deliberately global: no country, currency, flag, slang or
landmark. Coins are the game's own. Weather and seasons (Lane 5) colour
chapters but never gate them.

## 3. Cast

Every character is one of the approved raccoons in `docs/refs/characters/`
(preserved, never replaced). The player can be any playable raccoon; the
story is written so the fourth roommate's lines fit any of them, and each
playable raccoon gets one personal side story (section 8) built from the
teaser the founder asked for on the locked picker (`packages/content/src/spin/lives.ts`).

### The household

- **You, the fourth roommate.** New, owed nothing, trusted by nobody yet.
  Your choices decide what the other three become.
- **The Boss.** _"Runs the flat. Pays for none of it."_ Loud, generous with
  plans and stingy with coins. Wants to be the one who saved the flat.
  Afraid of being found out as the one who nearly lost it: he has been
  telling the Landlord the rent was "in the post" for three weeks.
- **The Bill-Payer.** _"Keeps the lights on. Keeps the receipts."_ Signed
  the lease because somebody had to. Quiet, tired, funny in a dry way once
  you earn it. Wants, more than anything, for one other raccoon to notice.
- **The Freeloader.** _"Eats your food. Calls it sharing."_ Sleeps on the
  sofa, has a tab at The Late Shelf, and is the warmest raccoon in the
  building. Wants to belong without having to be useful first. Hiding that
  he has nowhere else to go.

### The street

- **The Landlord.** Story-only, never playable. Knocks on rent day and
  never on any other. Not a villain: he is being squeezed by an inspector
  too, and chapter six lets you find that out.
- **Mirek**, keeper of The Late Shelf. Knows every tab on the Row. Fair, firm,
  fond of The Freeloader against all better judgement.
- **Pell**, at the market hall. Gives the first errand, never haggles, cannot be rushed,
  becomes the household's ally if you are honest with him.
- **The Caretaker.** The lift has been "going tomorrow" for a month. He
  knows exactly what is wrong; he needs a part from Nail and Bucket that he
  cannot afford. Fixing the lift is one of the inspection's three marks.
- **The Night Nurse**, Flat 3C. Off a double shift, sees who comes in late,
  kinder than anyone deserves. Chapter four.
- **The Musician.** Practises at midnight on the fifth floor. Noise
  complaints are the "nuisance" mark; the festival in chapter five is how it
  turns from a complaint into a reason the street wants Flat 3B to stay.
- **The Meter Man.** Comes for the numbers, stays for the gossip. The
  story's town crier: he is how news reaches you that you were not there for.

## 4. Relationships at the start

Numbers are trust, -100 to 100, stored with the existing relationship system
(`packages/content/src/relationships.ts`). The story nudges them; it never
sets them outright, so a player who has already played free-roam keeps what
they earned.

| From → to               | Start | Why                                                 |
| ----------------------- | ----- | --------------------------------------------------- |
| Boss → you              | 10    | A new face to impress.                              |
| Bill-Payer → you        | 0     | Has seen roommates come and go.                     |
| Freeloader → you        | 25    | Likes everyone, immediately, and borrows from them. |
| Boss ↔ Bill-Payer       | -20   | The rent. Always the rent.                          |
| Bill-Payer ↔ Freeloader | -10   | The fridge.                                         |
| Boss ↔ Freeloader       | 30    | Partners in avoiding things.                        |

## 5. Themes and tone

- **Home is a thing you keep doing, not a thing you have.**
- **Money is never a joke's punchline in disguise.** A reward is announced
  only after the coins really moved; a cost is shown before it is paid
  (`CLAUDE.md` §0, kept on purpose).
- **Everybody is a bit right.** No roommate is the villain. Each one's worst
  habit is the shape of something they are afraid of.
- **Tone:** funny first, warm underneath, grounded always. Sitcom pace,
  short lines (twelve words or fewer on screen), physical comedy carried by
  animation rather than words. One sincere moment per chapter, never more,
  so it lands.

## 6. Structure: six chapters, one month

Each chapter is roughly five in-game days and three to six missions. A
chapter ends on a **checkpoint** that is also a save. Chapters unlock in
order; free roam is never locked by the story and the story never breaks
free roam (directive §15, Agent 3: _"must not become a separate disconnected
game"_).

### Chapter 1 — The Fourth Name (playable, built)

Day one. You arrive, meet the three, read the Landlord's note, and do the
first honest thing the flat has done in weeks: fill the fridge and find out
about the tab.

1. **A Key and a Note.** Talk to The Boss. He explains the system. The note
   is read aloud, badly.
2. **The Fridge Situation.** Walk to the Market Hall (told in story mode)
   and buy food for the flat.
3. **Mirek's Tab.** Go to The Late Shelf. Mirek tells you about The
   Freeloader's tab. **Decision: pay it, or bring it home.**
4. **Finding People.** Go to Fairlight Square and find out what the street
   thinks of Flat 3B. (The founder's "Finding people", made a scene.)
5. **Home Before the Knock.** Back to Number 14 before night. Chapter
   reward paid into the Jar. The Landlord knocks. Cliffhanger: he has a date.

### Chapter 2 — Three Marks

The inspection has three marks: rent paid, nothing broken, no complaints.
You learn which roommate is hiding what. Mission spine: the rent jar, the
lift part (Caretaker, Nail and Bucket), the first noise complaint (Musician).
**Decision:** cover The Boss's missing rent or make him confess to the
others. Consequence carries to chapter 6.

### Chapter 3 — Market Day

A week of shifts at the market hall to make rent. Pell, honest prices at
The Green Crate versus a quick profit. **Decision:** sell Pell's bruised
fruit as fresh or tell the buyer. Honesty costs coins now and pays later
(Pell's ally flag).

### Chapter 4 — A Night at The Mend

The Freeloader is hurt doing something stupid and kind. A night in The Mend:
the walk-in flow Lane 1 is building (desk, wait, called, seen, treated, pay
the exact bill). The Night Nurse. The one sincere scene of the story: why he
sleeps on the sofa. **Decision:** who pays the bill — you, the Jar, or the
household split.

### Chapter 5 — The Festival

Fairlight Square's festival. The Musician's midnight practice becomes the
headline act if the household helps. The street signs a letter for Flat 3B,
or does not. The "no complaints" mark is settled here by what the street
thinks, not by a number.

### Chapter 6 — Inspection Day

The Landlord, the inspector, the three marks, and every decision played
back. **Endings** (section 9).

## 7. Key decisions and what they carry

| Decision (chapter)      | Options                  | Flag                              | Carries to                    |
| ----------------------- | ------------------------ | --------------------------------- | ----------------------------- |
| Mirek's tab (1)         | Pay it / bring it home   | `tab-paid` / `tab-home`           | Freeloader trust, ch. 4 scene |
| Boss's rent (2)         | Cover / make him confess | `rent-covered` / `boss-confessed` | Boss arc, ending              |
| Bruised fruit (3)       | Sell / be honest         | `pell-ally`                       | Ch. 5 stall, ch. 6 reference  |
| The Mend bill (4)       | You / the Jar / split    | `bill-*`                          | Bill-Payer arc                |
| The festival letter (5) | Ask the street / do not  | `street-letter`                   | "No complaints" mark          |

A decision is a real choice: both options are playable to the end, both are
funny, neither is labelled the good one. Money options show their price
before the tap and are paid through the real Jar; if the Jar refuses (not
enough coins), the option says why and cannot be chosen, and the story
offers the other.

## 8. Side stories

One per playable raccoon, unlocked when the player is that raccoon, two to
three missions each, slotted between chapters. Built from the picker
teasers:

- **The Crypto Degen — "It Is Coming Back."** A coin he swears is coming
  back. It does not. The flat finds out before he does.
- **The Influencer — "Ring Light at Seven."** Filming the flat for content
  the roommates never agreed to. Consent, played for laughs and then not.
- **The Banker — "The First No."** Everybody at home assumes your coins are
  theirs. Saying no once, at the right moment.
- **The Night Owl — "Four in the Morning."** The quiet hours, the Night
  Nurse, and loneliness handled lightly.
- **The Musician — "Thin Walls."** The apology already written, and the gig.
- **The Gym Bro — "The Sofa, Alone."** The legendary lift, and the dishes.
- **The Tech Bro — "The Bin App."** It has never worked. It works once.
- Every other playable raccoon gets one in the same shape before launch;
  until written, they play the main story only and the side-story slot is
  not shown (never a "coming soon" in the story menu).

## 9. Endings

Not good or bad: **who is still on the door.**

- **All four names.** Every mark met, the Boss confessed or was covered and
  forgave himself, the Freeloader stayed. The flat throws a party nobody
  cleans up after.
- **Three names.** One roommate leaves, by their choice, and it is right for
  them. Which one depends on the decisions; their goodbye is a scene.
- **A new lease.** The marks are missed, but the street's letter and
  Pell's word earn one more month. The story ends on a new note under the
  door.

Endings never take anything away from free roam. The flat stays playable
with whoever is in it.

## 10. Story mode presentation: "the game plays the boring part"

The founder's words: _"when click it should do story mood showing the
character moving to places, flow areas fast quick … then the character finds
itself there … like just the AI version of the character doing stuffs by
itself quickly."_

- **Travel is told, not loaded.** Sending your raccoon somewhere cuts to a
  short sequence of cinematic shots of your own raccoon walking the real
  district, one shot per beat, with letterbox bars, the beat chip at top
  centre (dashed ring fills, turns to a green tick), a thrown arc to a white
  ring on the ground at the destination, and the world's own sound crossing
  beat by beat with three small accents over it
  (`docs/design/STORY-MODE.md`, `docs/design/STORY-SOUND.md`). Tap to skip;
  the fare and the minutes are spent either way.
- **Finding people is a scene.** The network wait plays stand-alone beats
  and holds on the current one until the room answers; it never ticks off a
  beat that has not happened.
- **Missions open with a title card** (chunky outlined caps, the chapter and
  the mission name), then a few lines of staged dialogue with the speaking
  raccoon's portrait, then control comes straight back. No long unskippable
  cutscenes: every scene skips with one tap, dialogue advances with one tap.
- **Objectives sit in one chip**, top left, under the status line, never in
  the middle. Progress counts ("1 of 1 bought") come from the sim, never
  from the screen.

## 11. Rules the system keeps

- **Every mission has:** objective, context line, trigger, character,
  location, required interactions, progress state, cancellation rule,
  reward, consequences, checkpoint behaviour (directive §15).
- **Save and resume:** the story state is saved after every objective and
  every decision, validated with zod on load, versioned. A corrupted save is
  never a crash: the story resumes from the last checkpoint that parses.
- **Rewards:** coins through the Jar (the real local ledger the Trail reads);
  announced only after the Jar says the credit happened; never granted twice
  (claim recorded in the save before the toast).
- **Consequences:** relationship nudges and story flags only. The story
  never edits the economy directly and never takes coins without a tap.
- **Determinism:** the sim has no clock, timers or RNG of its own; it reads
  the sim clock and events the client reports.
