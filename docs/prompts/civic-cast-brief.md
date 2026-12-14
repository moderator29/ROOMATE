# The prompt to paste into ChatGPT: our own civic world, and its cast

> Written 8 December for the founder, after he asked for a prompt that
> invents the civic system in **our** world — our raccoons — so that what
> comes back can go straight through the Meshy pipeline as characters with
> movement.
>
> Everything below the line is the prompt. Copy from `=== COPY FROM HERE ===`
> to `=== COPY TO HERE ===` and paste it whole. Paste the result back to
> Claude Code and it becomes T-pose sheets, then `.glb` characters with
> clips.
>
> **Why it is shaped like this.** The prompt has to produce two things at
> once: the fiction (a civic body that is ours and belongs to no country),
> and, for each character, an image prompt that generates a T-pose our
> pipeline can actually eat. A beautiful character sheet in any other pose
> is 33 credits wasted, so the T-pose block is fixed text that must be
> repeated verbatim per character.
>
> **The budget is real.** 378 of 600 Meshy credits are spent. 222 remain.
> A character you only meet costs 33 (model 15, rig check 1, rig 5, four
> clips at 3). So **six characters, and no more**, until the founder tops it
> up. The prompt asks for exactly six.

---

=== COPY FROM HERE ===

You are a character and world designer working on **ROOMATE: Life in the
Trenches**, a cosy 3D life simulation game where stylised cartoon raccoons
share a flat in a city. I need you to invent one part of its world and then
write the image prompts that will generate its characters.

## The world you are inventing

The game needs a **civic system**: the people who turn up when something
goes wrong in the city, and the places they take you. Right now the game has
none, and I will not borrow any real country's.

**This is the hard rule and everything else bends to it.** ROOMATE is played
everywhere in the world. It must not contain any real country's police
force, uniform, rank, badge, vehicle livery, legal procedure, court, flag,
crest, motto or place name. No real-world insignia of any kind, and no logos.
Someone playing this anywhere on earth should recognise the _idea_ — someone
official turned up, there were consequences — without recognising their own
country, or anybody else's. Invent it the way the game's money is invented:
the currency is simply the **Coin**, and that is all it is.

Avoid, as examples of what not to do: any real rank name, any real emergency
number, any real uniform colour scheme tied to a nation, anything that reads
as a specific continent, and any word that is a real force's actual name.
Invent plain, warm, slightly funny words instead.

## The tone, which matters as much as the rule

ROOMATE is **comic and warm**. It is about sharing a flat with people who
annoy you. Nothing here is grim, frightening, violent or punishing. Getting
in trouble in this city is **embarrassing, expensive, and it leaves the
washing up to somebody else.** The worst outcome is an inconvenience the
household has to work around together, and a story everyone retells.

Think of the officials as exasperated civil servants with clipboards and bad
coffee, not as a threat. They are characters you could like.

Nothing you write may be graphic, cruel, or about punishment. No weapons, no
restraints, no cells that read as frightening, nothing about harm to anyone.
If a scene would be upsetting to watch, rewrite it as funny and tedious
instead — a long wait on a hard bench, a form in triplicate, a lost shoe.

## The characters are raccoons

Every character in this world is a **stylised cartoon raccoon**, the same
species and build as the ones already in the game. They are not humans and
not any other animal. They differ from one another by **clothing, colour and
props only** — never by body shape, and never by anything that marks a
nationality.

## What to produce

### Part 1 — the civic world, in about 400 words

1. **The name of the civic body.** Invented, plain, warm, faintly comic.
   Two or three words at most. It must not be, or resemble, any real force's
   name.
2. **Three or four roles within it**, with invented title names. For each:
   one line on what they actually do, and one line on how they behave —
   their manner, what annoys them, what they say too often.
3. **The invented procedure, in five steps.** What actually happens from
   "something went wrong in the flat" to "it is over". Keep every step
   boring and bureaucratic rather than frightening. Name the steps.
4. **The two places** this happens in: a front desk somewhere, and a room
   where you wait. Describe each in three lines — what a player sees, what
   is on the walls, what makes it funny rather than bleak.
5. **The invented uniform.** Colours, garment shapes, what they carry. It
   must read as "official" to anyone, anywhere, while matching no real
   force. No badges with crests; invent a simple non-heraldic mark instead
   and describe it in one line.
6. **Three consequences** a household might face, each one inconvenient and
   funny rather than severe, and each one something the other flatmates have
   to work around.

### Part 2 — the same, for a school

The game also wants a place of learning: classes, examinations, assignments,
friendships, graduation. Same rules — invented, global, no real institution,
no real qualification name, no real uniform. In about 200 words give me: the
name of the place, two staff roles, what a day there is actually like, and
three things a student character does that would be funny to watch.

