# Technical risk register

Ranked by what would hurt most, soonest. A risk with no owner and no date is a
wish; each one below says what would retire it.

| # | Risk | Likelihood | Impact | Retired by |
|---|---|---|---|---|
| 1 | **Frame rate on a real phone is unknown.** Every number measured so far is SwiftShader software rasterisation in a GPU-less container. The 30 fps target in CLAUDE.md section 3 is unverified. | High | Demo-ending | Open the live URL on a mid-range Android and measure |
| 2 | **Nothing is deployed.** No URL, so no real-device test, no founder test, no latency number that means anything. | Certain today | Blocks the gate | Vercel Drop, a GitHub connection, or a valid token |
| 3 | **The simulation runs in the browser.** Two players sharing a household will disagree about rent. | Certain at Gate 4 | Large rework | Move the sim behind the server before Gate 4 |
| 4 | **No `playerId` survives a refresh.** Identity is per-session. | Certain | Blocks persistence | Stable id, before accounts |
| 5 | **Two scenes resident at once is untested.** Gate 2 needs the flat and the street in memory together on a phone. | Medium | Could reshape Gate 2 | A throwaway spike before committing Gate 2 |
| 6 | **One mesh, one material per raccoon.** Chain, glasses and cloth share a texture; per-pixel rules in a shader work but are a workaround. | Certain | Caps character quality | Regenerate models with material slots |
| 7 | **Idle clip swings the hips 350°.** Corrected in code by slerping back; the source clip is still wrong. | Certain | Fragile | Fix the clip at source |
| 8 | **No error boundary around the live canvas.** A failed asset fetch mid-scene blanks the screen. | Low in production | Ugly in front of a founder | Boundary around the canvas |
| 9 | **A single hosting account owns everything.** No second pair of hands can deploy. | Medium | Bus factor | Shared project access |
