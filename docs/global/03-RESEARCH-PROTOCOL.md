# 03 — Research protocol

**Design only. Gate 1 completes and is approved first.**

How a hundred countries get researched without producing a hundred postcards.
This protocol is demonstrated, not just described: `04`, `05` and `06` are
three packs researched under it, with their real sources, real dates, real
confidence grades, and honest gaps.

---

## 1. The sixteen dimensions

One country is researched along sixteen dimensions. They map onto the pack
sections in `02`; the pack is the output, this is the work.

| #   | Dimension             | The question it answers                                       | Pack section     |
| --- | --------------------- | ------------------------------------------------------------- | ---------------- |
| 1   | Cities and settlement | Which cities, how big, how they differ from each other        | `cities`         |
| 2   | Neighbourhoods        | What a district is like to stand in                           | `neighbourhoods` |
| 3   | Housing               | What people live in, with whom, at what cost, on what terms   | `housing`        |
| 4   | Food and drink        | What is eaten, when, where bought, at what price              | `food`           |
| 5   | Clothing              | What people actually wear on a Tuesday, not on a festival day | `clothing`       |
| 6   | Transport             | How people get to work, how they pay, how reliable it is      | `transport`      |
| 7   | Work                  | What jobs are common, what hours, what a shift is worth       | `work`           |
| 8   | Money and prices      | What a basket of everyday things costs, how people pay        | `money`          |
| 9   | Language              | Which languages, where, how people greet each other           | `language`       |
| 10  | Social life           | Where people meet, what is polite, what is rude               | `social`         |
| 11  | Calendar              | Public holidays, festivals, the school and work year          | `calendar`       |
| 12  | Architecture          | Building forms, materials, street furniture, colour           | `architecture`   |
| 13  | Daily rhythm          | The shape of an ordinary day, hour by hour                    | `rhythm`         |
| 14  | Regional diversity    | How the country differs from itself                           | `regions`        |
| 15  | Climate and seasons   | What the weather does to daily life                           | `cities.climate` |
| 16  | Soundscape            | What a street sounds like                                     | `sound`          |

A dimension is **complete** when every required field in its pack section has
a value, a basis, a confidence and at least one source — or a recorded open
question saying why it does not.

---

## 2. The source hierarchy

The founder named the hierarchy. This is it, operationalised, with what each
tier is good for and where it fails.

| Tier                          | Examples                                                          | Good for                                                                | Fails at                                              |
| ----------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------- |
| **1. Official — statistics**  | National statistics agency; central bank; labour ministry         | Population, wages, prices, inflation, housing stock                     | Everyday texture; often two years behind              |
| **1. Official — operational** | Transport authority, city government, civil aviation body         | Fares, networks, timetables, airport layout                             | Anything cultural                                     |
| **1. Official — promotional** | National tourism board                                            | Festivals, landmarks, regional character                                | Systematic optimism; never use for prices or problems |
| **2. Institution**            | Universities, national libraries, museums, broadcasters' archives | History, architecture, language, regional variation                     | Currency of information                               |
| **3. Multilateral**           | World Bank, UN Tourism, ILO, UNESCO, WHO                          | Cross-country comparability, income bands                               | National detail, and figures often lag by 2–3 years   |
| **4. Press**                  | Established national and international news organisations         | What changed this year; what things cost now                            | Single-source claims; headline framing                |
| **5. Community**              | Local blogs, forums, enthusiast references, agency guides         | Lived texture: what renting is actually like, what a commute feels like | Verification; commercial motive                       |

**Rules.**

- A tier-1 source is required for anything numeric that a player will see as a
  claim about the real world (population, a public holiday date, a wage band).
- A tier-5 source may _only_ support texture, and only at `medium` confidence
  at best, and only when at least one other independent source agrees.
- A tourism board is tier 1 for "what festivals exist" and tier 5 for "what
  life is like".
- **Wikipedia is not a source. It is an index of sources.** Follow the
  citation, read the source, cite the source.
