# 04 — Worked pack: Nigeria (`ng`)

**Design only. Gate 1 completes and is approved first. This pack is not built,
not published, and not approved.**

Researched 2026-12-05 against the protocol in `03-RESEARCH-PROTOCOL.md`.
Status under that protocol: **`preview`, not `open`** — no country reviewer
has read it, which the protocol makes a blocker for `open`. Overall
confidence: **medium**.

Nigeria is the founder's own worked example (`docs/refs/global/11`: _"a player
in Lagos gets invited to London"_), so it is the first pack.

---

## Section 19 first: provenance summary

|                            |                                          |
| -------------------------- | ---------------------------------------- |
| Researched by              | Agent A5, 2026-12-05, desk research only |
| Reviewers                  | **None.** Blocking for `open`.           |
| Open questions             | 4, of which 2 blocking                   |
| Confidence                 | high 3 · medium 14 · low 9 · unknown 4   |
| Freshest source            | 2026-11-02 (official exchange rate)      |
| Oldest load-bearing source | 2024-07-19 (minimum wage commencement)   |

**Blocking open questions**

1. **Population basis is contested by a factor of three.** Kano is reported at
   4.84 m (urban area, Worldometer 2025), 16.25 m (National Population
   Commission, cited by Daily Trust, early 2026) and 17.51 m (metro, World
   Population Review). The sources do not state which boundary they use.
   Until a tier-1 NBS or NPC publication is read directly, the pack uses the
   **urban-area** basis for every city so the three are comparable, and says
   so on the card.
2. **No tier-1 2026 price basket.** The Nigerian Bureau of Statistics
   publishes a CPI, but I did not reach the release. Every coin price below is
   `adapted`, derived from the wage anchor, not from observed prices.

**Non-blocking open questions**

3. Lagos BRT and _danfo_ ridership: no 2026 figure found from LAMATA.
4. Current inflation rate: not found in the time available.

---

## 1. Identity

| Field       | Value                                                                                                                                          | Basis      | Conf. |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----- |
| `countryId` | `ng`                                                                                                                                           | studio     | —     |
| `name.en`   | Nigeria                                                                                                                                        | researched | high  |
| `region`    | africa                                                                                                                                         | studio     | —     |
| `emblem`    | primary `#1f7a4d`, secondary `#f3f6f3`, motif `kente-chevron` — **proposal**: a neutral green/white pair and an abstract motif, _not_ the flag | invented   | —     |
| `status`    | `preview`                                                                                                                                      | —          | —     |

**Why no flag.** `02 §4` replaces flags with a colour pair and an abstract
motif across all hundred countries. A flag on a shop sign in a cartoon is a
political object; a green-and-white chevron is a mood. This is a proposal and
the founder may overrule it, but the reference boards (`docs/refs/global/01`)
already lean on flags and I think that is the weakest idea in them.

## 2. Cities

Six cities. Two open at first release, four listed.

| City          | Status | Population (urban basis)                                           | Climate band                 | Price idx | Wage idx |
| ------------- | ------ | ------------------------------------------------------------------ | ---------------------------- | --------- | -------- |
| Lagos         | open   | ~12.8 m _(Worldometer 2025 urban; other sources give 14.8–15.4 m)_ | tropical savanna             | 1.00      | 1.00     |
| Kano          | open   | ~4.8 m _(urban basis; see open question 1)_                        | tropical, long dry season    | 0.72      | 0.78     |
| Abuja         | listed | not verified                                                       | tropical, highland-moderated | 1.15      | 1.20     |
| Port Harcourt | listed | not verified                                                       | tropical, very wet           | 0.95      | 1.05     |
| Ibadan        | listed | not verified                                                       | tropical savanna             | 0.70      | 0.72     |
| Enugu         | listed | not verified                                                       | tropical savanna             | 0.68      | 0.75     |

- Population: `basis: researched`, `confidence: low`, caveat as above.
  Sources: Worldometer (community/press tier, accessed 2026-12-05); Daily
  Trust reporting NPC figures (press, 2026); World Population Review.
- Price and wage indices: `basis: invented`. These are game-balance numbers
  anchored to the wage figure in section 8, not observed price data.
- Climate: `basis: researched`, `confidence: medium`, from general
  climatological classification; the north–south wet/dry contrast is the
  load-bearing fact and it is well attested.

