# 06 — Worked pack: Japan (`jp`)

**Design only. Gate 1 completes and is approved first. This pack is not built,
not published, and not approved.**

Researched 2026-12-05 against `03-RESEARCH-PROTOCOL.md`. Status under that
protocol: **`preview`, not `open`** — no country reviewer. Overall confidence:
**medium**.

Japan is the founder's second named example (`docs/global/00-FOUNDER-BRIEF.md`:
_"start in Nigeria, build a life, get invited to Japan"_). It is also the pack
most at risk of stereotype, because it is the country non-Japanese games most
often get wrong, usually by rendering a whole country as neon Tokyo plus
cherry blossom. Section 15 is the corrective and it is treated as the most
important section in the pack.

---

## Section 19 first: provenance summary

|                 |                                          |
| --------------- | ---------------------------------------- |
| Researched by   | Agent A5, 2026-12-05, desk research only |
| Reviewers       | **None.** Blocking for `open`.           |
| Open questions  | 4, of which 2 blocking                   |
| Confidence      | high 5 · medium 15 · low 8 · unknown 3   |
| Freshest source | 2026-10-03 (minimum wage effective date) |

**Blocking open questions**

1. **Rent figures come only from commercial portals and they disagree by
   about 40 %.** A Tokyo 23-ward one-room (1K) average is reported at about
   ¥115,000 by one July 2026 portal analysis and about ¥82,400 by another
   covering May 2026 — but the second filters to foreigner-friendly listings
   within 15 minutes of a station, which is a different population. A third,
   covering 39,413 April 2026 listings, gives a ward range of roughly ¥77,500
   (Adachi) to ¥157,000 (Minato). No tier-1 source read. Until one is, the
   pack carries a **range**, not a figure.
2. **No Tokyo city population or commuting figure from a tier-1 source.**

**Non-blocking**

3. The national holiday count for 2026 is reported as 16 plus one additional
   Silver Week day; one aggregator says 18 and conflicts on substitute days.
4. No 2026 IC-card commuting ridership figure found.

---

## 1. Identity

| Field       | Value                                                           | Basis      |
| ----------- | --------------------------------------------------------------- | ---------- |
| `countryId` | `jp`                                                            | studio     |
| `name.en`   | Japan                                                           | researched |
| `region`    | asia                                                            | studio     |
| `emblem`    | primary `#1e3a5f`, secondary `#f4f1ea`, motif `tiled-roof-edge` | invented   |
| `status`    | `preview`                                                       | —          |

## 2. Cities

| City           | Status | Climate                                | Price idx | Wage idx |
| -------------- | ------ | -------------------------------------- | --------- | -------- |
| Tokyo          | open   | humid subtropical, four strong seasons | 1.70      | 1.50     |
| Osaka          | open   | humid subtropical                      | 1.35      | 1.30     |
| Sapporo        | listed | humid continental, heavy snow          | 1.00      | 1.10     |
| Fukuoka        | listed | humid subtropical                      | 1.10      | 1.15     |
| Sendai         | listed | humid continental                      | 1.00      | 1.10     |
| Naha (Okinawa) | listed | subtropical                            | 1.05      | 0.95     |

Six cities chosen so that the _climate_ column alone makes the point of
section 15: Sapporo's winter and Naha's subtropics are not the same country's
weather. Price indices: `basis: invented`, anchored to the prefectural
minimum wage spread below.

**Seasons.** Four, strongly marked, and they are a genuine gameplay axis in a
way the Nigeria and United Kingdom packs' seasons are not: a rainy season in
early summer, a hot and humid high summer, a typhoon window, and a cold
winter that is severe in the north and mild in the south-west. The game should
change clothing, street props and venue behaviour by season here more than
anywhere else.

## 3. Neighbourhoods

Tokyo, four at first release:

