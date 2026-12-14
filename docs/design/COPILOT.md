# The AI copilot: Nosy

Lane 24, 14 December 2026. The founder's words: `docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md` §20 and `docs/refs/chat-prompts/2026-12-14-world-expansion-camera-admin-copilot.md` §12 and Phase 5. Both are read line by line; this file answers them point by point.

The test he set: **it must not look like a generic chatbot pasted into a corner.** It is a part of the game, built from the game's own data, and it never pretends.

## 1. Who it is

**Nosy** is the neighbour who knows everything and only ever minds your business. Every block has one. Nosy is not a character you meet on the street, has no body in the world and never appears in a cutscene: it is a voice in the margin, written like the rest of ROOMATE (short, plain, a little dry).

- **Why a neighbour and not an assistant.** A help bot reads as software. A nosy neighbour is a life-sim joke the game can carry without ever saying "AI": it knows when the hall opens because it is always at the window. That keeps the founder's line "it should be sim but no one should notice it at all".
- **Its mark.** Lucide `Ear` in a small round key: Nosy listens at the wall. Drawn on the neutral base with the place accent as its ring. One icon, one colour, nothing that blinks.
- **Its voice.** Twelve words or fewer per line. It answers first and jokes second, never the other way round. It never uses "I am an AI", never "As a language model", never an emoji. It speaks of the player as "you" and of itself as "me" only when it must ("I can't do that one for you").
- **Its humour.** One dry line at most per answer, from `packages/content/src/copilot/voice.ts`, and never about money amounts (`CLAUDE.md` §0: a joke never disguises an amount).

## 2. The entry point

Landscape phone first (`CLAUDE.md` §3). Controls on the edges, nothing across the middle.

| Size                                | Where Nosy lives                                                                                                                                                                                                                                                            |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phone landscape 844x390 and 780x360 | A 44 px touch key, 40 px to the eye, on the **right edge, one rung under the pause key**. It takes no thumb slot from the action rail at bottom right and no room in Lane 5's top-right cluster. (Built 14 Dec; Lane 5 may fold it into the cluster with design system v2.) |
| Tablet 1180x820                     | Same key, same place.                                                                                                                                                                                                                                                       |
| Desktop 1440x900                    | Same key, plus the keyboard shortcut `/` (the slash key, which nothing else binds).                                                                                                                                                                                         |
| Phone portrait                      | The rotate card covers the game; Nosy is not drawn.                                                                                                                                                                                                                         |

It is also an app on the in-game phone (Lane 4), opening the same sheet, so a player who lives in the phone finds it there.

**Discoverable, not intrusive.**

- The key is always there and always quiet. It has no badge count and no pulse at rest.
- On a player's first day only, a single coach mark (the existing `CoachMark` component) points at it once: "Lost? Nosy knows." It is never shown again.
- The key is hidden while driving, during a cutscene, during a confrontation and while a modal or full-screen card is up: the times when a tap in that corner would cost the player something.

## 3. The sheet

Opening Nosy slides a **side sheet in from the right** (never a bottom sheet, `CLAUDE.md` §3), on the existing `Sheet` component in its side-panel form.

- **Width:** 320 px full height on phone landscape. From 1000 px wide it floats under the top row, 360 px on tablet and 400 px on desktop, so the hour, purse and pause key stay whole beside it. On an 844 px phone that leaves the left 62% of the screen to the game, and the raccoon, which the camera holds near the centre, stays in view. The sheet always starts right of the centre, where the follow camera holds the raccoon, and an end-to-end test holds that at all four sizes. A camera nudge left while the sheet is open is a later polish for Lane 3, not needed for the rule.
- **The game does not pause.** Nosy is a margin, not a menu. The movement stick stays live; the action rail at bottom right is covered and returns when the sheet closes.
- **Close:** the sheet's own close key, the Nosy key again, or `Escape`. (Swipe-to-close is a later polish.) Minimise and reopen are the same key. History survives the close (unless the player turned it off, §8).
- **Height:** the whole safe-area height. At 390 px tall the sheet holds a three-line header, the conversation and the input row, and nothing is shrunk to fit: the conversation scrolls inside the sheet; the page never scrolls.

