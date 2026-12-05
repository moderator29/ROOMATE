# Ideas

Suggestions from Claude Code. Small polish inside scope is done directly; anything bigger waits for approval here.

| Date       | Idea                            | What it adds                                                                                                                                                                                                                        | Size | Status  |
| ---------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------- |
| 2026-12-05 | Mixamo animations as an upgrade | Meshy's library clips are built for human proportions. Hand-picked Mixamo clips retargeted to the raccoon skeleton would read far better on a stubby body, especially idle and run. Needs Stainless to download them (Adobe login). | M    | Waiting |

## 2026-12-05 — from the brand and batch review

- **Roommate chat bubbles over the head.** Short lines keyed off needs and events ("whose dish is this", "rent in two days"). Makes the flat feel inhabited even with one player online. Small: copy in `packages/content`, one billboard component.
- **A day-end card.** When the clock rolls past midnight: what you did, what the flat did to you, coins earned, a one-line verdict. Turns a sandbox into a loop with a heartbeat. Medium.
- **Camera framing shots for the share link.** A "postcard" button that poses the camera, hides the HUD and grabs a clean 1080×1920 of your raccoon in the flat. Free marketing, and it proves the art. Small.
- **Object ownership tint.** Your things glow faintly gold, the household's glow neutral, a roommate's glow violet. Teaches the shared-vs-personal rule the founder's blueprint asks for, with no interface at all. Small.
- **A landlord knock that interrupts everyone.** A timed event that pulls every player in the room into one dialogue with real choices (negotiate / hide / pay). The first genuinely multiplayer story beat, and it is the game's own premise. Medium.
- **Mixamo animations as an upgrade** over Meshy's library clips, if the stubby proportions keep reading poorly. Medium, and it needs a manual download.

## 2026-12-05 — from the shell build (Agent A1)

- **A kit page at `?kit`.** One dev-only route that renders every component in every state. Makes a
  visual regression shot of the whole design system one screenshot instead of fourteen, and new
  agents stop reinventing buttons. Small.
- **Sound on the shell, not just the flat.** A soft thud on a menu row, a coin chime on the plus, a
  low whoosh on a screen change, unlocked on the Play button for iOS. The shell is silent today and
  it is the first thing a player touches. Small.
- **Level-up and coin-gain overlays.** The count-up is in place; a brief gold burst over the chip
  when a reward lands would make earning feel like something. Small.
- **A first-run path that is not the title screen.** If no profile exists, boot straight into
  character creation with the wordmark above it, then Home. One less tap before a player owns a
  raccoon. Small, but it changes what the founder sees, so it waits for a yes.
- **Destination cards carry a preview thumbnail.** The world-map seed has an icon slot; a small
  rendered still of each place would sell the expansion far better than a lock glyph. Medium, and
  it needs art.