| Neighbourhood                    | Character     | Density   | Rent × | Venues                                                            |
| -------------------------------- | ------------- | --------- | ------ | ----------------------------------------------------------------- |
| Low-rise residential back-street | residential   | high      | 1.0    | flat, convenience store, small shrine, coin laundry, vending bank |
| Station-front shopping street    | market        | very-high | 1.3    | station, bakery, standing-noodle bar, pharmacy, bank              |
| Office district                  | institutional | high      | 1.6    | office, café, convenience store, clinic                           |
| Riverside suburb                 | suburban      | medium    | 0.85   | flat, park, supermarket, bus stop, school                         |

Note what is **not** in that list: neon, a crossing full of people, and
anything cherry-blossom-themed. Those exist and belong somewhere, but a Tokyo
built out of them is a postcard. The _low-rise back street with a convenience
store and a coin laundry_ is the thing most Tokyo residents actually walk
down, and it is also an excellent low-poly subject.

## 4. Housing

| Field                  | Value                                                                                                                                                                                                          | Conf.  |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Common dwellings       | 1K and 1DK single-room flats; 2LDK family flats; wooden low-rise apartment (`apāto`); concrete mid-rise (`manshon`); share house                                                                               | medium |
| Rent cadence           | monthly, in advance                                                                                                                                                                                            | medium |
| Up-front cost          | **large and partly non-refundable**                                                                                                                                                                            | high   |
| — deposit (_shikikin_) | refundable in principle, commonly around two months' rent, less restoration costs                                                                                                                              | medium |
| — key money (_reikin_) | **non-refundable gratuity to the landlord**, commonly one to two months in Tokyo and the Kanto region, 0–2 months generally; "no key money" listings exist, often with ¥5,000–10,000 added to the monthly rent | medium |
| — guarantor            | almost always required: a personal guarantor (_rentai hoshōnin_) or a guarantor company charging roughly 0.5–1 month up front plus annual renewal                                                              | medium |
| Regional variation     | Tokyo keeps higher key money; some rural areas waive it; Osaka sometimes uses a _shikibiki_ arrangement where part of a larger deposit is automatically deducted at move-out                                   | medium |
| Tokyo 1K rent          | **a range, not a figure**: roughly ¥80,000–¥115,000 citywide depending on method, with a ward spread of roughly ¥77,500 to ¥157,000                                                                            | low    |

**Key money is the best housing mechanic in any of the three packs.** It is a
real, specific, researched, non-refundable up-front cost with a real
trade-off attached (pay it, or pay more every month), and it immediately makes
the Japan move-in decision feel different from London's deposit and Lagos's
year up front. Three countries, three genuinely different ways to get through
a front door, all from one `housing.moveInCost` object.

Sources are commercial rental-agency and relocation guides (tier 5), several
of which agree on the structure while disagreeing on the ranges. The
_structure_ is `medium`; every _number_ is `low` and carries a caveat.

## 5. Food and drink

| Dish                                    | Region                                | Kind                      |
| --------------------------------------- | ------------------------------------- | ------------------------- |
| Rice, miso soup and a side              | national                              | staple, breakfast or home |
| Convenience-store _onigiri_ and _bentō_ | national                              | everyday, cheap           |
| Ramen                                   | national, with strong regional styles | everyday                  |
| Curry rice                              | national                              | home, cheap               |
| Soba                                    | Kantō-associated                      | everyday                  |
| Udon                                    | Kansai-associated                     | everyday                  |
| Okonomiyaki                             | Kansai                                | everyday                  |
| Wanko soba                              | Tōhoku (Iwate)                        | regional speciality       |
| Gōya chanpurū                           | Okinawa                               | regional staple           |
| Standing-bar snacks                     | national                              | social                    |
| Green tea; vending-machine coffee       | national                              | drink                     |

`confidence: medium`. The Kantō/Kansai contrast is the best-attested regional
food fact available: multiple sources describe Kantō seasoning as stronger
and Kansai's as lighter, Kansai with a stronger emphasis on beef, and the
soba/udon association. Wanko soba is attested as an Iwate speciality shaped
by Tōhoku's snow and meltwater. Okinawan food is described by sources as
distinctly different in flavour profile from the main islands.

