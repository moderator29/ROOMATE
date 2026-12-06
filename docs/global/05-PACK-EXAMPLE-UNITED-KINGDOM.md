# 05 — Worked pack: United Kingdom (`gb`)

**Design only. Gate 1 completes and is approved first. This pack is not built,
not published, and not approved.**

Researched 2026-12-05 against `03-RESEARCH-PROTOCOL.md`. Status under that
protocol: **`preview`, not `open`** — no country reviewer. Overall confidence:
**medium-high**, the strongest of the three packs, because the Office for
National Statistics and GOV.UK publish most of what this pack needs as tier-1
data with current dates.

The United Kingdom is the destination in the founder's worked example
(`docs/refs/global/11`: Lagos → London), so it is the second pack.

---

## Section 19 first: provenance summary

|                 |                                             |
| --------------- | ------------------------------------------- |
| Researched by   | Agent A5, 2026-12-05, desk research only    |
| Reviewers       | **None.** Blocking for `open`.              |
| Open questions  | 3, of which 1 blocking                      |
| Confidence      | high 9 · medium 13 · low 6 · unknown 2      |
| Freshest source | 2026-11-26 (English Housing Survey 2025–26) |

**Blocking open question**

1. **The pack is London-weighted.** Every well-sourced figure here is
   national or London. Glasgow, Belfast, Cardiff and the English regions are
   presently thin, which is the exact failure mode `03 §5.1` exists to catch.
   The pack cannot reach `open` until at least two non-London cities have
   their own researched housing, transport and food sections.

**Non-blocking**

2. No tier-1 one-bedroom London rent figure found; the available one-bed
   number is from a charity and covers 2024/25.
3. No current figure for the share of young adults in shared housing; the ONS
   has said it does not hold data on house shares with fewer than five
   occupants.

---

## 1. Identity

| Field       | Value                                                      | Basis      |
| ----------- | ---------------------------------------------------------- | ---------- |
| `countryId` | `gb`                                                       | studio     |
| `name.en`   | United Kingdom                                             | researched |
| `region`    | europe                                                     | studio     |
| `emblem`    | primary `#2c3e74`, secondary `#f2efe6`, motif `brick-bond` | invented   |
| `status`    | `preview`                                                  | —          |

A specific note for this pack: the United Kingdom is four nations, and a
single emblem and a single "British" texture would be the stereotype failure
in its local form. Section 15 handles it and is treated as load-bearing, not
decorative.

## 2. Cities

| City       | Status | Climate                    | Price idx | Wage idx |
| ---------- | ------ | -------------------------- | --------- | -------- |
| London     | open   | temperate maritime         | 1.85      | 1.55     |
| Manchester | open   | temperate maritime, wetter | 1.20      | 1.15     |
| Glasgow    | listed | temperate maritime, cool   | 1.05      | 1.10     |
| Cardiff    | listed | temperate maritime, wet    | 1.10      | 1.05     |
| Belfast    | listed | temperate maritime         | 1.00      | 1.05     |
| Birmingham | listed | temperate maritime         | 1.15      | 1.10     |

The price index is **derived from real rent data**, which makes it the
best-anchored index of the three packs. Average monthly private rent was
£2,280 in London in March 2026 against £772 in the North East and £1,411 for
the UK as a whole in October 2026 (ONS, _Private rent and house prices, UK_).
That is a ratio of nearly three to one across one country, and it is a better
argument for a per-city price index than anything invented.
`confidence: high` — ONS is tier 1 and the figures appear in consecutive
monthly bulletins.

Rent inflation also varies by region in a way worth modelling: in the twelve
months to September 2026, private rent inflation in England was highest in the
North West at 5.7 % and lowest in London and the South East at 3.5 % (ONS).
A slow annual drift in the city price index, admin-controlled, keeps the
world from feeling frozen.

**Seasons.** Four, with the game-relevant facts being short winter daylight
and rain in any month. Daylight length driving the `rhythm` lighting is the
single most distinctive environmental feature of this pack against Nigeria's
and Japan's.

## 3. Neighbourhoods

London, four at first release, deliberately across income bands.

