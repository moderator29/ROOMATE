# COUNTRY_MANAGEMENT — running a hundred destinations as an authoring job

Written 2026-12-05 by Agent A11. **Design only. Gate 1 first** — see
`README.md` in this folder.

The founder's architectural instruction is the one this file serves: _do not
build a hundred separate games; build one ROOMATE engine with a hundred
configurable country worlds._ Country management is the tool that makes adding a
country a day of authoring rather than a sprint of engineering.

The pack's schema and the research protocol are not defined here. They live in
`docs/global/02-COUNTRY-PACK-SCHEMA.md` and
`docs/global/03-RESEARCH-PROTOCOL.md`, with worked examples in `04`, `05` and
`06`. This file covers the tool and the lifecycle around them.

---

## 1. The lifecycle of a country

```
Listed ──> In research ──> Draft ──> In review ──> Approved ──> Playable
                                 ^                                 │
                                 └──────── changes ────────────────┘
                                                                   │
                                                        Paused ────┘──> Retired
```

| State           | What it means for a player                                                                                                                      | Who moves it            |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| **Listed**      | Appears on the world map as a future destination, with a short written line and no date. Never "coming soon" filler, per `CLAUDE.md` section 6. | WA creates              |
| **In research** | Unchanged for the player. A researcher is filling the sixteen dimensions.                                                                       | CA or CM                |
| **Draft**       | Unchanged for the player. The pack exists and validates but has not been reviewed.                                                              | CA or CM                |
| **In review**   | Unchanged for the player. A reviewer is checking sources, confidence and tone.                                                                  | Submitted by author     |
| **Approved**    | Unchanged for the player, until published.                                                                                                      | WA                      |
| **Playable**    | Travellable, with at least one open city.                                                                                                       | WA publishes            |
| **Paused**      | Visible, not travellable; players already there can finish and leave. Used for a live problem.                                                  | WA, single action       |
| **Retired**     | Removed from the map. Players with property or progress there keep it, and the records stay.                                                    | SA plus second approver |

**A country is never deleted.** Retiring hides it; the pack, its research and
its audit history remain. A player who lived there keeps their history, their
possessions and their travel record, because the founder's rule is that
travelling never erases progression and retiring a destination is a stronger
version of the same promise.

---

## 2. The hundred-country reality

The founder's brief asks for a hundred researched countries. Honestly: research
to the standard the brief itself sets — sixteen dimensions, every value sourced
and dated and graded — is roughly two to three years of one person's full-time
work. It is also being asked for before one flat has been approved.

So the tool is built for a catalogue of a hundred and a **pipeline**, not a
hundred finished packs:

- All hundred exist as **Listed** from the first day the world map ships. The
  map is honest about which are playable.
- Ten are deep at launch. The rest are promoted as research clears review.
- The panel's country list shows, for each country, its state, its research
  completeness as a percentage of the sixteen dimensions, its lowest confidence
  grade, and the date of its oldest source. That last column is the one that
  stops a pack rotting quietly.

The alternative — a hundred shallow packs with the flag swapped — is exactly
what requirement 1 of the brief forbids, and it is also the thing players
notice first.

---

## 3. What the tool shows

**The country list.** All hundred, filterable by state, region, assigned
administrator, research completeness and staleness. Sortable by player
population. This is the screen a World Administrator lives in.

**The country record.** One country, with tabs:

| Tab       | Contents                                                                   |
| --------- | -------------------------------------------------------------------------- |
| Overview  | State, administrators, population, open cities, last published             |
| Research  | The sixteen dimensions, each with its sources, dates, confidence and notes |
| Pack      | The nineteen pack sections, edited as forms, not as raw JSON               |
| Cities    | City and neighbourhood records; open and closed; capacity                  |
| Culture   | Food, clothing, festivals, greetings, music, décor, etiquette              |
| Economy   | Cost-of-living multiplier, local price overrides, wage bands               |
| Jobs      | The employment catalogue for this country                                  |
| Housing   | Property types, rent and purchase bands, availability                      |
| Airport   | Stages present, their tuning, terminal variant, retail slots               |
| Documents | Invented visa categories, eligibility, processing tuning                   |
| Assets    | The bundle, its size against budget, its licence records                   |
| Strings   | Localisation status for this country's content                             |
| History   | Every change set that has touched this country                             |

**The provenance panel.** Beside every country-specific value: its source, the
date of that source, its confidence grade, and whether it is a researched fact
or a gameplay adaptation. The field cannot be saved without them, and a value
whose source is older than the staleness threshold is flagged for re-check
rather than silently trusted.

---

## 4. Cities and neighbourhoods

A country holds cities; a city holds neighbourhoods. Both are records in the
pack, not code.

- A city may be **open** or **closed** independently of its country's state, so
  a country can ship with one city and grow.
- A neighbourhood carries its housing stock, its local businesses, its
  transport links and its spawn points.
- A city has a soft **capacity**. Beyond it, new arrivals are routed to another
  instance rather than refused, and the panel shows when a city is persistently
  over capacity so that another instance or another neighbourhood can be opened.

Opening a city is a change set like any other. Closing one is too, except that
the panel first shows how many players currently have a home, a job or an active
tenancy there, and will not proceed until that has been acknowledged.

---

## 5. Adding a new country, start to finish

1. **Create.** A World Administrator creates the country in **Listed**. It needs
   only a name, a region and a line of map copy.
2. **Assign.** A Country Administrator is assigned. Their scope now includes it.
3. **Research.** The sixteen dimensions are filled, each entry with its source.
   The completeness figure climbs. Nothing is player-visible.
4. **Author the pack.** The nineteen sections are filled from the research.
   Values that are gameplay adaptations are marked as such and say what they
   were adapted from.
5. **Assets.** The content manager assembles the bundle, within budget, with
   licences recorded.
6. **Strings.** Player-visible copy is authored in the source language and
   queued for translation.
7. **Submit.** One change set. Automated checks run: schema, provenance,
   reserved terms, economy bands, budgets, licences, references.
8. **Review.** A reviewer who is not the author reads the diff and the sources.
   A cultural reviewer with knowledge of the country reads the culture and
   language sections — this is a human step and there is no automating it.
9. **Playtest.** The pack is published to a staging environment and played. The
   result attaches to the change set.
10. **Approve and publish.** The country becomes **Playable** with its first
    open city.
11. **Watch.** For the first fortnight the panel surfaces the country's own
    metrics: arrivals, retention, economy behaviour, crash rate, reports.

Steps 3 to 8 are the expensive ones. Steps 1, 2, 10 and 11 are minutes. That
ratio is the whole argument for the pipeline in section 2.

---

## 6. The things that go wrong, and what the tool does about them

| Problem                                      | Control                                                                                               |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| A stereotype ships as a fact                 | Provenance is a required field; a cultural reviewer is a required approver for culture sections       |
| A pack goes stale                            | Oldest-source date is a column on the country list and a scheduled re-check                           |
| A country is published with a broken economy | Price bands, and a fortnight of watched metrics                                                       |
| A city fills up                              | Soft capacity, instance routing, an over-capacity alert                                               |
| A country has to be pulled                   | Pause is one action and does not need a second approver; nobody loses anything                        |
| A retired country's players are stranded     | Retirement keeps records, property and history; the player is relocated with their possessions intact |
| One administrator quietly rewrites a country | Every edit is a change set, reviewed by someone else, in the audit log                                |
