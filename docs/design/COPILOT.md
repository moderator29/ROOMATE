# The copilot

Owner: Lane 24 (moved from Lane 6 on 14 December; Lane 6 wrote this first design). Sources: §20 of
`docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md`, and §12,
§13 and the map copilot section of
`docs/refs/chat-prompts/2026-12-14-frontend-transformation-camera-world-map.md`.

**Decision on record** (`docs/DECISIONS.md`, 14 December): the copilot needs a model
provider key. It is designed now and built once the founder provides a key through the
secure form. The game works fully without it.

## 1. What it is

The copilot is a raccoon on the other end of the phone: the flat's know-it-all
neighbour, who answers in a line or two, dry and kind, and points at the real thing in
the game. It is not a chat window pasted in a corner.

- **Name:** the founder chooses it. Until then, the screens say "Ask around".
- **Where it lives:** an app in the phone, plus one key in the pause menu. On the
  street, a small "?" chip appears beside the action button only when there is
  something worth saying here, and only once per place. It never sits in the middle of
  the screen.
- **How it looks:** a side sheet in landscape, under 40% of the width. The raccoon's
  portrait sits at the top. Answers are short cards. Any answer that names a place,
  item or action ends in a button that opens the real thing: Show on map, Open the
  shop, Start the walk.

## 2. What it can help with

Controls, the map and travel, places to eat, shop and meet, jobs and earning, rent and
household duties, the wallet, customising the raccoon, vehicles, social and
multiplayer, missions, and the rules of the game.

## 3. The rule that matters: only real game facts

The model never answers from its own memory of the game. Every answer is built from
facts the game hands it, through tools that read the same data the screens read.

| Tool                 | Reads                                                           | Returns                                                           |
| -------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------- |
| `where_am_i`         | the place store and the room                                    | place id, name, district                                          |
| `places_near(kind?)` | `packages/content` city and venue records, and the travel graph | real places, with walking time from `travelTarget`                |
| `route_to(place)`    | the journey planner (Lane 1)                                    | the options that exist, and their real prices and times           |
| `wallet_summary`     | the player's own purse and the household jar (read only)        | two numbers, labelled as two purses                               |
| `what_can_i_do_here` | `interactablesInRange` and `interactionTargets`                 | the verbs on offer now, with refusals                             |
| `jobs_open`          | the jobs content and the clock                                  | jobs and their hours                                              |
| `explain(topic)`     | a written help index in `packages/content/src/help/`            | one entry. These are human-written, short, and reviewed like copy |

How it stays honest:

- If no tool returns it, the copilot says it does not know, and offers the map or Help.
- It never names a place, a price or a time a tool did not return. A unit test feeds
  every tool's output into the answer checker. The checker rejects any place name or
  coin figure in the answer that is not in the tool results.
- Money is always attributed to the purse it came from (the jar or your own coins). It
  is never summed, and never described as spent unless the wallet returned a receipt.

## 4. Actions: always proposed, never taken

- The copilot can **propose** an action: Walk there, Take a taxi (12 coins), Buy the
  slippers (55 coins), Send a message.
- A proposal is a card with exactly what will happen and the price. The action runs only
  when the player taps Confirm on that card, and it runs through the same intent the
  normal button sends. The server validates it as usual.
- It never chains actions, and never spends, buys, sends or travels on its own. No
  setting turns that off.

## 5. Context and privacy

- **Off by default:** sending context. The first time, a short card explains what is
  sent (place, nearby things, the two purse totals, the last interaction) and asks.
  Settings has a "Copilot can see where I am" toggle, and "Clear my copilot history".
- **Never sent:** messages from other players, other players' names, account
  details, tokens.
- **History** stays on the device for the session. Nothing is stored on the server
  except a count per day, for rate limiting.

## 6. Where the key lives

- A small server endpoint beside the game server holds the provider key as a secret
  (`CLAUDE.md` §11). The browser never sees it.
- The endpoint takes the question and the tool results. It applies a per-player daily
  limit and a hard output-length cap, and returns the answer and any proposals.
- Which provider is the founder's choice, because it costs money. Until then, the
  endpoint answers from the help index alone, with no model. Offline, the phone app says
  it needs a connection and shows the help index, which works offline.

## 7. States

| State         | What the player sees                                                                                                                      |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| First open    | the raccoon, one line of hello, three suggestions built from where they are ("Food near here", "How do I get to work", "What's rent day") |
| Thinking      | the portrait's ear twitch, and "Asking around..." after 400 ms; never a spinner over the game                                             |
| Answer        | a short card, with buttons to real things                                                                                                 |
| Does not know | "No idea, honestly. Want the map?" plus Map and Help                                                                                      |
| Limit reached | "That's enough questions for today. The help pages still work."                                                                           |
| Error         | "Lost the signal. Try again?" with Retry. What was typed is kept                                                                          |
| No key yet    | the help index, and nothing pretending to be smart                                                                                        |

## 8. Acceptance

- Unit test: the answer checker rejects an invented place, an invented price, and money
  attributed to the wrong purse.
- Unit test: no tool result leads to an action without a confirmation intent.
- E2E with a stubbed endpoint: ask "where can I eat", get real places, tap Show on map,
  and the map opens on that place.
- Screens at the four sizes. The sheet never covers the middle of the frame on a phone.
