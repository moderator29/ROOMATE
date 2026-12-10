# Redrawings of the live build

Sent by the founder on 10 December 2026, showing a phone at 20:12 and, on one
of them, `roomate-ten.vercel.app` in the browser bar. They look like
screenshots of our deployed game. **They are not.** They are ChatGPT
redrawings made from a screenshot of it, and the difference matters: taken
literally they describe bugs we do not have.

- `2026-12-10-pause-menu-upright.png` — the pause panel, redrawn.
- `2026-12-10-character-creator-upright.png` — the creator, redrawn.

How we know, rather than assume:

- A housemate is labelled **"The Deloader"**. Our character is The Freeloader.
- Both images use emoji as icons. The client source carries **no emoji** — a
  single arrow in a comment in `scene/cameraView.ts` is the only match in the
  whole of `apps/client/src` — and `screens/pause/` draws its marks from
  Lucide.
- Their headings, "Everywhere you can go" and "Who lives here", exist in our
  repository as the **comments** above `pause/WayMap.tsx` and
  `pause/PauseCards.tsx`. The redrawing promoted a developer's note to a
  heading, which a screenshot could not do.

What they are still good for: the founder's reaction to his own game. They
show him wanting a denser, warmer, more organised version of exactly the
screens we have — which is a direction worth taking, read as direction.

One real thing they do prove: **he is playing upright.** The rotate card has a
"play upright" button he has taken, so he is seeing a layout nothing was
designed for. That is A-067 in `../../BACKLOG.md`, and it needs his ruling
before anyone designs for it.
