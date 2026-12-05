# ROOMATE starter kit: start here

## Get ready (once)

1. **Accounts:** GitHub, Vercel, Meshy (paid, done), and one game server host: Colyseus Cloud, Railway or Render.
2. **On your computer:** Git, Node.js LTS, the Claude Code desktop app. Claude Code can set up pnpm itself.
3. **Repo:** create an empty private GitHub repo, clone it, copy everything in this folder into it, and commit.
4. **Key:** copy .env.example to .env and paste your Meshy API key after MESHY_API_KEY=. Never paste keys into chat.
5. **Phones:** two phones for the two-device test.

Not needed for the demo: Supabase, a domain, Sentry, PostHog, a Railway token.

6. **Cloud sessions:** set the Claude Code environment to Full network access (or allow every domain in docs/NETWORK.md) and add MESHY_API_KEY as an environment variable.

## Run the prompts in order

Open the repo folder in Claude Code. For each prompt, open the file in docs/prompts/ and paste everything inside the box.

| Order | File | What it does |
| --- | --- | --- |
| 1 | 00-KICKOFF.md | Claude Code reads everything, writes the to-do list and asks all its questions |
| 2 | 01-CHARACTERS-MESHY.md | Makes boss.glb, billpayer.glb and freeloader.glb through the Meshy API |
| 3 | 02-STAGE0-DEMO.md | Builds and deploys the demo link for the founder |
| 4 | 03-AUDIT.md | Deep check before anything goes to the founder |
| 5 | 04-MILESTONES.md | The full build after approval, one milestone at a time |
| Any time | 05-FIX.md | Fix something you saw, with a screenshot |

## Tips

- Attach the images in docs/refs/ and docs/refs/characters/ to the chat with prompt 00, so Claude Code sees them.
- In the Claude Code desktop app, allow it to edit files and run commands without asking each time, so it can work on its own. It still stops for money, keys and anything irreversible, as CLAUDE.md says.
- Check docs/TODO.md any time to see where things stand.
