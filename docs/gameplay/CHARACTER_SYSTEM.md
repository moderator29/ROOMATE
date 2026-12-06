# ROOMATE — Character system

Agent A8, 2026-12-05. Gates and provenance tags as defined in
`CORE_GAMEPLAY.md` section "Nothing in this folder is built until the founder
approves the Clean Demo".

---

## 1. What exists today

**Built.**

| Thing                                                             | Where                                                                 |
| ----------------------------------------------------------------- | --------------------------------------------------------------------- |
| Four cast members, role-named, with fur and accent colours        | `packages/content/src/characters.ts`                                  |
| Four personalities with per-hour need drift                       | `packages/content/src/personalities.ts`                               |
| One `CharacterRig` interface, a capsule placeholder and a GLB rig | `docs/BUILD_SPEC.md` "Character system"; `apps/client/src/scene`      |
| Rig normalisation at load, measured not trusted                   | `apps/client/src/scene/normaliseCharacter.ts`, `docs/DECISIONS.md`    |
| Speech lines and chitter voice                                    | `packages/sim/src/speech/speech.ts`, `packages/content/src/speech.ts` |

**Decided.** Names stay role names (The Boss, The Bill-Payer, The Freeloader,
The Landlord) in one file until the founder supplies real ones. Meshy library
clips for idle, walk and run. 1.1 m tall, facing +Z, under 12,000 triangles.

---

## 2. Identity: the thing the game does not have yet

`Gate 2`. **The single biggest gap.** Today a player is a Colyseus session.
Refresh and they are a new raccoon. Every system in `JOBS_AND_ECONOMY.md`,
`PETS_AND_VEHICLES.md` and `HOUSING_AND_PROPERTY.md` is pointless without this.

### What the player does

Nothing visible, which is the point. They close the tab, come back the next
day, and their raccoon, their Coins, their flat and their friends are there.

### Data

**Proposal**, to sit in `packages/shared`:

```
PlayerIdentity {
  playerId: string          // opaque, server-issued, survives the session
  displayName: string       // 2-16 chars, profanity-screened, not unique
  handle: string            // unique, lowercase, server-assigned on first save
  createdAtDay: number      // sim day, for "member since"
  character: CharacterSave
  wallet: { personalMinor: number }
  progression: ProgressionSave
  flags: Record<string, boolean>   // tutorial beats, one-time unlocks
}
```

`handle` exists so friendship, leaderboards and invitations have something
stable to key on that is not a display name people will change. **Proposal.**

Storage: Supabase Postgres with anonymous auth, which `CLAUDE.md` section 7
already names as a later-stage dependency. Anonymous auth first so there is no
sign-up wall; an upgrade path to a real account later.

### Cost and risk

M, about two weeks, plus a week of migration testing. The risk is that identity
touches every message in the protocol, so it must land **before** jobs, pets or
property, not after.

---

## 3. Personality

`Gate 1` for what exists; the extension is `Gate 2`.

**Built:** four personalities, each a per-hour drift on energy, hygiene, fun
and social. The player picks one at creation; it is a chip, a name and a line.

### What is wrong with it today

A drift number is invisible. A player who picks Night Owl should **see** that
they are a night owl within a day, not infer it from a bar moving slightly
faster. Right now personality is a backdrop.

### Giving it a loop — **Proposal**, `Gate 1`, cost S

Three additions, none of which needs new art:

1. **A personality verb.** Each personality unlocks one interaction nobody else
   has. Chill gets `Do absolutely nothing` on the sofa (restores sanity fast,
   burns an hour). Messy gets `Shove it in a cupboard` (cleanliness up fast,
   and a trace that another player can find). Hustler gets `One more job`
   (an extra shift slot per day at an energy cost). Night Owl gets `Second
wind` (energy restored, usable only between 22:00 and 04:00).
2. **A personality reaction.** Each one has its own line in the speech pool for
   the same event, so the flat sounds like four different raccoons.
3. **A personality cost.** Each has one thing it is visibly bad at, announced
   on the picker card. Hustler's sanity falls faster when it does not earn.
   Chill loses Coins to impulse spending on the event director's roll.

Data: extend `PersonalityDef` with `unlockedInteractionId`, `speechPoolId` and
`penalty`. All three are content, not code.

### Multiplayer

Personality is public. It shows on the nameplate on inspect and in the
roommates panel. It is a social signal: "the Messy one lives here, check the
cupboards". **Proposal**, `Gate 1`, cost XS.

---

## 4. Appearance and the wardrobe

`Gate 1` for the pick; `Gate 2` for the wardrobe.

**Built:** three raccoon models with fixed looks, chosen on the create screen.

**Decided** in `BUILD_SPEC.md`: `Look = { body, fur, outfit, accessories[] }`,
fur and outfit by palette-mask tint, accessories as small meshes on bone slots
(`head`, `face`, `neck`, `hand`).

### The loop — `Gate 2`

Earn or buy an item → it appears in the wardrobe → stand at the bedroom
wardrobe object → the camera pushes in, the raccoon turns, you swap the item →
other players see it immediately.

Why it rewards: it is the only fully safe expression of progress in the game.
Everything else (Coins, the flat) is shared and can be taken. Your hat is
yours. That is worth saying out loud as a design principle: **personal
cosmetics are the one thing the household cannot spend.**

### Multiplayer

`Look` is replicated in the player state on join and on change. Cost is tiny:
four slot ids and two colour indices per player. Changes are rate-limited
server-side to one per two seconds so nobody strobes the room.

### Cost