One of those sources carries an explicit warning worth repeating in the
pack's own caveat field: because many competing theories of Japanese food
culture exist, such summaries should be treated as a rough guide. The pack
records that caveat verbatim rather than presenting the contrast as settled.

**The convenience store is the single most important food venue in this
pack** and should be a fully interactive venue (`12`), not a shop front. It is
where an ordinary person actually eats on an ordinary Tuesday.

## 6. Clothing

Everyday: conservative, neat, seasonally precise. A player who wears summer
clothes into a Sapporo February should suffer for it. Work: suits more common
than in the UK pack; uniforms in retail and service; the summer office
relaxation of jackets and ties is a real and dateable seasonal shift.
Occasion: _yukata_ at a summer festival, _kimono_ at formal occasions — in the
pack as **occasion** wear only, never as everyday, which is the most common
single error in depictions of Japan.

`clothing.regionalNote`: Okinawan and Hokkaidō everyday dress differ from
Tokyo's for climate reasons alone. `confidence: medium` on structure, `low` on
detail.

## 7. Transport

| Mode                    | Reliability                                  | Pay with             |
| ----------------------- | -------------------------------------------- | -------------------- |
| Walking                 | —                                            | —                    |
| Metro and suburban rail | steady — punctuality is the defining feature | stored-value IC card |
| Bus                     | steady                                       | IC card              |
| Bicycle                 | —                                            | —                    |
| Shinkansen (intercity)  | steady                                       | reserved ticket      |
| Taxi                    | steady                                       | card, IC, cash       |
| Car                     | —                                            | —                    |

**Stored-value IC card is the mechanic.** About 120 million Suica cards and
mobile Suica combined were reported by the rail operator as of end October
2025, and a Tokyo Metropolitan survey found 84.3 % of residents in the Tokyo
metropolitan area own a Suica or PASMO. A balance that runs out at a ticket
gate, with a queue behind you, is a small, specific, researched moment of
friction that no other pack in this set has. `confidence: medium`.

Changes reported for autumn 2026 — a code-payment service on Suica/PASMO and
a mascot refresh at the card's 25-year mark — are _not_ in the pack, because
they are operational detail with no gameplay consequence and they will date.

Commute: rail-dominated and long in Tokyo, and the morning rush is a real
crowding phenomenon. `confidence: low` on any number; open question 4.

## 8. Work

| Job                         | Sector      | Entry          |
| --------------------------- | ----------- | -------------- |
| Convenience-store staff     | retail      | short training |
| Café or restaurant staff    | hospitality | short training |
| Delivery rider              | transport   | none           |
| Warehouse worker            | trades      | none           |
| Office worker               | office      | qualification  |
| English or language teacher | education   | qualification  |
| Care worker                 | care        | qualification  |
| Construction worker         | trades      | licence        |
| Designer or illustrator     | creative    | qualification  |
| Farm seasonal work          | agriculture | none           |

**Wage anchor, `confidence: medium-high`.** For fiscal 2026 the Central
Minimum Wages Council recommended a 55-yen, 4.9 % average increase on 28 July
2026, taking the national weighted average from ¥1,121 to a reported
**¥1,176–1,177 an hour**, with prefectural councils setting their own figures
and the new floors taking effect from around October 2026. Tokyo's rate was
reported rising from ¥1,226 to ¥1,280.

Two things make this unusually good pack data. First, two independent sources
agree on the recommendation and the ¥1,176 result. Second, **the minimum wage
is set per prefecture**, which gives a researched, structural, in-country
regional difference in pay — Tokyo above the national average — that drops
straight into `cities.wageIndex` with no invention at all.

Caveat recorded: some aggregators list ¥1,118 or ¥1,064 for 2026; the first
matches the 2025 revision and the second appears to be a data artefact. The
pack says so.

## 9. Money and prices

| Field                | Value                                                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Local unit (flavour) | yen, symbol ¥, no everyday minor unit                                                                                       |
| Price index          | Tokyo 1.70, Osaka 1.35, others lower                                                                                        |
| Payment habits       | IC card and code payment widely used for small purchases; cash still common; card common in larger shops. `confidence: low` |

## 10. Language

