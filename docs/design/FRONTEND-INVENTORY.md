# Frontend inventory: every surface a player can see

**Owner of completeness: Lane 5** (coordinator's order, 14 December night). The founder's
standard is in `docs/refs/chat-prompts/2026-12-14-sleeping-and-whole-frontend-promise.md`:
the whole frontend is upgraded, every little thing, to industry standard and beyond the
references. Screenshots in `docs/screens/current-build/` are the old look.

Walked from `apps/client/src` on 14 December night. A row is one surface a player sees.
Every row is upgraded onto **one system**: Lane 25's identity (icon family, button family,
motion and flow transitions) on Lane 5's tokens and design system v2
(`docs/design/DESIGN-SYSTEM.md` §1a), day and night.

**Status**

- **Old** — the build before v2: v1 kit sizes, hand-drawn surfaces or v1 colour roles.
- **v2 kit** — on the neutral base and the v2 sizes (`--key`, `--chip`, `--icon`, reach),
  waiting for Lane 25's families. Not finished.
- **New** — on Lane 25's families, shot at 844x390, 780x360, 1180x820, 1440x900 with close
  crops, beside its reference, and passed by the coordinator. **No row is New yet.**

**Proof for every row:** shots at the four playing sizes plus close crops, saved in
`docs/screens/<area>/`, beside the reference named in the row, day and night where the
surface changes with the hour.

**References (short names)**

- **ID** — identity boards, `docs/refs/identity/` (menu, creator, four-screen board).
- **EXP** — `docs/refs/experience/` (numbered; e.g. EXP-14 mobile social HUD side rail,
  EXP-17 choices beside the pair, EXP-11 speech bubble, EXP-23 floating markers).