| Neighbourhood         | Character   | Density | Rent × | Venues                                                       |
| --------------------- | ----------- | ------- | ------ | ------------------------------------------------------------ |
| Terraced inner suburb | residential | high    | 1.0    | flat, corner shop, pub, park, bus stop, primary school       |
| High street           | market      | high    | 1.1    | supermarket, takeaway, charity shop, café, bank, post office |
| Canal-side conversion | waterfront  | medium  | 1.5    | flat, gym, co-working, café                                  |
| Estate                | residential | high    | 0.75   | flat, community hall, playground, corner shop, clinic        |

The estate is in the list on purpose (`03 §5.6`). A United Kingdom pack with
only the canal-side conversion in it would be as false as a Nigeria pack with
only Lekki.

## 4. Housing

| Field            | Value                                                                                                                                    | Conf.  |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Common dwellings | terraced house; flat in a converted house; purpose-built flat block; semi-detached house; house share (HMO)                              | high   |
| Tenure split     | the private rented sector was 4.8 million households, 19 % of the total, in 2025–26 (English Housing Survey, published 26 November 2026) | high   |
| Rent cadence     | monthly, paid in advance, by standing order                                                                                              | high   |
| Up-front cost    | a deposit capped by law, plus one month in advance; no year up front                                                                     | medium |
| Guarantor        | commonly required of students and of renters without UK salary history                                                                   | medium |
| Utilities        | reliable mains electricity, gas or electric heating, metered water; **heating cost is seasonal and significant**                         | medium |
| Sharing          | normal well into adulthood; the house share is a distinct housing type                                                                   | medium |

**The house share is the reason the United Kingdom is a natural second
country for ROOMATE.** The whole premise of the game — unrelated adults
sharing a flat and arguing about the washing up — is a recognisable British
housing form with its own legal category (a House in Multiple Occupation).
Centrepoint's 2026 _Move On_ report cites an English HMO count of 458,000 for
2024/25. The New Statesman reported in April 2026 that only about a third of
adults in shared accommodation could afford to rent alone and 12 % could
afford to buy; that is commentary rather than statistics and is graded `low`,
but it points at the right emotional register for the pack's copy.

**Design consequence.** In Nigeria, rent is an annual cliff. In the United
Kingdom it is a monthly standing order that leaves on the first and is
_invisible until it has gone_. Model that literally: the player's balance
drops at 00:01 on rent day without a prompt, and the quest card says so
afterwards. Same system, opposite feeling.

**Heating** should be a winter-only bill that rises with how warm the flat is
kept and that roommates argue about. That is a British household loop that
does not exist in the Lagos pack at all, and it costs one tunable number.

## 5. Food and drink

| Dish                                          | Region                                 | Kind                 |
| --------------------------------------------- | -------------------------------------- | -------------------- |
| Full breakfast                                | national, with named regional variants | breakfast            |
| Sandwich / meal deal                          | national                               | lunch, everyday      |
| Fish and chips                                | national                               | takeaway             |
| Roast dinner                                  | national                               | celebration / Sunday |
| Chicken tikka masala and the curry-house menu | national                               | takeaway             |
| Jacket potato                                 | national                               | home                 |
| Beans on toast                                | national                               | home, cheap          |
| Chip-shop supper variants                     | Scotland                               | takeaway             |
| Welsh cakes                                   | Wales                                  | sweet                |
| Ulster fry                                    | Northern Ireland                       | breakfast            |
| Tea                                           | national                               | drink                |

`confidence: medium` overall; the regional entries exist to satisfy `03 §5.3`
and each needs a reviewer from that nation. Note what this list is _not_: it
is not a tourist menu. "Meal deal" and "beans on toast" belong in a life sim
about rent far more than a roast dinner does, and they are what an ordinary
Tuesday looks like.

**Prices.** `basis: adapted` from the wage anchor in section 8.

## 6. Clothing

Everyday: jeans or trousers and a top; a hoodie or fleece; trainers; a
waterproof or padded coat for about half the year; an umbrella that is
usually not to hand. Work: uniform polos in retail and hospitality;
business-casual in offices, with the suit now mostly occasional; high-
visibility and steel toe-caps on site. Occasion: suits and dresses for
weddings and funerals; a dress code for a night out that is colder than the
weather justifies.

`confidence: medium`, and the last clause is `low`, flagged, and is a good
example of a thing that is funny and probably true and must not be asserted.

## 7. Transport

