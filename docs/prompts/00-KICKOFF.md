Prompt 00: Kickoff. Paste this first, in a new Claude Code session, with the repo folder open.

```text
You are the lead engineer on ROOMATE: Life in the Trenches, a 3D multiplayer browser life sim where raccoon roommates share one flat. I am the technical lead at EBEN STUDIO. This is a real client product that launches globally, so the finish must be professional.

Read, in this order, before you do anything else:
1. CLAUDE.md (the rules; they apply to every session)
2. docs/BUILD_SPEC.md (the whole spec; skim the reference sections, read "Start here: the Stage 0 demo", "Visual references", "Computer roommates", "Stack and project setup", "Repo structure", "Architecture", "Character system", "Player controller, camera and input" and "Performance budgets" carefully)
3. docs/SOURCES.md and docs/NETWORK.md
4. Every image in docs/refs/ and docs/refs/characters/ (open them and look)
5. docs/prompts/ (the order of work: 01 characters, 02 demo, 03 audit, 04 milestones)

Then do three things, and nothing else yet:

A. Write docs/TODO.md: the full plan for prompts 01 and 02 as a checklist, grouped by step, with a "Waiting on Stainless" section at the top for anything you need from me.

B. Check the environment (this may be a Claude Code cloud session): whether api.meshy.ai, railway.com and npm are reachable, which secrets are set as environment variables, Node version, pnpm, git, whether the repo has a remote, and whether .env exists. Fix what you can (for example, install pnpm with corepack). List what I must do myself.

C. Ask me every question you have, in one numbered list. Include at least:
   - the game server runs on Railway (account ready, deployed from GitHub); ask only what you need for that
   - whether my Vercel account is connected to this repo
   - which phone is the test phone
   - anything in the spec or the references that is unclear or contradicts itself

Do not write game code until I answer. After I answer, update docs/TODO.md and stop.
```