**Seasons, which matter more here than temperature.** Two, not four: a wet
season and a dry season, and their timing differs north to south. In the
south the wet season is long (roughly March to October); in the far north it
is short (roughly June to September) and the dry season brings the harmattan,
a dusty north-easterly wind. `confidence: medium`. In game this drives the
`rhythm` lighting, the street dust material, and whether an outdoor event is
rained off.

## 3. Neighbourhoods

Lagos, four at first release. **Deliberately not all the same income band**
(`03 §5.6`).

| Neighbourhood | Character | Density   | Rent × | Venues                                                         |
| ------------- | --------- | --------- | ------ | -------------------------------------------------------------- |
| Yaba          | student   | high      | 0.9    | flat, market, street-food, café, transport hub, tech workplace |
| Oshodi        | market    | very-high | 0.7    | market, street-food, transport hub, workshop, flat             |
| Lekki         | high-rise | medium    | 2.1    | flat, supermarket, restaurant, gym, office, waterfront         |
| Ebute Metta   | old-town  | high      | 0.8    | flat, market, place of gathering, rail halt, workshop          |

Kano, two: a walled-old-town district and a modern commercial district.
`basis: adapted`, `confidence: low` — the _characters_ are researched in
outline, the specific selection is a game-design choice and the names must be
checked by a Lagos and a Kano reviewer before publication.

## 4. Housing

| Field                             | Value                                                                                                                             | Basis      | Conf.  |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------ |
| Common dwellings                  | self-contained one-room ("self-con"); "face-me-I-face-you" shared-corridor compound; two- and three-bedroom flat; family compound | researched | medium |
| Who you live with                 | family, often extended; or unrelated sharers in a compound                                                                        | researched | medium |
| Typical occupants per shared unit | 3–6                                                                                                                               | adapted    | low    |
| Up-front cost                     | **a year's rent in advance is common**, plus agent and agreement fees                                                             | researched | medium |
| Guarantor required                | sometimes, informally                                                                                                             | researched | low    |
| Utilities                         | mains electricity is **unreliable**; generators and inverters common; water often from a borehole                                 | researched | medium |

**The year-in-advance rule is the single most game-relevant housing fact in
this pack.** It changes the economy loop completely: in the United Kingdom
rent is a weekly drip, in Nigeria it is a cliff. A player in Lagos saves for
months and then pays once. That is a better game than a different rent number,
and it is a researched difference, not an invented one.

**Unreliable power is the second.** An electricity outage is already in the
founder's random-event list (`docs/VISION.md §8`). In Nigeria it should be
frequent and should make a generator a desirable purchase; in Japan it should
be rare and alarming. One event, two countries, completely different texture,
no new code. This is exactly what the pack system is for.

Sources: Nigerian rental practice is widely reported across tier-4 and tier-5
sources; I did not reach a tier-1 housing survey. `confidence: medium` on the
practice, `low` on any number.

## 5. Food and drink

Eleven dishes at first release, spanning at least three regions, as `03 §5.3`
requires.

| Dish                         | Region                     | Kind               | Note                                                                                                             |
| ---------------------------- | -------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Jollof rice                  | national                   | celebration / home | Described by multiple sources as effectively the national dish                                                   |
| Suya                         | national (northern origin) | street             | Spiced grilled meat                                                                                              |
| Moin-moin                    | national                   | home               | Steamed bean pudding                                                                                             |
| Pepper soup                  | national                   | home               |                                                                                                                  |
| Tuwo shinkafa                | north                      | staple             | Thick rice-flour "swallow", Hausa-associated                                                                     |
| Miyan kuka                   | north                      | staple pairing     | Baobab-leaf soup                                                                                                 |
| Masa                         | north                      | breakfast / snack  | Pan-fried rice cake                                                                                              |
| Àmàlà with ewédú and gbẹ̀gìrì | south-west                 | staple             | Yam-flour swallow with jute-leaf and bean soups                                                                  |
| Banga soup                   | south / mid-west           | staple             | Palm-nut soup; attributed to Urhobo (Delta) by one source, also known as Atama soup in Cross River and Akwa Ibom |
| Egusi soup                   | national                   | home               | Melon-seed soup                                                                                                  |
| Zobo                         | national                   | drink              | Hibiscus drink                                                                                                   |

`basis: researched`, `confidence: medium`. Sources are mostly tier 4 and 5
(Nigerian national press food coverage, recipe references, travel writing),
accessed 2026-12-05; the regional attributions agree across at least two
sources each, but ethnic attribution varies by source and must be checked by a
reviewer. One source's broader summary — northern cuisine leaning on grains
and dairy, southern on oils, seafood and complex soups, with the Middle Belt
combining both — is used as the shape of the food section and is graded
`medium`.