### Inside the sheet, top to bottom

1. **Header row** (44 px): the mark, "Nosy", and where Nosy thinks you are ("Market Row, by the Late Shelf"), from the knowledge layer's context, so the player sees what it is reading. A gear key opens the privacy panel (§8). A close key.
2. **Suggestion chips** (§5), at most three, one row, horizontally scrollable on the smallest phone. Tapping one asks that question.
3. **The conversation.** Player lines right-aligned on a plain neutral pill; Nosy's answers left-aligned, never in a speech-bubble tail (that is the in-world speech layer's look, and reusing it would make Nosy a character on the street).
4. **The input row:** a text field ("Ask about places, money, work…") and a send key. Voice input is not in this version (§11).

## 4. Answers are cards, not paragraphs

A Nosy answer is a short line plus, where it helps, **cards built from real records**. A card is the founder's "helpful visual card".

| Card    | Shows                                                            | From                                            |
| ------- | ---------------------------------------------------------------- | ----------------------------------------------- |
| Place   | Name, its own one-liner, district, open or not, distance on foot | the destination registry                        |
| Job     | Name, site, hours, pay, whether you can take it now and why not  | `content/work/jobs.ts`, read through `sim/work` |
| Money   | Your balance, next rent day, rent amount, what is short          | the real wallet and household                   |
| Control | The gesture or key, drawn with the same glyphs as the HUD        | `content/copilot/controls.ts`                   |

**Every card carries its source.** Each answer the knowledge layer returns lists citations (`{ source, id }`). A card cannot be drawn without one: a card type has no free-text title, only a record id that the renderer looks up. That is how "never invents a place" is enforced in the interface and not only in a test.

**Action cards.** Some cards end in one action ("Show on map", "Go here", "Open the job board"). Two kinds:

- **Looking** actions (show on the map, open a screen, explain more) change nothing and run on tap.
- **Consequential** actions (anything that spends Coins, sends a message, buys, takes a shift, books a ride, travels) never run on tap. See §6.

## 5. Contextual suggestions

The founder: "when context is available and permission is appropriate, it can provide helpful suggestions based on the player's location, current activity or situation", and "do not constantly interrupt the player".

**Inside the sheet**, the three chips are chosen from the context every time it opens: where you are, the hour, your balance against rent, what jobs are open now. Examples, all computed by the knowledge layer from real data:

- In a shop: "How do I pay here?"
- Rent due in two days and the balance short: "How do I make rent?"
- A shift open now within walking distance: "What work is on now?"
- First day: "How do I move?"

**Outside the sheet**, Nosy may raise **one quiet hint** next to its key, and only when all of these hold:

- the context permission for it is on (§8);
- the player has been still, or in the same place, for 20 seconds, so it never fires mid-action;
- it has not hinted in the last 10 sim minutes, and never the same hint twice in a day;
- nothing else is on screen (no toast, no prompt, no speech line from a roommate).

The hint is a chip of one line ("The hall wants porters till noon.") that fades after 6 seconds or on any tap, and never makes a sound (controls are silent; a hint is a control). The timings live in `packages/content/src/copilot/tuning.ts`. A player can turn hints off without turning Nosy off.

## 6. Confirm before anything happens

The founder: "It must never spend currency, send a message, purchase an item or perform another consequential action without explicit player confirmation." And: "Never pretend the copilot completed an action it did not actually perform."

1. **Nosy has no authority of its own.** The knowledge layer only reads. Its output may carry a **proposal** (`kind`, the record it is about, the cost it expects), never a command. The type of every proposal says `confirm: 'required'`; there is no other value it can hold.
2. **The confirm step.** Tapping a consequential action opens a confirm card inside the sheet: what will happen, the exact cost from the server's own quote (not Nosy's estimate), the balance after, and two keys, "Do it" (gold, the one important action) and "Not now". The default focus is "Not now".
3. **The real path.** "Do it" sends the same intent the game's own screen sends (a travel request, a shift start, a purchase), through the same server validation. Nosy never has a separate, more powerful route.
4. **Announced only after it happened.** Nosy says "Done" only when the server's reply confirms the transaction, and quotes the amount from that reply. A refusal is quoted honestly ("The till said no: not enough Coins.").
5. **Never from a hint.** A hint chip can open the sheet; it can never carry an action.
6. **Never another player.** Nosy cannot send a message, a payment or a request to anybody. It can open the inbox for you to write it yourself.

