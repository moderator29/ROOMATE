# 08 — Embassy, visa centre and immigration

**Design only. Gate 1 completes and is approved first.**

---

## 0. The statement, first, and it is repeated on purpose

> **This is a simplified game mechanic. It is not advice, information or
> guidance about real immigration, visas, borders or law. Nothing in ROOMATE
> describes, predicts or resembles any real country's requirements. Every
> document, category, form, office and officer in this game is invented.**

That paragraph appears, verbatim or in a short form:

1. In this design document, three times (here, in §4, and in §9).
2. On the first entry to any document venue, as a full-screen card the player
   must dismiss, once per account.
3. As a persistent line in the footer of every document screen.
4. In the in-game settings under "About".
5. In the app store listing and the web page, if either exists.
6. In the admin panel, on every screen that edits document content, so the
   person writing the copy sees it while writing.

It is not a tick-box buried in terms. It is in the fiction's own voice: the
in-game office is run by raccoons, its signage says so, and the first thing on
the wall is the notice.

---

## 1. Why this is the most sensitive system in the expansion

Three reasons, in order of seriousness.

**1. A player could act on it.** Immigration is a subject where people are
frightened, badly informed, and looking for anything that looks like an
answer. A game that shows a plausible visa flow with plausible categories and
a plausible refusal will be screenshotted and shared as information. Some of
the people who see it will be making real decisions. Inaccuracy here is not a
bug report; it is harm to someone's life.

**2. It can be read as a political statement.** Who gets in, who is refused,
how long they wait, what they are asked — a game makes a claim about all of
it whether it means to or not. Modelling a real country as "strict" or "easy"
is a political act. Modelling refusal rates by origin country would be far
worse than that.

**3. It is legally exposed.** Depicting a real government process, reproducing
a real form, using a real body's name or a real visa category name invites a
complaint from an authority that has no sense of humour about it, and
plausibly a takedown.

None of the other systems in this expansion carries all three. That is why
this document exists separately and why the gate plan puts the system behind
a legal read.

---

## 2. Four distinct places, distinctly designed

The brief asks that embassy, consulate, immigration and visa centre be
distinct. They are, and the distinction is a gameplay distinction, not a
label.

| Place           | Where it is                                                               | What it is for in game                                                                                                                                         | Who you meet                                             |
| --------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| **Embassy**     | In the capital city of the _origin_ country, representing another country | Events, invitations, cultural evenings, the place a "country of the month" festival is announced, and where an official invitation letter can be countersigned | An ambassador raccoon, a cultural officer, other players |
| **Consulate**   | In a non-capital city of the origin country                               | A smaller office doing a subset of the embassy's work, closer to home. A player in Kano does not need to travel to Abuja                                       | A consul raccoon, a short queue                          |
| **Visa centre** | A commercial-feeling office in the origin city                            | Where the documentation loop actually happens: submit, biometrics, appointment, wait, collect                                                                  | Counter staff, a photo booth, other applicants           |
| **Immigration** | Inside the arrival terminal of the _destination_                          | The arrival check: present the document, answer questions, receive a stamp                                                                                     | An officer raccoon at a desk                             |

The split gives four different room types with four different pacings: the
embassy is social, the consulate is quick, the visa centre is a queue and a
wait, immigration is a short tense conversation. That is better game design
than one "visa building", and it happens to match the real distinction
closely enough to be legible without copying anything.

---

## 3. The loop

```
invitation (or self-initiated purpose)
    ↓
choose a purpose: visit · stay · study · work · event · family
    ↓
visa centre: the application
    ├─ a document set, assembled from things you own in-game
    ├─ a photo at the booth (your raccoon, badly lit, on purpose)
    ├─ a fee in coins
    └─ an appointment slot, chosen from a calendar
    ↓
wait: 1–4 sim days, visible as a status card with a progress state
    ↓
outcome: granted · granted-with-shorter-stay · more-information-needed · declined
    ↓ granted
a document in your inventory, with a stay length and an expiry
    ↓
travel (07)
    ↓
immigration at arrival: present · answer 2–4 questions · stamped
    ↓
stay clock runs. extend at a consulate, or leave before it expires
```

### What the player physically does