**Meals.** Three, with the evening meal the largest, and street food a real
part of the working day rather than a treat. `confidence: low`.

**Prices.** All `basis: adapted`. Derived from the wage anchor so that a
street snack is roughly 1/40th of a shift's pay, which is a game balance
choice. No observed price data.

## 6. Clothing

Everyday first, as `03 §5.2` requires.

| Slot     | Everyday                                                                            | Occasion                                                      |
| -------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Men      | shirt and trousers; polo shirt; in the north, a long tunic over trousers            | agbádá; a tailored two-piece in printed cloth                 |
| Women    | blouse and wrapper; dress; trousers and top                                         | ìró and bùbá; a tailored gown in printed cloth; gèlè head-tie |
| Workwear | uniform polos for retail and delivery; high-visibility for site work                | —                                                             |
| Weather  | very little cold-weather wear; sun and rain cover; dust protection in the harmattan | —                                                             |

`basis: researched`, `confidence: low-to-medium`. The everyday entries are
high-confidence in the sense that ordinary clothing is ordinary clothing; the
named occasion garments are attested across multiple sources but their
regional and ethnic associations are exactly the kind of detail this pack
should not assert without a reviewer. Flagged.

`clothing.regionalNote`: northern and southern everyday dress differ
substantially, and a single "Nigerian outfit" would be a stereotype. The
crowd generator must draw from at least four entries weighted by the city's
region.

## 7. Transport

| Mode                      | Fare feel   | Reliability | Pay with          | Note                                   |
| ------------------------- | ----------- | ----------- | ----------------- | -------------------------------------- |
| Walking                   | free        | —           | —                 |                                        |
| _Danfo_ minibus           | cheap       | unreliable  | cash              | The default for most journeys in Lagos |
| BRT (rapid bus)           | cheap       | variable    | stored-value card |                                        |
| _Keke_ three-wheeler      | cheap       | variable    | cash              | Short hops                             |
| Motorcycle taxi           | cheap, fast | variable    | cash              | Restricted in parts of Lagos           |
| Ride-hail                 | mid         | steady      | app               |                                        |
| Blue Line / Red Line rail | cheap       | steady      | stored-value card |                                        |
| Lagoon ferry              | mid         | variable    | card / cash       |                                        |

Rail is the best-sourced item here. The Lagos Blue Line carried about
3.5 million passengers in 2025 with daily ridership around 15,000, per the
state transport commissioner reported in Nigerian national press, May 2026;
Lagos expanded its rail master plan to eleven lines in July 2026; the Red Line
has a stated _capacity_ of 500,000 passengers a day, which is a capacity
figure and not a ridership figure, and the pack records it as such.
`confidence: medium`.

Danfo and BRT ridership: **unknown**. Open question 3. In game this does not
block anything — the mode exists, the fare is a game number — but the pack
does not claim a figure.

**Traffic is a mechanic, not a backdrop.** Lagos commuting time should be the
longest of the three packs and should vary by hour from the `rhythm` section,
so that leaving at the wrong time genuinely costs the player a shift.
`basis: adapted`.

## 8. Work

| Job                  | Sector    | Entry          | Note                                                  |
| -------------------- | --------- | -------------- | ----------------------------------------------------- |
| Market trader        | informal  | none           |                                                       |
| Street-food cook     | food      | short training |                                                       |
| Ride-hail driver     | transport | licence        |                                                       |
| Delivery rider       | transport | none           |                                                       |
| Retail assistant     | retail    | none           |                                                       |
| Tailor               | trades    | qualification  | A real and common trade, not a quaint one             |
| Office assistant     | office    | short training |                                                       |
| Junior developer     | tech      | qualification  | Yaba's tech cluster is real and is good game material |
| Teacher              | education | qualification  |                                                       |
| Hairdresser / barber | trades    | short training |                                                       |

**Wage anchor.** The national minimum wage is ₦70,000 per month, effective
19 July 2024 under the National Minimum Wage (Amendment) Act 2024, and still
the federal rate through 2026, with a government review under discussion as of
June 2026 and union demands considerably higher. Several states pay above it
(reported: Lagos and Rivers at ₦85,000, Imo at ₦104,000); a military pay rise
to ₦187,000 was reported in August 2026. `confidence: high` — two independent
sources (WageIndicator citing the Act; Trading Economics) agree on ₦70,000,
and the review is corroborated by national press.

