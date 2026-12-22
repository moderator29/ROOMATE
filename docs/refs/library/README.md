# Reference library

Started by the design lane, 22 December 2026. Public talks, papers and documentation worth an hour of each lane's time, with what to take from each. Learn the technique; copy no art, no layout and no wording. Other games may be named in this folder and nowhere else in the repository. Every link here was opened or found by search on the day it was added; a lane that uses one adds a line saying what it took.

Add to your own section. Keep the note to what to learn, not what the page says.

## Design (interface, first screens, icons)

| What | Where | What to learn |
| --- | --- | --- |
| "Tenacious Design and the Interface of Destiny" (David Candland, GDC), as covered | https://kotaku.com/what-destiny-s-menus-could-have-looked-like-1765527082 and https://kotaku.com/watch-the-evolution-of-destiny-s-user-interface-1782289001 | How many rounds a shipped menu went through and why the early ones were thrown away: a character screen where the character is the screen, and a cursor model that works with a pad and a pointer alike. Our kit's "one Tab stop per set, arrows inside" follows the same idea. |
| UI with personality (Joe Kowalski, Double Fine, GDC Vault video) | https://gamedeveloper.com/design/video-how-double-fine-s-joe-kowalski-makes-ui-with-personality | An interface carries the game's own voice or it reads as a tool. The auditor's note on our kit ("a good fintech library") is this talk's warning. Our answer is the raccoon, the day bar and the earned moment. |
| Designing an immersive interface for a card game (Derek Sakamoto, GDC 2015) | https://gamedeveloper.com/design/video-designing-an-immersive-user-interface-for-i-hearthstone-i- | Physicality: every control behaves like a thing that was pressed, and menus are places. Take the feel of the press, not the ornate skin. |
| Designing UI that helps immerse players (GDC video) | https://www.gamedeveloper.com/design/video-designing-great-ui-that-helps-immerse-players-in-your-game | Which information belongs in the world and which on glass over it: the basis of our rule "ink over the live world, daylight where the player stops". |
| The value of "less is more" (a minimal transit puzzle's developers, GDC 2017 preview) | https://www.gamedeveloper.com/design/attend-gdc-2017-and-learn-the-value-of-less-is-more-from-a-i-mini-metro-i-dev | Flat confident colour and one typeface carrying a whole product. |
| Tabs pattern, WAI-ARIA Authoring Practices | https://www.w3.org/WAI/ARIA/apg/patterns/tabs/ | The keyboard contract our `Tabs` and `Segmented` follow: one Tab stop, arrows move, Home and End jump. |
| Roving tabindex as a reusable controller (Adobe Spectrum Web Components) | https://opensource.adobe.com/spectrum-web-components/tools/roving-tab-index/ | The same contract as one small helper; a model for a future grid of cards a d-pad can walk. Apache 2.0; read, do not copy code without the licence line. |
| Tabbed interfaces (Chrome developer guidance) | https://developer.chrome.com/docs/modern-web-guidance/guides/ui-components/tabs | When tabs are the wrong tool (page navigation), and the newer `focusgroup` approach to watch. |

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