- Record `accessedOn` always. The naira moved roughly 1.5 % in two months in
  2026; a figure without a read-date is not a figure.

### How many sources per claim

| Claim type                              | Minimum       | For `high` confidence                             |
| --------------------------------------- | ------------- | ------------------------------------------------- |
| A number shown to the player as fact    | 1 tier-1      | 2 independent, ≥1 tier-1, agreeing within 10 %    |
| A date (holiday, season)                | 1 tier-1      | 2 independent, exact agreement                    |
| A cultural practice                     | 2 independent | 3, including one authored from within the country |
| Regional difference                     | 2 independent | 3, at least one from that region                  |
| Texture (what a street smells like)     | 1             | Not available — texture caps at `medium`          |
| Anything about law, immigration, health | —             | **Not researched for gameplay at all.** See §6.   |

---

## 3. Confidence grading

| Grade     | Rule                                        | What the game may do with it                                                                                                  |
| --------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `high`    | ≥2 independent sources, ≥1 tier 1, agreeing | State it plainly; show it on the country card                                                                                 |
| `medium`  | 1 tier-1 source, or 2 agreeing lower-tier   | Use it; show it without emphasis                                                                                              |
| `low`     | 1 lower-tier source, or sources disagree    | Use it only as flavour; must carry a caveat; never on a card                                                                  |
| `unknown` | Could not verify                            | **Must not ship as fact.** Becomes an open question. The field either takes the global default or the pack stays at `preview` |

"Independent" means different organisations with different methods. Three
news sites all quoting the same ministry release is **one** source.

Where sources genuinely disagree — and they do: Kano's population is reported
anywhere from 4.8 million (urban area) to 17.5 million (metropolitan), see
`04` — the pack records the disagreement in the `caveat`, picks the basis that
matches what the game needs, and states which basis it used. It never quietly
picks the biggest number.

---

## 4. Review

Four steps. A pack cannot reach status `open` without all four.

1. **Self-check.** The researcher runs `tools/packs validate`. Mechanical
   failures are fixed before a human looks.
2. **Second researcher.** Someone who did not write the pack re-derives ten
   random sourced fields from the cited sources. If two of ten fail, the whole
   pack goes back. This is the cheapest real quality control there is.
3. **Country reviewer.** At least one reviewer who lives in the country or is
   from it, reading for the question _"would someone from here recognise
   this, and would they wince?"_ Their verdict per section is recorded in the
   pack. This is a paid engagement, not a favour. Budget in `16`.
4. **Editorial pass.** One person reads every pack for tone consistency,
   twelve-words-or-fewer in-game lines, and the house voice.

A reviewer's rejection of a single section blocks `open` for the whole pack.
The pack can still ship at `preview` with that section defaulted, as long as
the game does not present the rejected material.

---

## 5. Guarding against stereotype

This is the part that most needs to be real work rather than a stated value.
Six concrete mechanisms, all enforceable.

### 5.1 The regional diversity requirement

The pack schema **requires** at least two `regions` entries, each listing what
it genuinely differs by, and the validator rejects a pack where every region
differs only on one axis. A country described as one thing cannot be
published. This directly answers the founder's note that _"countries also
contain different regions, cities, communities and lifestyles."_

Nigeria is researched as six zones, not as Lagos. The United Kingdom is
researched as four nations and distinct English regions, not as London. Japan
is researched with Kansai, Tōhoku and Okinawa present, not as Tokyo.

### 5.2 The ordinary-Tuesday test

Every dimension is researched for an **ordinary day**, and only then for
festivals. A pack where the clothing section is traditional dress and the food
section is celebration dishes has described a tourist brochure, not a life.
The `clothing.everyday` array must have at least four entries before
`clothing.occasion` may have any; the validator checks it.

### 5.3 The three-dish rule

`food.dishes` must carry at least three distinct `region` values. One national
dish standing for a country is the single most common form of this failure.

### 5.4 The negative list