This number is **never shown to the player**. It sets `work.wageAnchor.index`,
which sets how many coins a shift pays relative to a week's rent. That ratio
is the thing the player feels.

## 9. Money and prices

| Field                     | Value                                                                                                                                         |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Local unit (flavour only) | naira, symbol ₦, minor unit kobo                                                                                                              |
| Price index               | 1.00 (this pack is the baseline)                                                                                                              |
| Payment habits            | cash still significant; bank transfer very widely used; card and mobile growing. `confidence: low` — not sourced to a tier-1 payments report. |

**The exchange rate is deliberately not in the pack.** For the record, the
naira traded at ₦1,347.94 per US dollar on 2 November 2026 at the official
market, from ₦1,346.26 the previous session, with a parallel-market premium
reported around ₦81 in September 2026. The rate moved roughly 1.5 % in two
months. That volatility is precisely the argument in `01 §4.6` for one coin
and a price index: a game cannot carry a number that moves daily and that the
studio does not control.

## 10. Language

| Language        | Role                | Where                                       |
| --------------- | ------------------- | ------------------------------------------- |
| English         | official            | nationwide, in administration and education |
| Nigerian Pidgin | widely spoken       | nationwide, informal                        |
| Hausa           | national / regional | predominantly the north                     |
| Yoruba          | national / regional | predominantly the south-west                |
| Igbo            | national / regional | predominantly the south-east                |

Nigeria has an extremely large number of languages; sources citing Ethnologue
between 2017 and 2024 give roughly **515 to 525 living languages**, with the
variation driven by an unresolved dialect-or-language debate. Hausa has the
largest speaker base when second-language speakers are counted (one source
cites over 80 million). `confidence: medium` on the range, `low` on any single
figure.

**Greetings.** The pack carries at least two per major language with a
register and a time-of-day, each with a romanisation and a gloss, and every
one needs a native-speaker check before publication — currently all
`confidence: low` and marked. Greeting an elder differently from a peer is
widely attested and is a genuinely good mechanic: see `14-BEYOND-THE-BRIEF`
idea 6.

`dialogueFlavour.avoid` (to be written by the reviewer, draft): no phonetic
spelling of Pidgin for comedy; no "scam email" reference of any kind, ever; no
treating English fluency as a character trait.

## 11. Social life

| Custom                   | Note                                                                            | Conf.                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Greeting is not optional | Walking past without greeting reads as rude; greeting elders carries extra form | medium                                                                                                             |
| Hosting means feeding    | A visitor is fed; refusing food can read as a slight                            | medium                                                                                                             |
| Owámbè                   | Large, elaborate, music-heavy celebrations, especially in the south-west        | medium                                                                                                             |
| Time                     | Social events commonly start later than stated                                  | low — widely repeated, and exactly the kind of claim that becomes a stereotype if overplayed. Marked for reviewer. |

That last row is a worked example of the protocol doing its job. It is widely
repeated in popular sources, it is the sort of thing a game would reach for,
and it is `low` confidence with a reviewer flag — so under `02 §5` it may be
flavour at most and may not appear on the country card.

## 12. Calendar

Thirteen federal public holidays in 2026, with a split that matters for the
game: fixed-date holidays are set by the Public Holidays Act, while the major
Muslim holidays are **declared by the Minister of the Interior after the moon
is sighted**, so their dates are announced rather than scheduled.

| Holiday          | 2026 date                | Rule kind                |
| ---------------- | ------------------------ | ------------------------ |
| New Year's Day   | 1 January                | fixed                    |
| Eid al-Fitr      | 19–20 March _(declared)_ | observed                 |
| Good Friday      | 3 April                  | observed (Easter-linked) |
| Easter Monday    | 6 April                  | observed                 |
| Workers' Day     | 1 May                    | fixed                    |
| Eid al-Adha      | 27–28 May _(declared)_   | observed                 |
| Democracy Day    | 12 June                  | fixed                    |
| Eid el-Maulud    | ~25 August _(declared)_  | observed                 |
| Independence Day | 1 October                | fixed                    |
| Christmas Day    | 25 December              | fixed                    |
| Boxing Day       | 26 December              | fixed                    |