### Part 3 — SIX characters, and this is the part I will build from

Give me **exactly six characters** drawn from Parts 1 and 2 together. Choose
the six that would do the most work in a game: the ones a player would
actually meet and remember. Mix the civic roles and the school roles.

For each of the six, give me **all** of the following, in this order:

1. **`id`** — one lowercase word, no spaces, no punctuation. It becomes a
   filename.
2. **Name** — the character's title in the game, in the style of the
   existing cast: _The Boss_, _The Bill-Payer_, _The Freeloader_, _The
   Delivery Rider_, _The Shopkeeper_, _The Caretaker_, _The Meter Man_. Note
   the pattern: "The" plus a role, never a personal name.
3. **Who they are** — two sentences, in the game's warm comic voice.
4. **One line they say too often** — twelve words or fewer, funny, and
   containing no real place, brand or country.
5. **Outfit** — the exact garments and their colours, written so an artist
   could paint it without asking a question. Remember: official-looking but
   belonging to no real force.
6. **The image prompt** — see the next section. This is the important one.

### How to write each image prompt

Every image prompt must be a single paragraph, and it must **begin and end
with the fixed text below, word for word**, with only the middle swapped for
that character's own description. Do not improve the fixed text, do not
shorten it, do not reorder it. It exists because the image has to be fed to a
3D-model generator, and a picture in any other pose is unusable.

**Fixed opening, use verbatim:**

> Full body front-facing T-pose character sheet of a single stylised cartoon
> raccoon standing upright with both arms stretched straight out horizontally
> to the sides, palms down, legs straight and slightly apart, facing the
> camera directly. Plush toy-like 3D render, soft even studio lighting, no
> harsh shadows, pure plain white background, no floor, no shadow beneath,
> no text, no logos, no watermark, no border. The raccoon has an oversized
> rounded head, large rounded ears, a dark grey-brown eye mask over pale
> cream cheeks, a small dark nose, a short muzzle, a chunky ringed bushy
> tail, short stubby arms and legs, and soft rounded paws. Muted natural
> grey-brown fur.

**Then the character's own middle**, two or three sentences: the outfit, its
colours, anything they carry, and their expression. This is the only part
that changes between characters.

**Fixed close, use verbatim:**

> Centred in frame, whole body visible including feet and the tip of the
> tail, nothing cropped, symmetrical pose, arms fully extended and clearly
> separated from the body, single character only, no props floating in the
> background.

### Three things that will get a character rejected

- **The pose is anything but a straight T-pose.** Arms down, arms bent, a
  three-quarter turn, an action pose, or arms touching the body all make the
  image useless, and each wasted character costs real credits.
- **Anything that places it in a real country.** A real uniform, a real
  crest, a flag, a real place name, a real rank, a real brand.
- **Anything with text on it.** No badge numbers, no signage, no lettering
  anywhere in the image, including on clothing.

## How to lay out your answer

Part 1 as prose. Part 2 as prose. Part 3 as six clearly separated blocks,
each with the six numbered fields above, with the image prompt last and set
apart so it can be copied on its own in one piece.

Do not ask me any questions first. Make every choice yourself, and if
something is ambiguous, choose the funnier and more ordinary option.

=== COPY TO HERE ===

---

## What happens when you paste the answer back

1. Claude Code reads the six image prompts and checks each against the rules
   above — pose, neutrality, no text — **before** anything is generated,
   because a rejected character is 33 credits gone.
2. You generate the six images (ChatGPT's own image tool is fine) and send
   them over. They go into `docs/refs/characters/roster/` as
   `tpose-09-<id>.png` onwards.
3. Each becomes a job in `tools/meshy/make-characters.ts` on the **`met`**
   tier: the four clips a character you _meet_ actually plays — `idle`,
   `walk`, `lean`, `stand-use`. 33 credits each, 198 for all six, against
   222 remaining. That is the whole budget, so six is the number.
4. Meshy returns a rigged, animated `.glb` per character. They are
   normalised to 1.1 m with the feet on the floor, held to the model
   contract, and they can stand behind a counter, walk a pavement and serve
   you.

**What this does not do, and should not be mistaken for.** It produces a
cast and a world on paper. It does not build hospital visits, arrests or
school terms — those need the **scene** primitive, and that work is assessed
and deliberately not scheduled in `docs/LIFE-EVENTS.md`. Characters are the
cheap half and they are reusable whatever gets built later; a shopkeeper who
stands behind a counter is useful on day one. The expensive half stays shut
until the founder opens it.