## 7. Loading and error states

| State                                   | What the player sees                                                                                                                                                        |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local answer (knowledge only)           | Instant. No spinner: a loading state that flashes for 30 ms is worse than none.                                                                                             |
| Waiting for the model                   | Three short pencil strokes drawn in sequence where the answer will appear, and the line "Asking around…" after 600 ms. The input stays usable; the send key becomes "Stop". |
| Slow (over 8 s)                         | The local answer is shown with "Here is the short version." The model's answer is dropped, not appended.                                                                    |
| Model unavailable, no key, or offline   | Nosy answers from the knowledge layer and says nothing about models. The game works fully without the provider (`DECISIONS.md`, 14 Dec).                                    |
| Rate limited                            | "That is a lot of questions. Give me a minute." The chips still work, because they are local.                                                                               |
| Question it cannot answer               | "I don't know that one yet." plus the three suggestion chips. Never a guess.                                                                                                |
| Asked about a place that does not exist | "No such place round here." plus the nearest real match, if one shares a word. Never an invented address.                                                                   |
| Confirmed action refused by the server  | The server's refusal, in its own words from `content`, and the balance unchanged.                                                                                           |

Every error has a retry where one makes sense, and every message is from `content`, never a raw error string.

## 8. Privacy controls

Behind the gear in the header, and in the Den's settings (Lane 5 owns the Den screen; the rows are Lane 24's data).

| Control         | Default | What it does                                                                                                                                                                                                  |
| --------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hints           | On      | The quiet hint chip outside the sheet.                                                                                                                                                                        |
| Use where I am  | On      | Location and the place you are in feed suggestions and "near me" answers.                                                                                                                                     |
| Use my money    | On      | Balance, rent and recent spending feed answers. Off: money questions answer in general terms only.                                                                                                            |
| Use my work     | On      | Shifts done, papers and level feed job answers.                                                                                                                                                               |
| Smarter answers | Off     | Sends the question and the context allowed above to the language model, server-side. Off until the founder supplies a key; then still off by default, and the switch says what leaves the device in one line. |
| Keep history    | On      | The conversation is kept on this device for the session's sheet. Off: each opening starts clean.                                                                                                              |
| Clear history   | —       | Wipes the conversation now, with a confirm.                                                                                                                                                                   |

Rules behind them:

- **The knowledge layer runs on the device.** With "Smarter answers" off, no question leaves the client.
- **With it on**, the server receives the question text and a context object built only from the switches that are on. It never receives another player's data, chat messages, the player's account email, or anything typed outside Nosy.
- **History is never stored on the server.** The server sees one question at a time, with at most the last four turns the client chooses to send.
- **No training, no logging of question text** beyond a hashed, length-only metric for cost monitoring (§9).

## 9. Architecture

```
client                                  server (Vercel function, api/copilot.ts)
──────                                  ──────────────────────────
NosySheet (ui)                          copilot route (item 4)
  │ question                              │ zod-validated request
  ▼                                       │ rate limit, cost cap
knowledge layer  ◄── real game data       ▼
(packages/sim/src/copilot, pure)        CopilotProvider interface
  │ Answer { lines, cards,                ├─ KnowledgeOnlyProvider (default)
  │   citations, proposals }              └─ ModelProvider (when keyed)
  ▼                                            grounded on the same Answer
confirm card ──► the game's own intent ──► the server's own rules
```