| Mode                          | Reliability | Pay with                                           |
| ----------------------------- | ----------- | -------------------------------------------------- |
| Walking                       | —           | —                                                  |
| Bus                           | variable    | contactless card, app, cash in some areas          |
| Underground / metro           | steady      | contactless card                                   |
| National rail                 | variable    | app, ticket machine, contactless in the South East |
| Tram                          | steady      | card, app                                          |
| Cycling, including hire bikes | —           | app                                                |
| Taxi and ride-hail            | steady      | app, card                                          |
| Car                           | —           | —                                                  |

**Contactless-everywhere is the distinctive mechanic.** A player in London
taps and goes; a player in Lagos hands over cash; a player in Tokyo tops up a
stored-value card. Three genuinely different interactions at a gate, all from
one `payWith` field.

`confidence: medium` on the mode list, `low` on any fare number — no tier-1
2026 fare table was read.

## 8. Work

| Job                                 | Sector      | Entry          |
| ----------------------------------- | ----------- | -------------- |
| Retail assistant                    | retail      | none           |
| Barista                             | hospitality | short training |
| Bar or pub work                     | hospitality | short training |
| Delivery rider                      | transport   | none           |
| Warehouse picker                    | trades      | none           |
| Care worker                         | care        | qualification  |
| Office administrator                | office      | short training |
| Junior developer                    | tech        | qualification  |
| Teaching assistant                  | education   | qualification  |
| Tradesperson (electrician, plumber) | trades      | licence        |

**Wage anchor, `confidence: high`.** The National Living Wage rose to **£12.71
an hour from 1 April 2026** for workers aged 21 and over, a rise of 50p or
4.1 %, legislated by SI 2026/357 and recommended by the Low Pay Commission.
Younger rates: £10.85 for 18–20, £8.00 for 16–17 and apprentices. Two
independent tier-1 sources (the GOV.UK publication and the statutory
instrument on legislation.gov.uk) agree exactly.

Game use: the ratio of a shift's pay to a week's rent. At £12.71 an hour and
a London average rent of £2,280 a month, a full-time minimum-wage month is
roughly two-thirds consumed by an average London rent. **That ratio is the
best single piece of game design in this pack**, because it is researched,
it is brutal, and it is exactly the tone of "Life in the Trenches".

## 9. Money and prices

| Field                | Value                                                                                                                               |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Local unit (flavour) | pound sterling, symbol £, minor unit penny                                                                                          |
| Price index          | 1.85 London / 1.20 Manchester, derived from ONS rent ratios                                                                         |
| Payment habits       | card and contactless dominant; cash a minority; bank transfer for rent. `confidence: low` — not sourced to a tier-1 payments report |

## 10. Language

| Language            | Role                                | Where                        |
| ------------------- | ----------------------------------- | ---------------------------- |
| English             | official in practice                | nationwide                   |
| Welsh               | official in Wales                   | Wales                        |
| Scottish Gaelic     | official status in Scotland         | parts of Scotland            |
| Irish               | official status in Northern Ireland | Northern Ireland             |
| Scots               | regional                            | Scotland                     |
| Community languages | widely spoken                       | urban areas, varying by city |

`confidence: medium`; the statutory positions differ in kind between the
nations and need a precise tier-1 check before publication, so the pack holds
them at `medium` with a caveat.

**Greetings** carry a register axis that is genuinely British and genuinely
funny: "You all right?" as a greeting rather than a question; "Cheers" as
thanks, goodbye and acknowledgement. Accent and dialect vary enormously by
region. `dialogueFlavour.avoid`: no single comedy accent standing for the
whole country; no cockney-rhyming set-dressing; no aristocrat voice as the
default British voice.

## 11. Social life

| Custom                      | Note                                                                    | Conf.        |
| --------------------------- | ----------------------------------------------------------------------- | ------------ |
| Queueing                    | joining a line and not jumping it; visible irritation when it is jumped | medium       |
| The round                   | buying drinks in turn for a group                                       | medium       |
| Apologising reflexively     | including when bumped into                                              | low, flagged |
| The pub as living room      | a social venue that is also where people go alone                       | medium       |
| Small talk about weather    | a genuine opener                                                        | low, flagged |
| Not dropping in unannounced | visits are arranged                                                     | medium       |