Each pack has `language.dialogueFlavour.avoid` and `sound.avoid`: named things
this pack must never do. Written by the country reviewer, not by us. Typical
entries: a comedy accent; a specific over-used musical motif; a specific
poverty or wealth cliché; a sacred item used as a prop; a real political
symbol. The validator cannot check the content, but the admin panel shows the
avoid-list beside every asset review, so it is in front of whoever approves.

### 5.5 Nothing is derived from another country's pack

A pack may not be created by copying a neighbour's and editing it. The admin
panel has no "duplicate pack" button for this reason. It offers a blank pack
and the global defaults. This is deliberate friction: copying is how a
hundred countries become twenty countries with ninety flags.

### 5.6 Representation of people

Raccoons, not humans, which removes the hardest version of this problem. But
it does not remove it entirely: clothing, hair-equivalents, posture, speech
and names all carry it. The rules:

- Names in a pack come from the pack's own `language` research, never invented
  phonetically.
- No raccoon's model differs by country except in clothing and accessories.
  There is no "Nigerian raccoon". There are raccoons wearing what people in
  Lagos wear on a Tuesday.
- No country's crowd is uniform: a street crowd draws from at least four
  clothing entries, and the `regions` data biases which.
- Poverty and wealth are both present in every country's neighbourhoods, or
  neither is. A pack that has slums only in low-income countries and nice
  flats only in high-income ones fails review.

### 5.7 A thing this protocol deliberately does not do

It does not try to be neutral about contested facts. Where a border, a
capital, a language's status or a territory is disputed, the pack records the
dispute in an `openQuestion` and the game **omits the subject** rather than
picking a side. ROOMATE's world map is a stylised play-space, not an atlas:
the islands float (`docs/refs/global/01`), the pins are approximate, and no
boundary is drawn. That is a design decision with a political purpose, and it
should be stated to the founder rather than discovered in a news cycle.

---

## 6. What is never researched for gameplay

Hard stop. These are not in the protocol at any confidence level:

- **Immigration law, visa requirements, eligibility, fees, processing times.**
  The documentation simulation invents everything. See `08`.
- **Medical, legal, tax or financial advice** of any kind.
- **Current political situations, conflicts, elections, leaders.**
- **Crime rates, safety ratings, travel warnings.** A game that tells players
  which countries are dangerous is making a claim it cannot stand behind.
- **Religious practice as a mechanic.** Religious _festivals_ appear in the
  calendar because they shape the public year; religious observance is never a
  need bar, a quest objective or a scored behaviour.

---

## 7. Effort, honestly

Measured on the three packs in this set, researched to the standard above.

| Stage                                     | Hours per country |
| ----------------------------------------- | ----------------- |
| Desk research across sixteen dimensions   | 14–22             |
| Writing the pack and sourcing every field | 8–12              |
| Second-researcher verification            | 3–4               |
| Country reviewer engagement               | 3–6 (paid)        |
| Editorial pass and fixes                  | 2–3               |
| **Total per country**                     | **30–47 hours**   |

A hundred countries is therefore **3,000 to 4,700 hours of research alone**,
before any art or engineering. At one full-time researcher that is roughly two
to three years. At five researchers in parallel, six to nine months, with a
reviewer-recruitment problem in a hundred countries.

That number is the single most important sentence in this document set, and it
is why `15-GATE-PLAN.md` ships ten open countries and ninety listed, and why
`16-RISKS.md` puts research load as risk number one.

---

## 8. The three worked packs

| Pack                | Overall confidence | Where it is weak                                                                                                               |
| ------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `04` Nigeria        | Medium             | Population figures contested by a factor of three; no reliable 2026 price basket from a tier-1 source; no country reviewer yet |
| `05` United Kingdom | Medium-high        | Strongest statistics of the three (ONS, GOV.UK); weak on non-London regional texture; no reviewer yet                          |
| `06` Japan          | Medium             | Strong on wages and holidays; rents only from commercial portals, which disagree by 40 %; no reviewer yet                      |

**None of the three has had a country reviewer.** Under this protocol all
three are therefore at `preview`, not `open`. That is the protocol working,
and it should not be waived to make a demo look finished.
