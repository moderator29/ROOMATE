# The first 15 minutes

16 December 2026. Written for follow-up 14, the advisor's note 3: *make the first gameplay experience addictive*. Read it beside `docs/founder/COMEDY-LIBRARY.md`, because the comedy is what hooks people. This page is a plan for what the player feels. It is not a list of features.

**Rules this page keeps:**
- No faked money event. Every coin, rent figure and streak reward in these 15 minutes is a real one from the economy.
- No promise the game cannot keep (the advisor's note 1).
- Every beat works on a phone held sideways, with one thumb on each side.

## The promise of the opening

In 15 minutes the player should have:
1. laughed at least twice;
2. won something small;
3. been the victim of a roommate's gag;
4. got their own back;
5. left with a reason to come back tomorrow.

If one of those is missing, the opening is not done.

## The beats, minute by minute

| When | Beat | What the player feels | What carries it |
|---|---|---|---|
| 0:00–0:30 | **The hook** | "This flat is alive, and it is a mess." | The flat loads already in motion. A roommate is caught at the fridge at 3am, the face goes from `guilty` to `cheeky`, and the excuse lands ("Food poisoning doesn't respect office hours"). The player's own raccoon reacts with a `side-eye`. No menu stands between Play and the first laugh. |
| 0:30–2:00 | **The quick win** | "I did a thing and the flat noticed." | One chore an arm's length away (the dishes). Finishing it fires the `chore-done` face reaction (`proud`, then `smug`). A roommate who sees it looks `happy`, a heart mark rises, and the household's real cleanliness goes up. It is a non-money win: pride and a flat that looks better. |
| 2:00–5:00 | **The funny roommate moment** | "These guys are idiots and I love them." | A roommate pulls a small, harmless gag on the player (the invisible cleaner sweeping rubbish to the other side of the room, or the socks found under his own bed). The roommate's face runs `scheming`, then `laughing`, then `crying-laughing`. The player's face gasps. The player gets a prank chip back the same minute. |
| 5:00–8:00 | **Getting your own back** | "My turn." | The player pranks back. `prank-landed` gives the victim a gasp turning to anger, and gives the player the laugh. This is the first big comedy beat the player authored. |
| 8:00–12:00 | **The pressure** | "Uh oh, rent." | The real rent countdown appears with the real days left. `rent-due` puts `nervous` on everyone's face. The player sees a way to earn (a shift, a gig) and the flat's shared jar. No money is invented to make the moment work. |
| 12:00–15:00 | **The invite and the cliffhanger** | "My friend needs to see this." | The spare room is shown empty, with a door the flat cannot open alone. The invite card says one line: *your roommate's bed is still empty*. The day ends on tomorrow's daily gag, teased and not shown. |

## Why they come back tomorrow

Every session end shows the single strongest **real** reason to return, picked by `returnHook` in `packages/sim`, in this order:
1. **A prank waiting.** A friend or roommate has set something up in your flat. This is the most personal hook, so it wins.
2. **Rent soon.** Shown when the real rent is due within two days, with the real figure.
3. **The streak.** Shown when keeping tomorrow reaches a real milestone, or saves a streak of three days or more.
4. **Tomorrow's gag.** Always available. Each real day a roommate has a new bit (`DAILY_GAGS`), picked from the house seed so two tabs agree, and never the same bit two days running.

## The invite moment

The invite comes after the player has laughed and won. It is never in the first minute.

The hook is a seat: the empty bed in the spare room, the fourth chair at the table, a prank that needs two people. "Invite a roommate" is the one gold action on that card. If the player declines, the gag still plays with a computer-run roommate, so nobody is punished for playing alone.

## What makes it addictive and not cheap

- **Short loops with a visible result.** Every action changes a face, a mark or the room within a second (`FACE_REACTIONS`).
- **Variable comedy.** The daily gag and the roommates' choices are seeded and rotate, so tomorrow is never quite today.
- **Ownership.** It is your flat, your raccoon, your prank back.
- **Social stakes.** A friend's prank waiting beats any timer.
- **No dark patterns.** No fake scarcity, no fake money, no loss-aversion countdown on things that are not real.

## Built now (16 December)

These are the cheapest pieces with the most effect. All are data in `packages/content`, pure rules in `packages/sim`, and tested:
1. **`FIRST_SESSION_BEATS` and `firstSessionBeat`** (`content/firstPlay/beats.ts`, `sim/firstPlay/beats.ts`). This is the beat plan above as data. It says which beat is due from the seconds played and what the player has already done. A beat the player reaches early is skipped forward, never forced.
2. **`DAILY_GAGS` and `dailyGag`** (`content/firstPlay/dailyGags.ts`, `sim/firstPlay/dailyGag.ts`). One roommate's bit per real day, seeded by house and day, never the same two days running, and drawn from the comedy library.
3. **`returnHook`** (`sim/firstPlay/returnHook.ts`). It picks the strongest real reason to come back from the real state: a prank waiting, rent days, the streak, tomorrow's gag.
4. **Faces react to all of it** (`FACE_REACTIONS`, follow-up 16): chore done, rent due, prank landed, meal, mess, arrival, door knock.

## Next, in order

1. Wire `firstSessionBeat` into the flat's coach card, so the 0:30 chore is pointed at and the 2:00 gag is staged by the comedy director.
2. Show `returnHook` on the day-end recap and the pause sheet, in one line with one icon.
3. Have a computer-run roommate stage the daily gag in the flat on the player's first visit each day.
4. Prank-waiting needs the server's flat state: when a friend leaves a prank, it is stored and shown on their next visit.
5. Measure it: time to first laugh, chore completion inside 2 minutes, and day-2 return. These need analytics (PostHog, a later stage), so until then use Playwright timings.