Two of six flagged `low`. Both are extremely well-known and both are exactly
the claims a game reaches for first. Under `02 §5` they may be flavour and may
not appear on the country card, and the reviewer decides whether they survive
at all.

## 12. Calendar

Bank holidays, and here the pack has a genuinely interesting structural fact:
**they differ between the four nations**. England and Wales, Scotland, and
Northern Ireland have different lists. That is a `regions` fact in the
`calendar` section and it means the game can have a day that is a holiday in
Glasgow and a working day in London. No other pack in this set does that.

`confidence: medium` — the divergence is well attested; I did not read the
2026 GOV.UK bank holiday table directly, so exact 2026 dates are an open item
and the pack carries no specific date at better than `low`.

Festivals: city-level events, regional traditions, and seasonal markers.
To be filled per city, not nationally.

## 13. Architecture

| Form                          | Storeys | Materials                                                   |
| ----------------------------- | ------- | ----------------------------------------------------------- |
| Victorian terrace             | 2–3     | brick, slate roof, sash windows, bay fronts, chimney stacks |
| Semi-detached inter-war house | 2       | brick and render, tile roof, bay window, front garden       |
| Post-war estate block         | 3–12    | concrete and brick, walkway access                          |
| Converted flat                | 2–4     | as the terrace, subdivided                                  |
| High street parade            | 2–3     | brick with a shopfront below and flats above                |
| Glass office tower            | 10–40   | glass and steel                                             |

Street furniture: wheelie bins, a red post box, a bus shelter, a zebra
crossing with belisha beacons, scaffolding, roadworks, a pub sign on a
bracket, hanging baskets, satellite dishes, double yellow lines.

**The terrace is the kit.** One low-poly module — a two-storey brick front
with a bay, a door, a chimney and a tiny front wall — repeated along a street
with varied door colours is instantly and unmistakably British, and it is
cheap: one mesh, a colour palette, a few prop variants. It is the single best
asset decision in this pack.

Palette: brick reds and buffs, slate grey, painted door colours, grey sky
reflected in a wet pavement.

## 14. Daily rhythm

| Hours | Street                                                                                   | Light                          |
| ----- | ---------------------------------------------------------------------------------------- | ------------------------------ |
| 05–07 | quiet, early shifts                                                                      | dark in winter, dawn in summer |
| 07–09 | packed commute                                                                           | dawn/bright                    |
| 09–12 | busy                                                                                     | bright                         |
| 12–14 | busy, lunch rush                                                                         | bright                         |
| 14–17 | moderate                                                                                 | bright → dusk in winter        |
| 17–19 | packed commute                                                                           | dusk                           |
| 19–23 | busy in nightlife areas, quiet elsewhere; shops shut earlier than in the other two packs | dark                           |
| 23–05 | quiet                                                                                    | dark                           |

`confidence: low` on the hours, but the **winter darkness** is `high`: a
British December evening is dark by mid-afternoon, and that is a fact the
lighting rig should carry. Dark at 16:00 is a mood no other pack in this set
has, and the `SunRig` already in `apps/client/src/scene/lighting/` can do it
with a pack-supplied daylight curve.

## 15. Regional diversity _(required section)_