- **Knowledge layer** (`packages/sim/src/copilot/`): pure, deterministic, no clock or randomness of its own. Input: a question and a `CopilotContext` (built only from what privacy allows). Output: an `Answer` whose every card and proposal cites a real record. Reads the destination registry through one `PlaceSource` interface (§10), the controls, the jobs through `sim/work`, rent through `sim/economy/household`, the balance from the wallet.
- **Words** (`packages/content/src/copilot/`): topics and their trigger words, the controls table, every line Nosy says, and the tuning numbers. Nothing Nosy says is written in the sim.
- **Provider interface** (item 4): `CopilotProvider.answer(request) → Promise<ProviderReply>`. The default provider returns the knowledge layer's answer. A model provider, when keyed, receives the knowledge layer's answer and citations as grounding and may only rephrase and order it; its output is checked again, and any place name or amount not in the grounding is dropped before it reaches the player.
- **Secrets:** the key is a server environment variable (`ANTHROPIC_API_KEY`, empty line in `.env.example`), read only in `packages/copilot/src/vercel.ts`. It is never in the client bundle; `tools/guards/copilot-secrets.test.ts` enforces it. The founder pastes it in Vercel himself (`docs/DEPLOY.md`, "Nosy").
- **Safe boundaries:** the provider's only tools read real data through the knowledge layer and the destination registry (`find_place`, `wallet_balance`, `rent_status`, `jobs_available`, `controls_help`), and it answers through a `reply` tool of references. It cannot change currency, grant items, touch another account or run an admin action, because nothing in its path can.
- **Rate limit and cost:** per player, 6 model questions a minute and 60 a day, then local answers only; per address, 30 requests a minute; token budgets a day per player and for everyone. All in `content/copilot/engine.ts`. Each model call logs tokens and latency, never the text. An admin kill switch and a per-player usage view sit in Postgres (`docs/design/ADMIN.md` §4).
- **The engine** is `packages/copilot` (server only) behind `POST /api/copilot`; the client calls it through `apps/client/src/copilot/api.ts`, which answers locally when "Smarter answers" is off or anything fails.
- **Abuse:** questions are capped at 280 characters; the server strips markup; a question that asks Nosy to act ("buy me…") is answered with a proposal and the confirm card, never an action.

## 10. The destination registry

Lane 15's registry (`docs/design/MAP.md`, `packages/sim/src/navigation/registry.ts`) is what Nosy reads, through one interface, `PlaceSource` (`packages/sim/src/copilot/places.ts`). `registryPlaceSource` is built from `buildRegistry(defaultRegistryInput())`, the same records the map draws, without the transit stops. A job whose site is an address the registry does not list (the market block, a landing) is shown at the nearest registry place it sits in (`placeWithin`), never at an address the map cannot point at. Tests run the "never a place outside the registry" checks against the real registry and against a fake one.

Next to read: Lane 11's brand bible (`content/brands/`, hours and districts), for "where can I eat now" and "what is open", cited to the brand record. Not in this branch yet.

## Colour

Nosy's stylesheet reads its own names (`--nosy-surface`, `--nosy-raised`, `--nosy-text`, `--nosy-accent`, …), set once at the top of `apps/client/src/copilot/nosy.module.css` from today's tokens. Moving to Lane 5's design system v2 or Lane 25's identity parts is that one block. Gold is spent once on the sheet: the confirm card's "Do it". The send key, the Nosy mark and consequential actions are neutral, as the founder's neutral-foundation directive asks.

## 11. Not in this version

- **Voice.** The founder said "optional voice interaction if supported". Speech recognition in the browser is uneven on phones and sends audio to a third party on some. It waits for a ruling and a privacy line of its own. Logged in `docs/IDEAS.md`.
- **Story hints.** The knowledge layer has a slot for the active mission's next step, read from `sim/quests`. Story spoilers need Lane 8's spoiler levels first, so story answers say only the current objective's own text.
- **Multiplayer questions** ("where are my roommates?") wait for presence data the client already has but has not exposed to a pure reader.

## 12. Build order (Lane 24's queue)

1. This document.
2. The knowledge layer, pure and tested: every answer cites a real record; it never returns a place outside the registry.
3. The interface on design system v2 (or today's tokens until v2 lands), and the confirm flow, tested: nothing consequential without a confirm.
4. The provider interface, the knowledge-only provider, the server route with zod, rate limit and cost cap, and the empty key line.