- **Assembling the set** is a small, tactile screen: a desk, a folder, and
  items dragged into it. The items are things the player already owns —
  an invitation letter, a bank statement from the in-game bank, a job letter
  from their employer, a study place from a school, a photo. Nothing is typed
  into a form field. **That is the single most important design decision in
  this system**: a drag-items-into-a-folder interaction cannot be mistaken for
  a real application, and a text form can.
- **The photo booth** is a genuinely good small moment: a curtain, a stool, a
  raccoon that blinks at the wrong time, three attempts, and the resulting
  photo appears on the document and in the player's profile for ever.
- **The queue** is a place with other players in it. Benches, a number
  display, a vending machine, a notice board. People talk. This is one of the
  best accidental-social venues in the game and it costs very little.
- **The interview at immigration** is two to four questions from a
  pack-written set, answered by picking from three options. Answers are
  _flavour_, not a test — see §5 on why nothing the player says can cause a
  refusal.

---

## 4. **This is a simplified game mechanic, never real-world legal advice.**

### How the design makes that structurally true

Nine rules. Each one is checkable, and five of them are enforced by the
validator in `02 §5`.

| #   | Rule                                                                                                                                                                                                                                                              | Enforced by                                                                                                     |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 1   | **Invented category names only.** The game's documents are `Visitor's Stamp`, `Long Stay Token`, `Work Placement Seal`, `Study Placement Seal`, `Family Visit Token`, `Transit Pass`. No real visa category name, code or number appears anywhere.                | Validator: a deny-list of real category names and codes, matched case- and space-insensitively, fails the build |
| 2   | **No real body is named.** No ministry, department, agency, border force or commercial visa partner. The in-game body is "the Office", with a per-pack invented name in the pack's own language style.                                                            | Validator deny-list of real body names                                                                          |
| 3   | **No real form is reproduced.** Not its layout, its question order, its field names, its numbering or its look. The in-game document is a card with a raccoon photo, a stamp, a stay length and a motif — a fictional object style used in all hundred countries. | Design review, and a single shared document component so there is one place it could go wrong                   |
| 4   | **The document style is unmistakably a game object.** Rounded, chunky, gold-and-ink, with the game's own wordmark on it, and a raccoon paw stamp. It must never photograph as a real document.                                                                    | Art direction, `13`                                                                                             |
| 5   | **No real requirements, fees, timelines or eligibility.** Not researched (`03 §6`), not stored, not shown. The wait is 1–4 sim days because that is good pacing.                                                                                                  | Research protocol forbids the dimension entirely                                                                |
| 6   | **Refusal is never about who you are.** See §5.                                                                                                                                                                                                                   | Code: the refusal function takes no identity input                                                              |
| 7   | **No country is modelled as harder than another on the basis of anything real.** A pack's `arrival.strictness` controls how many _questions_ are asked and how long the queue is. It does not touch the outcome.                                                  | Code: `strictness` is not an input to the outcome function                                                      |
| 8   | **The notice is always present.** §0.                                                                                                                                                                                                                             | A standing component that cannot be removed from the document screens                                           |
| 9   | **No real-world legal, migration or travel content, ever, including links.** The game never links out to a government site, a law firm or an advice service, because the moment it does it is in the business of advising.                                        | Policy; checked at review                                                                                       |

Rule 9 deserves a note, because the instinct is the opposite. It feels
responsible to add "for real information, see...". It is not: a link makes the
game a signpost, implies the rest of the depiction is adjacent to truth, and
puts the studio in a chain it cannot stand behind. The right line is "this is
a game and nothing here is real", with no onward pointer.

---

## 5. Refusal, and the one thing this system must never do

A refusal is sometimes good drama. It is also the single most dangerous
mechanic in this expansion, because a refusal implies a reason, and a reason
implies a judgement about a player or about people like them.

**The rule: refusal is a function of the player's own in-game preparation,
and of nothing else.**

```ts
// packages/world/src/documents.ts  (proposal)
export interface ApplicationFacts {
  readonly purpose: Purpose;
  readonly itemsSupplied: readonly string[]; // which in-game items are in the folder
  readonly requiredItems: readonly string[]; // from the destination pack
  readonly feePaid: boolean;
  readonly appointmentAttended: boolean;
  readonly previousOverstays: number; // the player's own prior behaviour
}

/**
 * Deliberately takes no player identity, no home country, no language, no
 * character, no friends list and no purchase history. A reviewer can read
 * this signature and see that the outcome cannot depend on who the player is.
 */
export function decideApplication(facts: ApplicationFacts, rng: RngState): Outcome;
```