The wardrobe screen and the slot system: M, about two weeks. The art is the
real cost — each accessory is a modelled, textured, budgeted mesh. Ten items is
a week of art. Budget: **at most 40 triangles and no new material per
accessory**, tinted from the shared palette texture, or the seven-character
limit in `BUILD_SPEC.md` breaks the frame budget on a mid-range Android.

### What not to build

Face sliders, body shape sliders, custom colour pickers. They are expensive,
they produce ugly raccoons, and they do not read at the camera distance the
game uses. Palette swatches from the brand palette only. **Proposal**, and a
firm one.

---

## 5. Skills

`Gate 2`. **Proposal.** Nothing like this exists today.

### What the player does

Do a thing repeatedly; get better at it; see the thing get faster, cheaper or
better. Cook twenty meals and the cooking interaction drops from 40 sim minutes
to 25, and the meal restores more hunger.

### The skills, and why these

Six, each attached to a system that already exists or is planned, and no more.
A seventh skill nobody levels is a backdrop.

| Skill     | Levelled by                         | What it changes                                               | Attaches to     |
| --------- | ----------------------------------- | ------------------------------------------------------------- | --------------- |
| Cooking   | Using the cooker                    | Duration down, hunger restored up, chance of a shareable meal | Needs, social   |
| Tidying   | Chores                              | Cleanliness per chore up, duration down                       | Household       |
| Charm     | Conversations, resolved arguments   | Social restored up, better argument outcomes                  | Social          |
| Graft     | Completed job shifts                | Shift pay up, shift energy cost down                          | Jobs            |
| Handiness | Repairs, assembly                   | Repair cost down, furniture assembly unlocked                 | Housing, events |
| Composure | Surviving events with sanity intact | Sanity decay down, event choices with better odds             | Events          |

### The loop and why it rewards

Each skill has five levels. A level-up is a full-screen-adjacent moment: the
bar fills, a sound, a mark, one line of copy, and **one concrete unlock named
on the card**. No skill level is ever only a percentage. A percentage is not a
reward; an unlocked verb is.

Levels 1-5 should take roughly 1, 3, 8, 20 and 45 uses. The curve is content.

### Data

```
SkillSave { [skillId]: { uses: number; level: 0..5 } }
```

Deterministic: level is a pure function of `uses` against a content curve. No
XP decay, no time-based anything. That keeps it in `packages/sim` cleanly.

### Multiplayer

Skills are **personal**, per the founder's ownership split in `VISION.md`
section 4. They show as five small pips on the inspect card. A high-cooking
raccoon cooking a meal at the shared table is a social event: the meal
restores hunger for everyone who sits within a sim hour. That is the one place
a personal skill becomes a household good, and it is deliberate — it gives the
quiet player a way to be valuable without arguing.

### Cost

S for the system (it is a counter and a curve), M once six skills each need
their own unlock implemented. About three weeks total. Gate 2.

---

## 6. Progression: level and XP

`Gate 1` for the display; `Gate 2` for the meaning.

**Built:** the HUD shows `Lv. 5` and an XP bar (`VISION.md` section 7). Nothing
stores it.

### The honest problem

A level that is just a number going up is the most common filler in life sims.
ROOMATE has a better axis already: **the week survived**. A player's standing
should read as "survived 6 weeks, paid rent 5 times, evicted once", not
"Level 12".

### **Proposal**, `Gate 2`

Keep the level as a cheap summary of total play, and make the real progression
a **record**:

```
ProgressionSave {
  level: number            // derived from totalXp, display only
  totalXp: number
  weeksSurvived: number
  rentPaidOnTime: number
  rentMissed: number
  choresDone: number
  eventsSurvived: number
  bestStreakDays: number
}
```

Every one of those is a leaderboard column later
(`docs/global/10-ECONOMY-AND-RANKINGS.md`) and a line on the profile screen
now. XP sources: finishing a chore, completing a quest, resolving an event,
paying rent, a first-of-day interaction with each roommate. All content-tuned.

Cost: S on top of identity. It is a counter set and a profile screen that
already exists as a shell.

---

## 7. Computer roommates

`Gate 1`. **Decided** in `BUILD_SPEC.md` "Computer roommates": empty beds are
filled by AI raccoons so the flat is never empty.

The design of their behaviour belongs to `NEEDS_AND_EMOTIONS.md` section 6,
which covers the whole simulation intelligence layer the founder called the
biggest missing piece. What belongs here is the character side:

- An AI roommate uses the **same** `CharacterDef`, `PersonalityDef` and
  `CharacterRig` as a player. There is no second code path. If there is, the
  flat will read as half-populated by puppets.
- Their nameplate carries an AI status icon, as `BUILD_SPEC.md` specifies. The
  game never pretends they are human.
- When a real player joins, the AI raccoon in that bed **walks out of the
  front door** rather than vanishing. A pop is a bug the player can see; a
  thirty-second exit is a joke. **Proposal**, cost XS, `Gate 1`.

---

## 8. Summary table

| Item                                    | Gate   | Cost      | Status                 |
| --------------------------------------- | ------ | --------- | ---------------------- |
| Cast, looks, rigs, speech               | Gate 1 | done      | Built                  |
| Personality verbs, reactions, penalties | Gate 1 | S         | Proposal               |
| Personality visible to other players    | Gate 1 | XS        | Proposal               |
| AI roommate walks out on join           | Gate 1 | XS        | Proposal               |
| Persistent identity and save            | Gate 2 | M + 1 wk  | Proposal               |
| Wardrobe and accessory slots            | Gate 2 | M         | Decided shape, unbuilt |
| Six skills                              | Gate 2 | M-L, 3 wk | Proposal               |
| Progression record                      | Gate 2 | S         | Proposal               |
| Face and body sliders                   | never  | —         | Proposed against       |