`confidence: medium`. Sources: the Federal Ministry of Interior's own holiday
announcements (tier 1, accessed 2026-12-05) for Eid al-Fitr and Eid al-Adha;
Nigerian national press for the rest. **Caveat recorded in the pack:** one
press source placed Eid al-Adha in June, contradicting the ministry's late-May
declaration; the ministry is taken as authoritative. States may add holidays
the federal list does not carry.

**The moon-sighting rule is a design gift.** It gives Nigeria a holiday type
no other pack in this set has: a date that is _announced a day or two before_.
In game, that becomes a notice board, a rumour among roommates, and a shop
that shuts at short notice. One rule kind in the schema (`observed`), real
texture, nothing invented.

## 13. Architecture

| Form                                         | Storeys | Materials                                       |
| -------------------------------------------- | ------- | ----------------------------------------------- |
| Compound bungalow                            | 1       | rendered block, corrugated metal roof           |
| Shared-corridor block ("face-me-I-face-you") | 1–2     | rendered block, metal roof, outdoor shared yard |
| Mid-rise flat block                          | 3–6     | concrete frame, rendered infill, balconies      |
| Lekki-style tower                            | 8–25    | concrete and glass                              |
| Market shed and lock-up                      | 1       | steel frame, corrugated sheet, painted shutters |
| Walled old-town compound (Kano)              | 1–2     | earth and render, flat roof                     |

Street furniture: generator housings, water tanks on frames, satellite
dishes, hand-painted shop signage, roadside umbrellas, plastic chairs.
`basis: researched`, `confidence: medium` from photographic and press
sources. The **hand-painted signage** is the single most distinctive
low-poly-friendly detail and should drive the Lagos street kit.

Palette proposal (to be checked against `docs/refs/global/07`'s toy-city
treatment, not against photographs): warm render ochres and pale blues,
rust-red metal roofs, strong saturated signage colours, red laterite dust at
ground level.

## 14. Daily rhythm

Proposal, `basis: adapted`, built from the transport and work sections rather
than from a time-use survey (none found).

| Hours | Street                                                    | Light         |
| ----- | --------------------------------------------------------- | ------------- |
| 04–06 | quiet, early commuters, call to prayer in northern cities | dawn          |
| 06–09 | packed, the worst commute of the day                      | bright        |
| 09–13 | busy, markets at full tilt                                | bright        |
| 13–16 | busy, hottest part of the day, slower                     | bright        |
| 16–20 | packed, the second commute, street food trade peaks       | golden → dusk |
| 20–23 | busy, social, generators audible                          | dark          |
| 23–04 | quiet                                                     | dark          |

`confidence: low` and marked as such. A time-use study would raise this.

## 15. Regional diversity _(required section)_

Six zones, which is Nigeria's own common framing, each differing on more than
one axis — the validator in `02 §5` requires this.

| Zone                          | Differs by                                                                                                       |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| North-West                    | language (Hausa), food (grain staples), architecture (earth construction), climate (short wet season, harmattan) |
| North-East                    | language, food, climate                                                                                          |
| North-Central ("Middle Belt") | language (highly mixed), food (combines northern and southern patterns)                                          |
| South-West                    | language (Yoruba), food (àmàlà, ewédú), social life (owámbè), architecture                                       |
| South-East                    | language (Igbo), food, work patterns (strong trading tradition)                                                  |
| South-South                   | food (banga, seafood), climate (very wet), work (waterfront and energy sector)                                   |

`confidence: medium`. The six-zone framing is a well-attested Nigerian
administrative and political convention. Every claim in the "differs by"
column is supported by at least the food and language research above.

**This section is why Nigeria is not "Lagos with a flag".** A player who flies
to Kano should find a different staple food, a different everyday dress, a
different street form and a different sound, from the same code.

## 16. Arrival _(fiction — see `08`)_

| Field          | Value                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------ |
| Airport style  | `large`, signage motif `painted-board`                                                                       |
| Entry steps    | arrival-hall → document-desk → questions → baggage → exit                                                    |
| Document types | **invented names only.** `Visitor's Stamp`, `Long Stay Token`, `Work Placement Seal`, `Study Placement Seal` |
| Strictness     | 0.5 (drives how many questions the officer raccoon asks; does **not** drive approval odds)                   |

Nothing in this section is researched and nothing in it describes real
Nigerian immigration. That is a rule, not an omission. See `08`.

## 17. Soundscape

