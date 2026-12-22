# Reference library

Started by the design lane, 22 December 2026. Public talks, papers and documentation worth an hour of each lane's time, with what to take from each. Learn the technique; copy no art, no layout and no wording. Other games may be named in this folder and nowhere else in the repository. Every link here was opened or found by search on the day it was added; a lane that uses one adds a line saying what it took.

Add to your own section. Keep the note to what to learn, not what the page says.

## Design (interface, first screens, icons)

Pictures: none are kept here. Every source below is another studio's or publisher's work, so each is a link and a note on the one technique to take; our own before and after pictures are in `docs/screens/t22-design/`.

| # | What | Where | The one thing to learn | Licence or use |
| --- | --- | --- | --- | --- |
| 1 | Game UI Database, as introduced by its maker | https://80.lv/articles/game-ui-database-collecting-references-to-inspire-designers/ | A searchable wall of shipped screens by screen type. Look up "character creation" and "customisation" and count how many put the character at full height with the choices in a strip at one edge: nearly all of the good ones. That count is why our creator is a stage and a strip, not a panel. | Reference site of other publishers' screenshots: look, do not copy or store. |
| 2 | "Tenacious Design and the Interface of Destiny" (David Candland, GDC), as covered | https://kotaku.com/what-destiny-s-menus-could-have-looked-like-1765527082 and https://kotaku.com/watch-the-evolution-of-destiny-s-user-interface-1782289001 | A character screen where the character is the screen and the gear sits round them; and how many whole designs were thrown away to get there. Technique: lay the screen out round the figure first, controls second. | Press coverage of a talk: link only. |
| 3 | UI with personality (Joe Kowalski, Double Fine, GDC Vault video) | https://gamedeveloper.com/design/video-how-double-fine-s-joe-kowalski-makes-ui-with-personality | Give the interface one thing only this game has. Ours: the raccoon himself, the day bar, the earned moment. | Talk video: link only. |
| 4 | Designing an immersive interface for a card game (Derek Sakamoto, GDC 2015) | https://gamedeveloper.com/design/video-designing-an-immersive-user-interface-for-i-hearthstone-i- | Physicality: a control answers like a thing that was pressed (ours: 80 ms, scale to 0.97, a haptic), and nothing appears without travelling. | Talk video: link only. |
| 5 | Designing UI that helps immerse players (GDC video) | https://www.gamedeveloper.com/design/video-designing-great-ui-that-helps-immerse-players-in-your-game | Sort every piece of information into "in the world" or "on glass over it". Our surface rule (ink over the live world, daylight where the player stops) is this sort, written down. | Talk video: link only. |
| 6 | The value of "less is more" (a minimal transit puzzle's developers, GDC 2017 preview) | https://www.gamedeveloper.com/design/attend-gdc-2017-and-learn-the-value-of-less-is-more-from-a-i-mini-metro-i-dev | Flat colour and one typeface can carry a whole product if every colour means one thing. Ours: gold means chosen or earned and nothing else. | Article: link only. |
| 7 | Video game UI and UX basics (engine maker's guide) | https://unity.com/blog/video-game-ui-ux-basics | The four kinds of game interface (in the world, on the screen, attached to an object, outside the fiction) as a checklist for each HUD element. | Article: link only. |
| 8 | "Juice" and game feel, a survey (Pichlmair and Johansen) | https://arxiv.org/pdf/2011.09201 | Feedback has a budget: amplify the few moments that matter. It is why the spring curve and the huge figure are kept for the earned moment. | arXiv preprint: read and cite. |
| 9 | Tabs pattern, WAI-ARIA Authoring Practices (W3C) | https://www.w3.org/WAI/ARIA/apg/patterns/tabs/ | The keyboard contract our `Tabs` and `Segmented` follow: one Tab stop, arrows move, Home and End jump. A controller's d-pad maps straight onto it. | W3C document licence: patterns may be implemented freely. |
| 10 | Roving tabindex as a reusable controller (Adobe Spectrum Web Components) | https://opensource.adobe.com/spectrum-web-components/tools/roving-tab-index/ | The same contract as one small helper: the model for a grid of tiles a d-pad can walk in two directions. | Apache 2.0: read; any code taken needs the licence line. |
| 11 | Tabbed interfaces (Chrome developer guidance) | https://developer.chrome.com/docs/modern-web-guidance/guides/ui-components/tabs | When tabs are the wrong tool (page navigation), which is why the five places are routes and not tabs. | Documentation: link only. |
| 12 | Mona Sans: the repository and the announcement | https://github.com/github/mona-sans and https://github.blog/news-insights/company-news/introducing-mona-sans-and-hubot-sans/ | One variable family with a width axis (75 to 125%) used as two cuts: wide and heavy for display, normal for text. That is the whole of our type system, in one 98 KB file. | SIL Open Font License 1.1: self-hosted, credited in `CREDITS.md`. |
| 13 | Variable fonts guide (MDN) | https://developer.mozilla.org/docs/Web/CSS/Guides/Fonts/Variable_fonts | `font-stretch` and `font-variation-settings` and how they interact with `font-feature-settings` (the slashed-zero fix on the remap branch came from here). | Documentation, CC BY-SA: link only. |

## Motion (how raccoons move and act)

| What | Where | What to learn |
| --- | --- | --- |
| "Motion Matching and the Road to Next-Gen Animation" (Simon Clavet, GDC 2016, on GDC Vault) | search GDC Vault for the title | Picking the next pose by matching the future path and the feet, so starts, stops and turns stop sliding. We have a handful of clips per raccoon, not hours of capture; what transfers is the cost function (feet and path) as a test of our blends. |
| Learned Motion Matching (Holden, Kanoun, Perepichka, Popa; ACM Transactions on Graphics 2020) | https://www.ubisoft.com/en-us/studio/laforge/news/6xXL85Q3bF2vEj76xmnmIu/introducing-learned-motion-matching and https://www.theorangeduck.com/media/uploads/other_stuff/Learned_Motion_Matching.pdf | The breakdown of the technique into steps, clearer than most talks. Not to implement; to name our failure modes. |
| "Juice" and game feel, a survey (Pichlmair and Johansen) | https://arxiv.org/pdf/2011.09201 | A vocabulary for feedback on an action, and the warning that more is not better. Shared with design: it is why gold and the spring curve are kept for the earned moment only. |
| Why a game feels bad and how to fix it (GDC video) | https://gamedeveloper.com/design/video-understanding-why-your-game-feels-bad-and-how-to-fix-it- | A checklist for response time between input and visible motion. |

## Controls (camera, zoom, input)

| What | Where | What to learn |
| --- | --- | --- |
| "50 Camera Mistakes" (John Nesky, GDC 2014) | https://gdcvault.com/play/1020460/50-Camera and https://gamedeveloper.com/design/video-50-common-game-camera-mistakes----and-how-to-fix-them | The list itself is the audit: walls, whiskers, fighting the player's own input, cuts that flip left and right. Run our camera against all fifty. |
| Third-person camera problems and fixes (article) | https://www.gamedeveloper.com/design/third-person-camera-view-in-games-a-record-of-the-most-common-problems-in-modern-games-solutions-taken-from-new-and-retro-games | Worked cases for interiors, which is our hardest camera. |
| A primer on designing better cameras (GDC video) | https://gamedeveloper.com/art/video-a-primer-on-designing-better-cameras-for-games | Framing by intent: what the player needs to see next. |

## World (buildings, streets, places)

To be filled by the world lane. Wanted: modular building kits on a web budget; level-of-detail and instancing in three.js (its own documentation and examples are the first stop); street dressing that reads at phone size.

## Commerce (shops, wardrobe, wallet)

To be filled by the commerce lane. Wanted: try-on flows where the character is the preview (see the design section's character-screen talks); receipts and histories that players trust.

## Backend (authority, sync, scale)

| What | Where | What to learn |
| --- | --- | --- |
| Fast-Paced Multiplayer, parts I to III and the live demo (Gabriel Gambetta) | https://www.gabrielgambetta.com/client-server-game-architecture.html, https://gabrielgambetta.com/client-side-prediction-server-reconciliation.html, https://gabrielgambetta.com/entity-interpolation.html, https://www.gabrielgambetta.com/client-side-prediction-live-demo.html | The model our rule "the server decides everything except the local player's predicted movement" comes from: predict, reconcile with the inputs the server has not seen, interpolate everyone else. |
| Colyseus netcode documentation (0.18) | https://docs.colyseus.io/netcode | What the framework version we are pinned to already does for prediction and reconciliation, before we write our own. |