- **BAR** — `docs/refs/benchmark/2026-12-14-quality-bar/` and `…-high-gen/`.
- **CHAR** — approved T-poses, `docs/refs/characters/` (preserved, never replaced).
- **ACC** — `docs/refs/accessories/`.
- **CHAT** — `docs/refs/chat-prompts/` (the founder's own words for the area).

Owners follow `docs/LANES.md`, Cloud E section (6515e80): Lane 5 keeps the tokens, design
system v2, the shared kit (§9), the HUD (§3) and the completeness of this whole list;
Lane 35 takes §1, §2 and §5, Lane 36 takes §6 and §7, Lane 4 keeps §4 and Lane 8 keeps §8,
all on Lane 5's kit. "Content" names the lane that owns what is in a surface.

## 1. Opening and shell

| #    | Surface                               | File(s)                                                                            | Owner                       | Status                       | Reference           |
| ---- | ------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------- | ---------------------------- | ------------------- |
| 1.1  | Boot / first load card                | `screens/BootScreen.tsx`                                                           | L35 on L5 kit               | Old (identity colours moved) | ID-01               |
| 1.2  | Scene loading                         | `app/SceneLoading.tsx`, `ui/LoadingState.tsx`, `ui/Spinner.tsx`, `ui/Skeleton.tsx` | L35 on L5 kit               | Old                          | ID-01, BAR          |
| 1.3  | Rotate card (portrait)                | `overlay/RotateCard.tsx`                                                           | L35 on L5 kit               | Old                          | ID-01, CLAUDE.md §3 |
| 1.4  | Title                                 | `screens/TitleScreen.tsx`, `ui/Wordmark.tsx`, `ui/NightCity.tsx`                   | L35 on L5 kit               | Old                          | ID-02               |
| 1.5  | Welcome / tour                        | `screens/WelcomeScreen.tsx`                                                        | L35 on L5 kit               | Old                          | ID-01               |
| 1.6  | Account panel, sign-in fields         | `auth/AccountPanel.tsx`, `auth/AccountCard.tsx`, `auth/AuthField.tsx`              | L35 on L5 kit (content: L4) | Old                          | ID-02               |
| 1.7  | Home (main menu)                      | `screens/HomeScreen.tsx`, `screens/navigation.tsx`                                 | L35 on L5 kit (content: L4) | Old                          | ID-02               |
| 1.8  | Join gate, connection overlay         | `net/JoinGate.tsx`, `net/ConnectionOverlay.tsx`                                    | L35 on L5 kit               | Old                          | ID-01               |
| 1.9  | Error screen, error boundary          | `screens/ErrorScreen.tsx`, `ui/ErrorBoundary.tsx`, `ui/FailureState.tsx`           | L35 on L5 kit               | Old                          | ID-01               |
| 1.10 | Sub-header (back key on every screen) | `screens/SubHeader.tsx`, `ui/TopBar.tsx`                                           | L35 on L5 kit               | v2 kit                       | ID-02               |

## 2. Character

| #   | Surface                                                      | File(s)                                                                  | Owner                       | Status | Reference   |
| --- | ------------------------------------------------------------ | ------------------------------------------------------------------------ | --------------------------- | ------ | ----------- |
| 2.1 | Character creator (big preview, studio light, smooth camera) | `screens/CreateCharacterScreen.tsx`, `scene/studio/*`                    | L35 on L5 kit (content: L4) | Old    | ID-03, CHAR |
| 2.2 | Raccoon preview card                                         | `screens/RaccoonPreview.tsx`, `ui/FlatRaccoon.tsx`, `ui/RaccoonMark.tsx` | L35 on L5 kit               | Old    | CHAR        |
| 2.3 | Wardrobe, outfit rail                                        | `screens/WardrobeScreen.tsx`, `screens/wardrobe/OutfitRail.tsx`          | L35 on L5 kit (content: L4) | Old    | ACC, ID-03  |
| 2.4 | Profile, stats                                               | `screens/ProfileScreen.tsx`, `screens/StatsScreen.tsx`                   | L35 on L5 kit (content: L4) | Old    | ID-01       |

## 3. In-play HUD

| #    | Surface                                                 | File(s)                                                                                                                                                          | Owner                           | Status                                   | Reference      |
| ---- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ---------------------------------------- | -------------- |
| 3.1  | Status chip (meters, face)                              | `hud/StatusChip.tsx`                                                                                                                                             | L5                              | v2 kit                                   | EXP-14         |
| 3.2  | Clock, coins (house jar)                                | `hud/ClockPill.tsx`, `hud/CoinPill.tsx`                                                                                                                          | L5                              | v2 kit                                   | EXP-14         |
| 3.3  | Quest chip                                              | `ui/QuestCard.tsx`                                                                                                                                               | L5                              | v2 kit                                   | EXP-14         |
| 3.4  | Story pill                                              | `story/missions/StoryCard.tsx`, `StoryPill.tsx`                                                                                                                  | L5 (content: L8)                | v2 kit (folds to a key on short screens) | EXP-14         |
| 3.5  | Pause key, hide-HUD key, Nosy slot                      | `screens/FlatScreen.tsx`, `hud/HideHudKey.tsx`, `hud/HudSlot.tsx`                                                                                                | L5 (slot filled by L24)         | v2 kit                                   | EXP-14         |
| 3.6  | Joystick                                                | `input/Joystick.tsx`                                                                                                                                             | L5 (feel: L3)                   | Old                                      | EXP-08         |
| 3.7  | Action key, greet key, Go key, way out                  | `hud/ActionPrompt.tsx`, `ui/HotKey.tsx`, `hud/WayOut.tsx`                                                                                                        | L5                              | v2 kit                                   | EXP-08         |
| 3.8  | Radial menu, emote key                                  | `ui/RadialMenu.tsx`, `hud/EmoteButton.tsx`                                                                                                                       | L5                              | v2 kit                                   | EXP-09         |
| 3.9  | Pair choices beside the pair                            | `hud/PairChips.tsx`                                                                                                                                              | L5                              | v2 kit                                   | EXP-17         |
| 3.10 | Action panel, doing card, progress ring                 | `hud/ActionPanel.tsx`, `hud/DoingCard.tsx`, `hud/ProgressRing.tsx`                                                                                               | L5                              | Old                                      | EXP-08         |
| 3.11 | Needs panel, need bars                                  | `hud/NeedsPanel.tsx`, `ui/NeedBar.tsx`, `ui/Meter.tsx`                                                                                                           | L5                              | Old                                      | EXP-14         |
| 3.12 | Roommate panel, person panel                            | `hud/RoommatePanel.tsx`, `hud/chat/PersonPanel.tsx`                                                                                                              | L5                              | Old                                      | EXP-22         |
| 3.13 | Room title, place title, place transition               | `hud/RoomTitle.tsx`, `world/place/PlaceTitle.tsx`, `world/place/PlaceTransition.tsx`                                                                             | L5 (content: L2)                | Old                                      | BAR            |
| 3.14 | Alert card, event sheet, curtain                        | `hud/AlertCard.tsx`, `ui/AlertCard.tsx`, `hud/EventSheet.tsx`, `hud/Curtain.tsx`                                                                                 | L5                              | Old                                      | ID-01          |
| 3.15 | Offscreen markers, world tags, focus ring               | `hud/OffscreenMarkers.tsx`, `game/WorldTagLayer.tsx`, `game/TagProjector.tsx`, `game/FocusRing.tsx`, `ui/ActionTag.tsx`                                          | L5                              | Old                                      | EXP-23         |
| 3.16 | Action feedback, reaction marks                         | `game/ActionFeedback.tsx`, `hud/ReactionLayer.tsx`, `ui/ReactionMark.tsx`                                                                                        | L5                              | Old                                      | EXP-09         |
| 3.17 | Nameplates (flat and network)                           | `hud/Nameplates.tsx`, `ui/Nameplate.tsx`, `net/Nameplate.tsx`                                                                                                    | L5                              | Old                                      | EXP-08         |
| 3.18 | Speech bubbles                                          | `hud/SpeechLayer.tsx`, `ui/SpeechBubble.tsx`, `hud/chat/NetSpeechLayer.tsx`                                                                                      | L5                              | Old                                      | EXP-11         |
| 3.19 | Street HUD                                              | `hud/StreetHud.tsx`                                                                                                                                              | L5                              | v2 kit                                   | EXP-14         |
| 3.20 | Online bar, offline key, presence                       | `net/play/PlayNetBar.tsx`, `net/play/PlayPresence.tsx`, `net/NetHud.tsx`                                                                                         | L5                              | v2 kit                                   | EXP-14         |
| 3.21 | Coach marks, flat tips, flat coach, flat pulse          | `ui/CoachMark.tsx`, `screens/FlatTips.tsx`, `screens/FlatCoach.tsx`, `screens/FlatPulse.tsx`                                                                     | L5 (words: L6)                  | Old                                      | ID-01          |
| 3.22 | Portal prompt, drive prompt, counter prompt, lift panel | `world/place/PortalPrompt.tsx`, `world/transit/DrivePrompt.tsx`, `world/venue/CounterPrompt.tsx`, `world/venue/CounterPanel.tsx`, `world/building/LiftPanel.tsx` | L5 (content: L2, L12, L11, L10) | Old                                      | EXP-08         |
| 3.23 | Hospital visit (Mend)                                   | `world/hospital/MendVisit.tsx`                                                                                                                                   | L5 (content: L1)                | v2 kit                                   | BAR            |
| 3.24 | Confrontation                                           | `screens/confrontation/*`                                                                                                                                        | L5                              | Old                                      | EXP-16         |
| 3.25 | Night variants of every HUD row                         | `theme/ContextTheme.tsx`, `styles/themes.css`                                                                                                                    | L5                              | v2 kit (accent only)                     | BAR night refs |

## 4. Phone and its apps

| #   | Surface                                              | File(s)                                          | Owner         | Status    | Reference           |
| --- | ---------------------------------------------------- | ------------------------------------------------ | ------------- | --------- | ------------------- |
| 4.1 | Phone key and frame                                  | `hud/phone/PhoneKey.tsx`, `hud/phone/Phone.tsx`  | L4 on L5 kit  | Old       | CHAT (phone), ID-01 |
| 4.2 | Phone wallet                                         | `hud/phone/Wallet.tsx`                           | L4 on L5 kit  | Old       | ID-01               |
| 4.3 | Phone messages                                       | `hud/phone/Messages.tsx`                         | L4 on L5 kit  | Old       | ID-01               |
| 4.4 | Chat: sheet, history, talk, record, live mic, safety | `hud/chat/*`                                     | L4 on L5 kit  | Old       | EXP-11              |
| 4.5 | Nosy copilot sheet and confirm card                  | not in the client yet (`docs/design/COPILOT.md`) | L24 on L5 kit | Not built | COPILOT.md, CHAT    |

## 5. Pause, settings, help

| #   | Surface                                                                    | File(s)                                                                                   | Owner                       | Status | Reference |
| --- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------- | ------ | --------- |
| 5.1 | Pause sheet, cards, way map                                                | `screens/pause/*`                                                                         | L35 on L5 kit (content: L4) | Old    | ID-01     |
| 5.2 | Settings (sound, display, camera; Ambience and Voices sliders pending L16) | `screens/SettingsScreen.tsx`, `ui/Slider.tsx`, `ui/Toggle.tsx`, `ui/SegmentedControl.tsx` | L35 on L5 kit               | Old    | ID-01     |
| 5.3 | The Den (profile settings), handle and blurb sheets, Nosy rows             | `screens/den/*`                                                                           | L35 on L5 kit               | Old    | ID-01     |
| 5.4 | Mileposts, Lights Out card                                                 | `screens/den/MilepostsScreen.tsx`, `screens/den/LightsOut.tsx`                            | L35 on L5 kit               | Old    | ID-01     |
| 5.5 | Help, ask, report, safety                                                  | `screens/AskScreen.tsx`, `hud/chat/ChatSafety.tsx` (help screen itself: L6)               | L35 on L5 kit (content: L6) | Old    | ID-01     |
| 5.6 | Day recap, week recap, last night, save notice                             | `screens/parts/*`                                                                         | L35 on L5 kit               | Old    | ID-01     |

## 6. Money, things, work, life

| #   | Surface                                     | File(s)                                                                                                          | Owner                             | Status                                                                                           | Reference |
| --- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------ | --------- |
| 6.1 | The Jar (wallet), wallet panels, live shop  | `screens/JarScreen.tsx`, `screens/account/*`                                                                     | L36 on L5 kit                     | v2 kit (L36: Jar on the life layout; live-account wallet panels not shot, need a server account) | ID-01     |
| 6.2 | Trail, Stash, Papers, Send, send-coin sheet | `screens/TrailScreen.tsx`, `StashScreen.tsx`, `PapersScreen.tsx`, `SendScreen.tsx`, `net/play/SendCoinSheet.tsx` | L36 on L5 kit                     | v2 kit (L36: Trail, Stash, Papers, Send; send-coin sheet still Old)                              | ID-01     |
| 6.3 | Inventory, pockets, item icons              | `screens/InventoryScreen.tsx`, `screens/parts/Pockets.tsx`, `screens/parts/itemIcons.tsx`                        | L36 on L5 kit                     | v2 kit (L36)                                                                                     | ID-01     |
| 6.4 | Shop and checkout                           | `screens/ShopScreen.tsx`, premium shop card (L25)                                                                | L36 on L5 kit (content: L11, L25) | v2 kit (L36: local shop; live shop not shot, needs a server account)                             | BAR, CHAT |
| 6.5 | Work: jobs, job sheet, shift run, pay slip  | `screens/work/*`                                                                                                 | L36 on L5 kit                     | v2 kit (L36: board; shift run and pay slip Old layout)                                           | ID-01     |
| 6.6 | Larder: buy, cook                           | `screens/larder/*`                                                                                               | L36 on L5 kit                     | v2 kit (L36: board; cook sheet Old layout)                                                       | ID-01     |
| 6.7 | Life: well, night, spells                   | `screens/life/*`                                                                                                 | L36 on L5 kit                     | v2 kit (L36)                                                                                     | ID-01     |
| 6.8 | Friends, leaderboard, events                | `screens/FriendsScreen.tsx`, `LeaderboardScreen.tsx`, `EventsScreen.tsx`                                         | L36 on L5 kit (content: L4)       | v2 kit (L36)                                                                                     | ID-01     |

## 7. Travel, map, vehicles, places

| #   | Surface                                            | File(s)                                             | Owner                             | Status                           | Reference    |
| --- | -------------------------------------------------- | --------------------------------------------------- | --------------------------------- | -------------------------------- | ------------ |
| 7.1 | Map and navigation                                 | `screens/MapScreen.tsx`, `screens/map/*`            | L36 on L5 kit (content: L15)      | Old                              | CHAT (map)   |
| 7.2 | Journey card and sheet, travel sheet               | `screens/journey/*`, `screens/map/TravelSheet.tsx`  | L36 on L5 kit (content: L15, L1)  | Old                              | CHAT (map)   |
| 7.3 | Kerb (ride), jar drop                              | `screens/transit/*`                                 | L36 on L5 kit (content: L12)      | v2 kit (L36: kerb; jar drop Old) | BAR          |
| 7.4 | Forecourt (dealership), vehicle shot, 360 showroom | `screens/yard/*`, `world/transit/VehicleStudio.tsx` | L36 on L5 kit (content: L12, L25) | Old                              | BAR vehicles |
| 7.5 | Place screen, destination and property cards       | `screens/PlaceScreen.tsx` (cards from L25)          | L36 on L5 kit                     | Old                              | BAR          |

## 8. Story mode

| #   | Surface                                     | File(s)                                          | Owner        | Status | Reference    |
| --- | ------------------------------------------- | ------------------------------------------------ | ------------ | ------ | ------------ |
| 8.1 | Story sheet (mission card)                  | `story/missions/StorySheet.tsx`                  | L8 on L5 kit | Old    | CHAT (story) |
| 8.2 | Cutscene stage, letterbox, skip, title card | `story/missions/StoryStage.tsx`, `StoryFace.tsx` | L8 on L5 kit | Old    | CHAT (story) |
| 8.3 | Story chip                                  | `story/StoryChip.tsx`                            | L8 on L5 kit | Old    | EXP-14       |

## 9. Shared kit and system states

| #   | Surface                                                                           | File(s)                                                                                       | Owner         | Status                 | Reference  |
| --- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------- | ---------------------- | ---------- |
| 9.1 | Buttons, icon buttons, chips                                                      | `ui/Button.tsx`, `ui/IconButton.tsx`, `ui/Chip.tsx`                                           | L25 internals | v2 kit (L25 restyling) | L25 family |
| 9.2 | Panels, sheets, modals, screens                                                   | `ui/Panel.tsx`, `ui/Sheet.tsx`, `ui/Modal.tsx`, `ui/Screen.tsx`, `ui/surface.module.css`      | L5            | v2 kit                 | ID-01      |
| 9.3 | Toasts                                                                            | `ui/Toast.tsx`                                                                                | L5            | Old                    | ID-01      |
| 9.4 | Empty, loading, failure, offline states                                           | `ui/EmptyState.tsx`, `ui/LoadingState.tsx`, `ui/FailureState.tsx`, `net/play/play.module.css` | L5            | Old (offline key v2)   | ID-01      |
| 9.5 | Menu rows, choice buttons, option tiles, tab bar, field, badge, avatar, coin chip | `ui/*`                                                                                        | L5            | v2 kit                 | ID-01      |
| 9.6 | Player list panel                                                                 | `ui/PlayerListPanel.tsx`                                                                      | L5            | Old                    | EXP-14     |
| 9.7 | Gallery (every part on one page, for review)                                      | `ui/gallery/Gallery.tsx`                                                                      | L5            | Old                    | —          |

## Not player-visible (left out on purpose)

`dev/*`, `perf/DebugOverlay.tsx`, `app/DevRecap.tsx`, `screens/CharacterTestScreen.tsx`,
`world/preview/*`, `world/transit/TrafficHarness.tsx`: tools for us, never in a player
build. The 3D world itself (scene, world, buildings, people) is the other lanes' and is
judged by `docs/GRAPHICS.md`, not by this list.
