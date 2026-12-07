Prompt 03: Full audit. Paste any time you want a deep check, and always before sending anything to the founder.

```text
Run a full audit of the project as it stands. Use fresh review subagents that have not seen the work, one per area, then fix everything they find.

Areas:
1. Code: type safety, dead code, duplicated logic, rules in the wrong package, client trusting itself, missing zod validation, error handling, naming.
2. Security: secrets in code, logs or git history; .env in .gitignore; server message validation; rate limits on room creation and joining.
3. Visuals: compare current screenshots at all five sizes in CLAUDE.md section 3 with docs/refs/ and docs/VISUAL_TARGET.md. List every mismatch in colour, camera, scale, props, type and interface.
4. Finish: anything that looks unfinished or AI-made, per CLAUDE.md section 6: placeholder text, emoji, inconsistent spacing, missing states, abrupt animations.
5. Game feel: movement, camera, animation blending, interpolation of other players, feedback on every interaction.
6. Performance: load size, frame rate in mid-tier mobile emulation, draw calls, triangle counts, texture sizes, memory.
7. Tests: what is untested that should be, and flaky tests.
8. Docs: docs/TODO.md, docs/DECISIONS.md, ASSETS.csv and docs/PROOF.md are current and true.

Write the findings to docs/AUDIT.md, grouped by area and ranked by severity. Fix every critical and major item, re-run all checks, then update docs/AUDIT.md with what was fixed and what is left, and report.
```
