Prompt 01: Make the three demo raccoons with the Meshy API. Paste after prompt 00 is answered.

Before you paste: open the `.env` file Claude Code created and paste your Meshy API key after `MESHY_API_KEY=`. Do not paste the key into the chat.

```text
Make the 3D models for the three demo raccoons using the Meshy API, fully automatically. I do not want to do any of it by hand in the Meshy website.

INPUTS (already in the repo)
- docs/refs/characters/boss.png        -> The Boss: dark brown fur, double gold chain, sunglasses
- docs/refs/characters/billpayer.png   -> The Bill-Payer: white shirt, loose tie, lanyard, grey trousers
- docs/refs/characters/freeloader.png  -> The Freeloader: yellow T-shirt, plaid shorts, slides
All three are front-view T-pose images on white, made for image to 3D.

OUTPUTS
- apps/client/public/assets/raccoon/boss.glb
- apps/client/public/assets/raccoon/billpayer.glb
- apps/client/public/assets/raccoon/freeloader.glb
Each one: textured, rigged as a humanoid, with clips named exactly idle, walk and run inside one GLB.

HOW
1. Read the current Meshy API docs at docs.meshy.ai first: authentication, image to 3D, remesh, texture, rigging, animation, task polling, rate limits, credit costs, and the licence or visibility of API results. Use the exact endpoints and parameter names the docs give. Do not guess any of them.
2. The key is in .env as MESHY_API_KEY. Check that .env is in .gitignore. Never print, log or commit the key.
3. Write tools/meshy/make-characters.ts (run with pnpm meshy:characters). For each image:
   a. Image to 3D with the best current model, texture on, PBR on if offered, symmetry on, T-pose, and a light game mesh: quad or smart topology at about 10,000 polygons. If the docs offer a low-poly or remesh option, use it. Keep results private if the API has that option.
   b. Poll politely until done. Save every task id and status to tools/meshy/runs.json so a rerun resumes instead of paying twice.
   c. Rig as a humanoid.
   d. Add idle, walk and run. Pick the animation ids from the docs' animation list; choose a relaxed idle, a casual walk and a light jog, the same three for every character.
   e. Download the results. If the API gives one GLB per animation, merge them with glTF-Transform into one GLB with the clips renamed idle, walk and run.
   f. Optimise: weld, dedupe, simplify only if over budget, meshopt compression, textures at most 1024 px as KTX2 or WebP. Target under 12,000 triangles and under 3 MB per file.
4. BUDGET: you may spend up to 600 Meshy credits on these three without asking. Before the first call, print the estimated cost from the docs. If it would go over 600, stop and ask.
5. Do the Boss first. Build a small viewer page at apps/client/src/dev/ModelViewer.tsx (dev only) that shows a model turning slowly with buttons for idle, walk and run. Take Playwright screenshots of the Boss from the front, side and back, and in each animation. Compare with boss.png yourself. If the colours, sunglasses, chain or proportions are clearly wrong, regenerate once with adjusted settings, within the budget.
6. Then do the Bill-Payer and the Freeloader the same way.
7. Log each model in ASSETS.csv (file, source image, tool Meshy, task ids, date, licence: owned by ROOMATE).
8. Save all screenshots in docs/screens/characters/. Update docs/TODO.md as you go.
9. Finish with the re-audit from CLAUDE.md section 9, then report: credits used, triangle count and file size for each model, screenshots, and anything that looks off.

If a call fails, read the error, check the docs, fix, and retry at most twice. If it still fails, stop and show me the exact error.
```