Generator hum, traffic with heavy horn use, market calling, Afrobeats from
shopfronts (as a _style_ played by our own composer, never a real track), rain
on metal roofing in the wet season, harmattan wind in the north.
`confidence: medium` for the elements, and `sound.avoid` draft: no gunfire, no
siren-heavy mix, no single over-used drum motif standing for "Africa".

## 18. Assets

Not produced. The manifest would list a Lagos street kit (market shed,
lock-up, umbrella, plastic chair, generator housing, water tank, painted
sign-board set, danfo, keke), a Kano old-town kit, eleven dish meshes, and the
clothing set. Estimated 14–18 MB per open city against the ceiling in
`01 §4.12`.

---

## Sources

Accessed 2026-12-05 unless stated.

- WageIndicator, _Minimum Wage – Nigeria_ (National Minimum Wage (Amendment)
  Act 2024, ₦70,000 effective 19 July 2024) — https://wageindicator.org/en-ng/ai/work-in-nigeria/minimum-wage/
- Trading Economics, _Nigeria Minimum Wages_ (unchanged at ₦70,000 in 2026) —
  https://tradingeconomics.com/nigeria/minimum-wages
- AllAfrica, _Nigeria: Govt to Review N70,000 Minimum Wage – Gbajabiamila_,
  25 June 2026 — https://allafrica.com/stories/202606260042.html
- Nairametrics, _Minimum Wage 2026: What every state in Nigeria pays_,
  1 May 2026 — https://nairametrics.com/2026/05/01/minimum-wage-2026-what-every-state-in-nigeria-pays/
- Federal Ministry of Interior, public holiday declarations (Eid al-Fitr
  19–20 March 2026; Eid al-Adha 27–28 May 2026) — https://fmino.gov.ng/tag/public-holidays
- Awajis, _Public Holidays in Nigeria 2026 (Full Federal List)_ —
  https://awajis.com/public-holidays-nigeria/
- AllAfrica / Premium Times, _Lagos Blue Line Records 3.5 Million Passengers
  in One Year As Daily Ridership Hits 15,000_, 13 May 2026 —
  https://allafrica.com/stories/202605130058.html
- AllAfrica, _Lagos Expands Rail Master Plan to 11 Lines_, 13 July 2026 —
  https://allafrica.com/stories/202607130734.html
- Railway Gazette, _President opens Lagos Rail Mass Transit Red Line_ —
  https://www.railwaygazette.com/urban-rail/president-opens-lagos-rail-mass-transit-red-line/66037.article
- Worldometer, _Nigeria Population_ — https://www.worldometers.info/world-population/nigeria-population/
- World Population Review, _Nigeria_ — https://worldpopulationreview.com/countries/nigeria
- Daily Trust, Kano population reporting citing the National Population
  Commission, 2026 — https://dailytrust.com/?p=1938006
- Legit.ng, _CBN Releases Updated Dollar, Pound, Euro Exchange Rates_
  (₦1,347.94 official, 2 November 2026) —
  https://www.legit.ng/business-economy/money/1732849-naira-exchange-rate-cbn-releases-latest-dollar-pound-euro-rates/
- AllAfrica, _Dollar to Naira Exchange Rate Today, September 3 2026_ —
  https://allafrica.com/stories/202609030266.html
- Ethnologue, _Nigeria_ — https://ethnologue.com/country/NG
- Wikipedia, _Languages of Nigeria_ (used as an index to the Ethnologue range
  and speaker figures, not as a source) — https://en.wikipedia.org/wiki/Languages_of_Nigeria
- The Guardian (Nigeria), _What is the Food Culture in Nigeria?_ —
  https://guardian.ng/nigerian/what-is-the-food-culture-in-nigeria/
- Pulse Nigeria, _10 best foods to eat from 10 regions in Nigeria_ —
  https://www.pulse.ng/story/10-best-foods-to-eat-from-10-regions-in-nigeria-2024080815090182220
- Atlas Obscura, _Where to eat in Lagos_ —
  https://atlasobscura.com/articles/where-to-eat-lagos-nigeria

## What I could not verify

- Any 2026 consumer price figure from the National Bureau of Statistics.
- Lagos BRT or _danfo_ ridership for 2026.
- Current inflation rate.
- A population figure on a stated boundary basis from NBS or NPC directly.
- Any greeting's exact register and spelling, in any of the three major
  languages, to native-speaker standard.
- A time-use survey for the daily rhythm section.

Under the protocol, every one of these is recorded in the pack rather than
filled in from assumption.