What this means in practice:

- A **complete** folder, fee paid, appointment attended, no prior overstay →
  **always granted.** Not "usually". Always. A player who does the thing the
  game asked is never refused.
- A **missing item** → "more information needed", with the missing item named.
  The player goes and gets it. This is the only common non-approval and it is
  recoverable in minutes.
- **Prior overstays** → a shorter stay granted, and after several, a declined
  application that clears after a cooling-off period. This is a consequence of
  the player's own choices, which is the only fair basis for one.
- There is **no random refusal.** The RNG parameter above exists only for the
  wait time and for flavour text, and I would consider removing it so that the
  signature cannot be misread.

The brief asks for "approval and refusal". This delivers both, honestly,
without the game ever implying anything about anyone.

---

## 6. Stay, extension and overstay

| Concept      | Design                                                                                                                                                                                                                                                                                                                     |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stay length  | In sim days, from the document. Visible as a card with days remaining                                                                                                                                                                                                                                                      |
| Warnings     | At 5 days, 2 days and 1 day, as in-game letters and a phone notification                                                                                                                                                                                                                                                   |
| Extension    | At a consulate in the destination, before expiry: a fee, a short wait, one extension per document                                                                                                                                                                                                                          |
| Pathways     | A `Study Placement Seal` or `Work Placement Seal` can be applied for from inside the country if the player has an in-game school place or job offer. This is the "study and work pathways" the brief names, and it is a progression reward                                                                                 |
| **Overstay** | The stay clock runs out. **What happens is deliberately mild**: the player cannot start a new application until they have returned home and a cooling-off period has passed, and their next stay is shorter. They are _never_ detained, removed, arrested, fined into bankruptcy, or shown anything resembling enforcement |

The overstay design is a values decision as much as a gameplay one.
Enforcement imagery — a detention room, a removal, a uniformed officer taking
a player away — is available to any designer building this system and it
would be effective drama. It is also a depiction of something that happens to
real people, rendered as a consequence in a cartoon about raccoons. ROOMATE
does not do it. If the founder wants it, that should be a decision taken
consciously and in writing, not slipped in because it is dramatic.

---

## 7. Where this lives in the architecture

- **Fiction data** lives in the pack's `arrival` section (`02 §4`): the
  invented document names, the entry steps, the airport style, the question
  pool, the strictness number.
- **Rules** live in `packages/world/src/documents.ts`, pure, deterministic,
  unit-tested, and identical for every country.
- **State** is server-owned and persisted: a player's documents, their stay
  clocks, their application history.
- **Venues** are `venue` rooms built from the shared office kit, with the
  pack's signage motif and palette.

The validator deny-lists in §4 live in `tools/packs` and run in CI. They need
maintaining — real visa category names change — and that maintenance is a
named job in `11-ADMIN-PANEL.md`.

---

## 8. What this costs

| Piece                                       | Engineering  | Art                     |
| ------------------------------------------- | ------------ | ----------------------- |
| Document model, outcome rules, stay clocks  | 2 weeks      | —                       |
| Four venue types from one office kit        | 2 weeks      | 3 weeks                 |
| Folder-assembly screen, photo booth         | 1.5 weeks    | 1 week                  |
| Immigration desk conversation               | 1 week       | 1 week                  |
| Notice, disclaimer plumbing, deny-lists, CI | 3 days       | 2 days                  |
| **Legal read before release**               | —            | external, budget for it |
| **Total**                                   | **≈7 weeks** | **≈5 weeks**            |

The legal read is not optional and it is the cheapest risk reduction in the
whole expansion.

---

## 9. The statement again, because this document ends where it began

> **This is a simplified game mechanic. It is not advice, information or
> guidance about real immigration, visas, borders or law. Nothing in ROOMATE
> describes, predicts or resembles any real country's requirements. Every
> document, category, form, office and officer in this game is invented.**

If any future change to this system makes that paragraph less true, the change
is wrong.