| Language                                | Role     | Where           |
| --------------------------------------- | -------- | --------------- |
| Japanese                                | national | nationwide      |
| Kansai-ben and other regional varieties | regional | by region       |
| Tōhoku varieties                        | regional | northern Honshū |
| Okinawan languages                      | regional | Ryūkyū islands  |

An important correction the research turned up and that the pack records
explicitly: **the traditional languages of the Okinawan islands, like those of
Hokkaidō, are described by sources as languages in their own right rather than
dialects of Japanese.** Tōhoku speech can differ enough from standard Japanese
that national broadcasters subtitle it. Kansai-ben is described in an academic
handout as perhaps the most robust of the regional varieties and the
Kantō–Kansai divide as the most obvious example of regional cultural
difference. `confidence: medium`.

**Greetings** carry a register axis that is unusually explicit here: a
different greeting to a neighbour, a shopkeeper, a colleague and a manager.
This maps directly onto a mechanic (`14`, idea 6) and is the single best
reason to build the register system in the Japan pack first.

`dialogueFlavour.avoid`, draft: no romanised Japanese sprinkled into English
sentences for flavour; no honorific used as a comedy suffix; no anime
quotation; no "mysterious" or "inscrutable" register of any kind.

## 11. Social life

| Custom                                        | Note                                                                  | Conf.        |
| --------------------------------------------- | --------------------------------------------------------------------- | ------------ |
| Shoes off indoors                             | and a genuine floor-level transition at the entrance                  | medium       |
| Quiet on trains                               | phone calls avoided                                                   | medium       |
| Punctuality                                   | both socially and for transport                                       | medium       |
| _Nomikai_ after-work gatherings               | a workplace social form                                               | low, flagged |
| Gift-giving on return from a trip (_omiyage_) | **directly relevant to this game**: a traveller brings something back | medium       |
| Separating and carrying rubbish               | bins are scarce in public                                             | medium       |

_Omiyage_ deserves a design note. A culture in which returning travellers are
expected to bring a regional edible gift back to colleagues and neighbours is
a ready-made mechanic for a game about international travel. It gives
souvenirs a _social_ function rather than a collection function, and it can be
reciprocal across countries. See `14`, idea 2.

## 12. Calendar

Sixteen national holidays in a normal year, with 2026 carrying an extra one:
**22 September 2026 is an additional national holiday**, falling between
Respect for the Aged Day (21 September) and the Autumnal Equinox (23
September), creating a "Silver Week" run.

| Holiday                       | 2026 date                                           |
| ----------------------------- | --------------------------------------------------- |
| New Year's Day                | 1 January                                           |
| Coming of Age Day             | 12 January (2nd Monday)                             |
| National Foundation Day       | 11 February                                         |
| Emperor's Birthday            | 23 February                                         |
| Vernal Equinox Day            | 20 March                                            |
| Shōwa Day                     | 29 April                                            |
| Constitution Memorial Day     | 3 May (Sunday; substitute reported, sources differ) |
| Marine Day                    | 20 July (3rd Monday)                                |
| Mountain Day                  | 11 August                                           |
| Respect for the Aged Day      | 21 September (3rd Monday)                           |
| _(bridging national holiday)_ | 22 September                                        |
| Autumnal Equinox Day          | 23 September                                        |
| Sports Day                    | 12 October (2nd Monday)                             |
| Culture Day                   | 3 November                                          |
| Labour Thanksgiving Day       | 23 November                                         |

`confidence: medium`. The Cabinet Office page itself was not reached; the set
above is the one on which several independent sources agree, and the pack
records that one aggregator conflicts (listing 18 and disagreeing on
substitute days). The holiday _rules_ matter more than the dates: several are
nth-weekday rules and two are **equinox-determined**, which is a rule kind no
other pack here uses and which the schema already supports (`observed`).

The bridging-holiday rule — a working day between two holidays itself
becoming a holiday — is a lovely, specific, researched mechanic and it should
be implemented as a rule, not hard-coded for 2026.

## 13. Architecture