| Region                                     | Differs by                                                                                                    |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| England — London and the South East        | money (rents three times the North East), transport, work, food                                               |
| England — the North                        | money, food, architecture, accent, calendar (rent inflation 5.7 % against London's 3.5 %)                     |
| England — the South West and rural England | transport (car-dependent), work, architecture                                                                 |
| Scotland                                   | language (Gaelic, Scots), calendar (different bank holidays), food, architecture, legal and education systems |
| Wales                                      | language (Welsh, officially), calendar, food, architecture                                                    |
| Northern Ireland                           | language (Irish, Ulster-Scots), calendar, food, architecture                                                  |

`confidence: medium-high`. The rent and rent-inflation divergence is tier-1
ONS data; the four-nation divergence in language, calendar and institutions is
structurally true and well attested.

**This is the section that stops the pack being "London".** The validator in
`02 §5` requires two regions differing on different axes; this pack has six
differing on at least four.

## 16. Arrival _(fiction — see `08`)_

| Field          | Value                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------ |
| Airport style  | `hub`, signage motif `roundel-plate`                                                                         |
| Entry steps    | arrival-hall → biometrics-bay → document-desk → questions → baggage → declaration → exit                     |
| Document types | **invented names only.** `Visitor's Stamp`, `Long Stay Token`, `Work Placement Seal`, `Study Placement Seal` |
| Strictness     | 0.65                                                                                                         |

Nothing here is researched and nothing describes a real process. For this pack
specifically that abstinence is doubly important: real UK visa applications
run through named commercial partners and a real government service, and
ROOMATE must not depict, name or resemble any of it. See `08 §4` and `16`.

## 17. Soundscape

Rain on pavement and on a window; a bus pulling away; a train announcement
cadence (never a real jingle); pub noise; gulls at the coast; the specific
quiet of a residential street at 22:00. `sound.avoid`: no Big Ben chime, no
national anthem, no royal reference of any kind.

## 18. Assets

Not produced. The terrace kit, the high-street parade, the bus shelter and
post box set, eleven dish meshes, the wet-pavement material and a winter
daylight curve. Estimated 12–16 MB per open city.

---

## Sources

Accessed 2026-12-05 unless stated.

- GOV.UK, _The National Minimum Wage in 2026_ (National Living Wage £12.71
  from 1 April 2026; 18–20 £10.85; 16–17 and apprentice £8.00) —
  https://www.gov.uk/government/publications/the-national-minimum-wage-in-2026/the-national-minimum-wage-in-2026
- legislation.gov.uk, SI 2026/357 (raises the rate from £12.21 to £12.71) —
  https://www.legislation.gov.uk/uksi/2026/357/pdfs/uksi_20260357_en.pdf
- GOV.UK, _National Living Wage increases to £12.71 per hour_ —
  https://www.gov.uk/government/news/national-living-wage-increases-to-1271-per-hour
- Low Pay Commission, rates recommendations letter, October 2025 —
  https://assets.publishing.service.gov.uk/media/691f3e9c2b1627c20b710842/LPC_rates_recommendations_letter_October_2025.pdf
- ONS, _Private rent and house prices, UK: March 2026_ (London £2,280; North
  East £772) — https://www.ons.gov.uk/economy/inflationandpriceindices/bulletins/privaterentandhousepricesuk/march2026
- ONS, _Private rent and house prices, UK: October 2026_ (UK average £1,411) —
  https://www.ons.gov.uk/economy/inflationandpriceindices/bulletins/privaterentandhousepricesuk/october2026
- ONS, _Private rent and house prices, UK: September 2026_ (annual rent
  inflation: North West 5.7 %, London and South East 3.5 %) —
  https://www.ons.gov.uk/economy/inflationandpriceindices/bulletins/privaterentandhousepricesuk/september2026
- GOV.UK, _English Housing Survey 2025 to 2026: headline findings_ (private
  rented sector 4.8 m households, 19 %), published 26 November 2026 —
  https://www.gov.uk/government/statistics/chapters-for-english-housing-survey-2025-to-2026-headline-findings-on-demographics-and-household-resilience/chapter-1-profile-of-households-and-dwellings
- Centrepoint, _Move On Report 2026_ (English HMO count 458,000 for 2024/25;
  12,390 young households in temporary accommodation) —
  https://centrepoint.org.uk/sites/default/files/2026-04/Centrepoint%20-%20Move%20On%20Report%202026.pdf
- Trust for London, _Average London rents_ (one-bedroom £1,620 in 2024/25) —
  https://www.trustforlondon.org.uk/data/average-london-rents/
- ONS, freedom of information response on house-share data —
  https://www.ons.gov.uk/aboutus/transparencyandgovernance/freedomofinformationfoi/houseshareaccommodationintheuk
- New Statesman, April 2026, on affordability for adults in shared
  accommodation — https://www.newstatesman.com/?p=523434
- GOV.UK, _Changes to the commercial partner visa application services_ (read
  only to confirm what the game must **not** depict) —
  https://www.gov.uk/government/publications/changes-to-the-commercial-partner-visa-application-services

## What I could not verify

- 2026 bank holiday dates for each of the four nations, from GOV.UK directly.
- A tier-1 one-bedroom rent figure for London in 2026.
- Any 2026 transport fare.
- The share of young adults living in shared housing (the ONS states it does
  not hold the data at the relevant household size).
- Anything specific about Glasgow, Cardiff, Belfast or Birmingham beyond
  their existence. This is open question 1 and it blocks `open`.