| Form                                 | Storeys | Materials                                            |
| ------------------------------------ | ------- | ---------------------------------------------------- |
| Wooden low-rise flat block (_apāto_) | 2       | timber frame, external stair, metal balcony rail     |
| Concrete mid-rise (_manshon_)        | 4–12    | concrete, tiled facade, balconies with laundry poles |
| Narrow detached house                | 2–3     | timber and panel, small or no garden, parking slot   |
| Station-front commercial block       | 3–8     | concrete, stacked signage up the facade              |
| Shrine or temple building            | 1       | timber, deep eaves, tiled roof                       |
| Office tower                         | 15–50   | glass and steel                                      |

Street furniture: vending machines, a coin laundry, a convenience-store
frontage, narrow utility poles with heavy cabling, kerbside bicycle parking,
a small shrine between buildings, plastic traffic cones, laundry poles on
balconies, a dense stack of vertical signage.

**Overhead cabling and vertical signage are what makes this read as Japan in
low poly**, far more than a torii gate does. Both are cheap: a cable spline
set and a signage-plate kit. The shrine should be present and small, as it
usually is — not a landmark.

Palette: concrete greys and warm beiges, dark tiled roofs, muted blues,
white-and-primary signage, vending-machine light at night.

## 14. Daily rhythm

| Hours | Street                                                     | Light           |
| ----- | ---------------------------------------------------------- | --------------- |
| 05–07 | quiet, deliveries, early rail                              | dawn            |
| 07–09 | packed, peak rail crowding                                 | bright          |
| 09–12 | moderate                                                   | bright          |
| 12–13 | busy, a sharp and short lunch peak                         | bright          |
| 13–18 | moderate                                                   | bright → golden |
| 18–21 | busy, evening eating and drinking, convenience stores busy | dusk → dark     |
| 21–24 | moderate; last-train pressure late on                      | dark            |
| 00–05 | quiet; rail largely stops                                  | dark            |

**The last train is a mechanic.** A rail network that is punctual and then
simply stops creates a real, researched, time-pressure moment with a clear
failure state (an expensive taxi, or a night out that becomes a night out).
`confidence: medium` on the structure, `low` on the hours.

## 15. Regional diversity _(required section — the most important in this pack)_

| Region                | Differs by                                                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Kantō (Tokyo)         | food (stronger seasoning, soba), language (standard), work, money (highest wage and rent)                                    |
| Kansai (Osaka, Kyoto) | language (Kansai-ben, the most robust regional variety), food (lighter seasoning, udon, okonomiyaki, more beef), social life |
| Tōhoku                | language (subtitled on national media), food (wanko soba; snow and meltwater shape the cuisine), climate, architecture       |
| Hokkaidō              | climate (heavy snow), food, language (indigenous languages described as distinct), architecture                              |
| Kyūshū                | food, language, climate                                                                                                      |
| Okinawa / Ryūkyū      | language (described as distinct languages, not dialects), food (gōya chanpurū), climate (subtropical), architecture, music   |

`confidence: medium`, and this is the best-supported regional section of the
three packs because the language evidence is strong and comes partly from an
academic source.

One honest counterpoint the pack also records: that same academic handout
observes that as communications shrink distances, regional differences become
_less_ pronounced than generational ones. A pack that renders Japan as six
sharply distinct worlds would be overcorrecting. The design answer is that
regional difference shows in **food, speech flavour, climate and building
form**, and not in making people behave differently.

## 16. Arrival _(fiction — see `08`)_

| Field          | Value                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------ |
| Airport style  | `hub`, signage motif `plate-and-arrow`                                                                       |
| Entry steps    | arrival-hall → biometrics-bay → document-desk → questions → baggage → declaration → exit                     |
| Document types | **invented names only.** `Visitor's Stamp`, `Long Stay Token`, `Work Placement Seal`, `Study Placement Seal` |
| Strictness     | 0.7                                                                                                          |

Nothing researched. Nothing real. See `08`.

## 17. Soundscape

Level-crossing bells, station platform melodies (composed by us, never a real
one), cicadas in high summer, rain, a vending machine's hum, a convenience
store's door chime (ours), snow-muffled street in Sapporo, quiet carriages.
`sound.avoid`: no gong, no shakuhachi flourish used as a scene transition, no
taiko sting for "Japan", no anime-style voice clips.

## 18. Assets

Not produced. The low-rise back-street kit (apāto, utility pole and cable
set, vending machine bank, coin laundry, convenience-store frontage, narrow
road markings), the station-front kit, eleven dish meshes, four-season
material variants including a snow set. Estimated 16–20 MB per open city,
which is at the top of the budget in `01 §4.12` because of the season
variants; Sapporo's snow set may need to be a separate on-demand download.

---

## Sources

Accessed 2026-12-05 unless stated.

- Nippon.com, _Japan Govt Panel Proposes 55-Yen Minimum Wage Hike_, 28 July
  2026 — https://www.nippon.com/en/news/yjj2026072801043/
- Nippon.com, _Minimum wage increase slows under Takaichi government_ —
  https://www.nippon.com/en/japan-data/h02856/
- WageIndicator, _Minimum Wage Increased in Japan from 01 October 2026_,
  3 October 2026 (Tokyo ¥1,226 → ¥1,280) —
  https://wageindicator.org/ai/work/minimum-wage/updates/2026/minimum-wage-increased-in-japan-from-01-october-2026-october-03-2026/
- Nippon.com, _Japan Data: national holidays_ (16 holidays; 22 September 2026
  additional Silver Week day) — https://www.nippon.com/en/japan-data/h02302/
- Office Holidays, _National Holidays in Japan in 2026_ —
  https://www.officeholidays.com/countries/japan/2026
- Agency for Cultural Affairs, _Japan — A Country Rich in Food Culture_ —
  https://www.bunka.go.jp/foodculture/en/kyodo.html
- Japan National Tourism Organization, _Kantō vs Kansai: battle of the
  cuisines_ — https://www.japan.travel/en/sg/story/kanto-vs-kansai-battle-cuisines/
- Japan National Tourism Organization, _Regional specialities_ —
  https://www.japan.travel/en/au/experience/cuisine/regional-specialities/
- Masaryk University teaching handout on Japanese regional difference
  (Kantō–Kansai divide; Kansai-ben; regional vs generational difference) —
  https://is.muni.cz/el/phil/jaro2011/JAP220/um/Hitokuchi.pdf
- Go! Go! Nihon, _The Regions of Japan and What Makes Each Unique_ (Tōhoku
  dialect subtitling; Okinawan and Hokkaidō languages as distinct) —
  https://gogonihon.com/en/blog/japans-regions-what-makes-each-unique/
- GTN Magazine, _How Renting in Japan Works: upfront costs, guarantors and
  tenant screening_ — https://www.gtn.co.jp/magazine/en_us/article223/
- Japan Living Life, _Key Money and Deposit System in Japan Explained_ —
  https://japanlivinglife.com/articles/key-money-deposit-japan
- A Realty, _Japan rental deposit and key money explained_ —
  https://arealty.jp/blog/japan-rental-deposit-and-key-money-explained/
- GTN Magazine, _Tokyo rent prices: area-by-area overview_ —
  https://www.gtn.co.jp/magazine/en_us/article148/
- Savills, Tokyo 23-ward residential rent index, Q3 2026 (¥4,909 per sq m,
  +6.0 % year on year) — https://www.savills.com/research_articles/255800/234394-1
- Wikipedia, _Suica_ (≈120 million cards and mobile Suica as of end October
  2025, citing the operator) — https://en.wikipedia.org/wiki/Suica
- Nippon.com, Tokyo metropolitan cashless survey (84.3 % Suica or PASMO
  ownership) — https://www.nippon.com/en/japan-data/h02630/

## What I could not verify

- A tier-1 rent figure for any Japanese city.
- A tier-1 population or commuting figure for Tokyo.
- The Cabinet Office's own 2026 holiday table, including the Constitution
  Memorial Day substitute.
- 2026 IC-card commuting ridership.
- Any greeting's exact register, to native-speaker standard.
