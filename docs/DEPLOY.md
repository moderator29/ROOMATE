# Deploying ROOMATE

Two halves. The client is static files on Vercel; the game server is a Node
process on Railway that holds the websockets. They find each other through one
environment variable, `VITE_SERVER_URL`, which is baked into the client at
build time, and one allowlist on the server, `ALLOWED_ORIGINS`.

> **Status, 9 December 2026: the shipped game now plays with other people.**
> Out of the flat, every player on the same landing, street or shop is in one
> shared room, joined by itself. In the flat, "Play together" opens it to a
> friend with an invite link. Chat, voice notes, live voice and Send Coin ride
> on the same rooms. Without a server the game plays exactly as before, with
> a "Playing offline" chip and a retry. Proved against production builds of
> both halves: `tests/e2e/play-together.spec.ts`.

---

## 0. The checklist: put the game server live

Follow these in order. Each step says what to click and what to paste. You
will need the Railway and Vercel dashboards open, and the Supabase project's
**Settings > API** page. Nothing here needs a terminal.

1. **Railway: make the service.** railway.app > New Project > Deploy from
   GitHub repo > pick this repository. Railway reads `railway.json` and
   builds `apps/server/Dockerfile` by itself. Wait for the first build to go
   green.
2. **Railway: give it an address.** Open the service > Settings > Networking
   > Generate Domain. Copy the address it shows, for example
   > `https://roomate-server.up.railway.app`. You need it in step 5.
3. **Railway: paste these variables.** Service > Variables > New Variable,
   one at a time. Names exactly as written:

   | Name                                           | Value                                                                                                                                                                    |
   | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
   | `NODE_ENV`                                     | `production`                                                                                                                                                             |
   | `ALLOWED_ORIGINS`                              | The game's own address on Vercel, no slash at the end, e.g. `https://roomate.vercel.app`. Several? Separate with commas.                                                 |
   | `ALLOWED_ORIGIN_PATTERNS`                      | Optional, **previews only**, and ignored while `NODE_ENV` is `production`: `https://roomate-*-yourteam.vercel.app`, with your Vercel team's name. Leave empty if unsure. |
   | `SUPABASE_URL`                                 | Supabase > Settings > API > Project URL.                                                                                                                                 |
   | `SUPABASE_ANON_KEY`                            | Supabase > Settings > API > the **anon / publishable** key. **Never the service_role key.**                                                                              |
   | `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` | Leave unset for now. Live voice works for most players without them; a TURN account later helps players on strict networks.                                              |

   Railway redeploys by itself after variables change.

4. **Check the server is up.** Open `https://<your Railway address>/health`
   in a browser. You should see `"ok":true`. If not, open the service's
   Deploy Logs and look for the first red line.
5. **Vercel: point the game at the server.** Vercel > the `roomate` project
   > Settings > Environment Variables > Add: name `VITE_SERVER_URL`, value
   > the Railway address from step 2 (no slash at the end), for Production
   > and Preview.
6. **Vercel: redeploy.** Deployments > the latest Production deployment >
   the three dots > Redeploy. The address is baked in when the game is
   built, so this step is required.
7. **Test with two devices.** Open the game on two phones (or a phone and a
   laptop). On both, tap Play, then take "Out to the landing". Each should
   show "1 other here" and the other raccoon with its name over its head.
   Then on one, go back in, tap "Play together", tap the link button, and
   send the link to the other: it walks straight into the same flat.
8. **If it says "Playing offline".** Almost always step 3: the game's
   address is missing from `ALLOWED_ORIGINS`, or has a slash at the end.
   Fix it on Railway; no Vercel redeploy needed. Then tap the chip to retry.

**About `ALLOWED_ORIGIN_PATTERNS`.** A pattern is a convenience for preview
deployments, whose address changes with every push, and it is nothing more
than that. It cannot prove who owns an address: `vercel.app` names are
first-come, so a stranger who creates a project named into the shape of the
pattern gets an address the pattern matches. For that reason the server
**ignores every pattern when `NODE_ENV` is `production`** — it answers the
exact addresses in `ALLOWED_ORIGINS` and nothing else — and writes a line in
its start-up log naming each pattern it set aside. If a production address is
missing, add it to `ALLOWED_ORIGINS`; a pattern will not cover it.

Two things not to do: do not import the extra `apps/server` and
`apps/client` directories Vercel offers when it detects them (the `roomate`
project already builds everything), and never paste the Supabase
service_role key into Railway, or into any Vercel variable starting with
`VITE_`. The one exception is the account routes' own server-side
`SUPABASE_SERVICE_ROLE_KEY` (see "Accounts" below and `docs/DECISIONS.md`,
16 December, lane 7).

### What is already proved, here

Not claimed: run, on 9 December, in this container.

| Checked                                                                                                                           | Result                                                                                                                                                                                                               |
| --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @roomate/server build`, then `node apps/server/dist/index.js` with `NODE_ENV=production` and `ALLOWED_ORIGINS` set | `/health` answers.                                                                                                                                                                                                   |
| Production client build pointed at it, two browsers                                                                               | Met on the landing (shared place room) and in a flat after an invite. Typed line landed over the speaker's head. Zero console errors. `tests/e2e/play-together.spec.ts`, screenshots in `docs/screens/multiplayer/`. |
| Production client build pointed at a port with no server                                                                          | The game plays; the chip reads "Playing offline" with a retry.                                                                                                                                                       |
| Chat, voice notes, live voice between two browsers with fake microphones                                                          | `tests/e2e/chat.spec.ts`, screenshots in `docs/screens/chat/`.                                                                                                                                                       |

Still not buildable here: the Docker image itself (no Docker daemon in this
container). Every step inside the Dockerfile has been run natively.

### Instead of step 5 and 6: `server.json`

If a Vercel rebuild is ever blocked, the server address can also be set
without one: edit `apps/client/public/server.json` to
`{ "url": "https://<your Railway address>" }`, which ships next to
`index.html` and is read when the page loads.

### Why `server.json` exists

`VITE_SERVER_URL` is baked in when the client is built, so pointing the game at
a new server used to mean rebuilding and redeploying the whole client — the
slowest, most fragile step in the chain, and the one most likely to be blocked
exactly when it is needed. `server.json` is read when the page loads, so the
address of the server is data, not a build artifact.

It resolves most specific first:

1. `/server.json` — if its `url` is an `http(s)` or `ws(s)` origin.
2. `VITE_SERVER_URL` — still honoured, and still how dev and preview are set.
3. A server on the same host, port 2567 — what `pnpm dev` runs.

A missing, empty, unparseable or non-origin `server.json` is ignored in silence
and the game still reaches the title screen. That is covered by six tests in
`apps/client/src/net/config.test.ts`, including a `javascript:` url and a 404
whose body looks like config.

### Testing it with the founder

Once step 4 is done, send the URL. On a phone it should be added to the home
screen, which opens it full screen. Two phones, one code: one person taps PLAY
and shares the invite link; the other opens it and is dropped into the same
flat with a free raccoon already chosen for them.

The one number nobody has: the frame rate on a real mid-range Android. This
container has no GPU and renders in software, so it cannot be measured here at
all. It has to be read off a real phone, and it is the one result that could
still change the plan.

### First deploy: check the site's addresses

None of this can be proved before a deploy: a local server does not read
`vercel.json`. Do it on the first deploy the founder allows, with `SITE` as its
address.

1. **The lost page.** `curl -sI $SITE/no-such-page` must answer `404`, and
   `curl -s $SITE/no-such-page | grep cupboard` must find "This is a cupboard."
   That is `apps/client/public/404.html`. If it answers `200`, or shows the
   landing, something is rewriting unknown paths to `index.html`: look at
   `rewrites` in `vercel.json` and the project's framework setting. If it shows
   Vercel's own 404, `404.html` did not reach `apps/client/dist`.
2. **It works from a deep address too.** Open `$SITE/a/b/c` in a browser: the
   raccoon's picture and the font load, the cord turns the light off, and
   "Back to the street" goes to `/`.
3. **The six pages.** For `guide faq collections privacy terms rules`,
   `curl -s $SITE/<page> | grep '<title>'` must show that page's own title, not
   the landing's, with status `200`. `$SITE/play` must open the game.
4. **The share pictures.** `VITE_SITE_URL` must be set for the build, or chats
   show no picture. `curl -s $SITE/guide | grep og:image` must give a full
   `https://` address ending in `/share/guide.jpg`, and opening it shows the
   picture. Then paste `$SITE` and `$SITE/guide` into a chat and look.

---

## 1. The game server on Railway

The server is built from `apps/server/Dockerfile` (multi-stage, Node 22, pnpm
workspace aware) with the deploy settings in `railway.json`. It listens on
`PORT`, answers `GET /health`, and refuses a websocket upgrade from an origin
that is not on its allowlist.

**Note:** there is no Docker daemon in this container, so the Dockerfile has
not been built. It is written from the workspace layout and the server's own
`build` script, both of which do work here. Treat the first Railway build as
the test.

### With the dashboard (no token needed)

1. Go to <https://railway.com/new> and sign in as ROOMATE.
2. Click **Deploy from GitHub repo**, then pick the ROOMATE repository. If it
   is not listed, click **Configure GitHub App** and give Railway access to
   it, then come back.
3. Railway creates a project with one service and starts a first build. Open
   the service and go to **Settings**.
4. Under **Source**, set **Root Directory** to `/` (the Dockerfile copies the
   workspace packages, so it must build from the repository root).
5. Under **Build**, confirm **Builder** is `Dockerfile` and **Dockerfile Path**
   is `apps/server/Dockerfile`. `railway.json` sets both; set them by hand if
   the service was created before that file landed.
6. Under **Deploy**, confirm **Health Check Path** is `/health`.
7. Go to **Variables** and add:

   | Name               | Value                                               |
   | ------------------ | --------------------------------------------------- |
   | `NODE_ENV`         | `production`                                        |
   | `ALLOWED_ORIGINS`  | the client's URLs, comma separated (step 2.6 below) |
   | `TRUST_PROXY_HOPS` | `1`                                                 |

   Leave `PORT` alone: Railway sets it, and the server reads it.

8. Under **Settings → Networking**, click **Generate Domain**. Railway hands
   back something like `roomate-server-production.up.railway.app`. That
   hostname, with `https://`, is `VITE_SERVER_URL`.
9. Check it: `curl https://<that host>/health` answers
   `{"ok":true,"rooms":0,"players":0,...}`.
10. Check the production error pages carry no stack trace:
    `curl -i https://<that host>/rooms/NOPE` (a code the server will not issue)
    answers a short JSON error, no file paths, no `at Object.<anonymous>`.

### With the CLI (needs `RAILWAY_TOKEN`)

```bash
npm i -g @railway/cli
railway login              # or export RAILWAY_TOKEN=...
railway init --name roomate-server
railway up                 # builds apps/server/Dockerfile from the repo root
railway variables --set NODE_ENV=production --set TRUST_PROXY_HOPS=1 \
  --set ALLOWED_ORIGINS=https://roomate.vercel.app
railway domain             # prints the public hostname
```

---

## 2. The client on Vercel

The project `roomate` already exists on the ROOMATE personal account
(`prj_M14H87NrDBNCC5e7GChFRx61dhj7`), with deployment protection off and
`VITE_SERVER_URL` set to the placeholder `PENDING_RAILWAY_SERVER_URL`. It has
never built, because the account has no GitHub connection, so there is no
repository for it to build from.

1. Sign in to <https://vercel.com> as ROOMATE.
2. Go to **Account Settings → Authentication** and connect **GitHub**. This is
   the step that is missing: without it Vercel cannot link a repository, and
   the API answers "You need to add a Login Connection to your GitHub account
   first".
3. Open the `roomate` project → **Settings → Git** → **Connect Git
   Repository**, and pick the ROOMATE repository. Production branch: `main`.
4. In **Settings → Build and Deployment**, confirm what `vercel.json` already
   declares: framework **Vite**, install `pnpm install --frozen-lockfile`
   (filtered to the client and Nosy's engine), build `pnpm build:vercel`,
   output `apps/client/dist`. Root directory stays `./`,
   because the build runs from the workspace root.
5. In **Settings → Environment Variables**, edit `VITE_SERVER_URL` and replace
   the placeholder with the Railway URL from step 1.8. Set it for Production,
   Preview and Development. It must be `https://`, not `wss://`: the client
   derives the websocket URL itself.
6. Copy the project's production domain (`https://roomate.vercel.app`) and any
   preview domain you want to play on into the server's `ALLOWED_ORIGINS`, then
   redeploy the Railway service so it picks the list up.
7. Push to `main`, or click **Redeploy**. The build takes a few minutes; the
   first load is about 2 MB of JavaScript plus the raccoon models.
8. Open the production URL on a phone, press **Play**, and check the room code
   appears in the address bar. Then open the invite link on a second device.

### Nosy, the copilot, on the same Vercel project

Nosy (the in-game helper, `docs/design/COPILOT.md`) has one server route,
`/api/copilot`, which Vercel runs as a function from `api/copilot.ts`. Its
engine is `packages/copilot`, built by `pnpm build:vercel` before the
function is bundled. Without any of the steps below the game still has Nosy:
it answers from the game's own knowledge, on the device.

**To switch the model on (the founder, in the Vercel dashboard):**

1. Vercel > the `roomate` project > Settings > Environment Variables > Add:
   name `ANTHROPIC_API_KEY`, value the key from the Anthropic Console
   (console.anthropic.com > API Keys). Production and Preview. **Never** a
   name starting with `VITE_`: those are baked into the browser bundle.
2. Redeploy (Deployments > latest > Redeploy). Then open
   `https://<the game's address>/api/copilot` in a browser: it should read
   `{"model":"on","reason":"ready","modelId":"claude-haiku-5-5"}`. It never
   shows the key.
3. In the Anthropic Console, set a monthly **spend limit** for the workspace
   the key belongs to. The route has its own caps (below), but they count per
   running instance; the Console limit is the one hard ceiling.

**Kill switch.** Two ways, either one turns the model off for everyone:

- `COPILOT_KILL_SWITCH=on` in Vercel's environment variables (takes effect
  on the next deployment);
- the admin panel's switch (`copilot_config`, below), which takes effect
  within ten seconds and needs no deployment.

**The admin panel's switch and usage view** (`docs/design/ADMIN.md` §4).
Migration `supabase/migrations/20261214190000_roomate_copilot_controls.sql`
adds them; it needs the support and staff migration before it. Once applied:

1. Pick a long random secret (for example the output of `openssl rand -hex 32`).
2. In the Supabase SQL editor, store only its hash:
   `insert into public.copilot_server_secret (id, secret_sha256) values (1, encode(sha256(convert_to('<the secret>', 'UTF8')), 'hex'));`
3. In Vercel, add `COPILOT_USAGE_SECRET` (the secret itself), `SUPABASE_URL`
   and `SUPABASE_ANON_KEY` (the anon / publishable key, never service_role).

With all three set, the route reads the switch before each model question
(an unreachable database reads as off: local answers, no spend) and writes
one row per player per day of counts and tokens, never a question.

**Limits** (`packages/content/src/copilot/engine.ts`): six model questions a
minute and sixty a day per player; thirty requests a minute and six hundred a
day per address (then `429`); forty thousand model tokens a day per player
and three million for everyone per instance; 1,024 output tokens a turn,
three turns a question, eight seconds a question; request bodies of 4 KB.

With the admin database set up (the three variables above), each player's
allowance is counted in their shared row (`copilot_take_question`), so it holds
across every running copy; if the database cannot be asked, each copy counts
in its own memory, so the limits never lift.

**Eval.** `ANTHROPIC_API_KEY=... pnpm copilot:eval` runs the 46-question eval
against the real model and prints passes, fallbacks, tokens, cache reads and
time. Run it by hand only: it spends money (a few cents on the fast tier). CI
runs the same set with the model faked.

**Logs.** Each question writes one JSON line (`"event":"copilot"`): source,
fallback reason, tokens, milliseconds, question length, refused tool count.
Never the question, the answer or the key.

**Locally.** `pnpm dev` does not run Vercel functions, so Nosy answers on the
device. `vercel dev` runs the route against the same client.

### With the CLI (needs `VERCEL_TOKEN`)

```bash
npm i -g vercel
vercel link --project roomate --yes
vercel env add VITE_SERVER_URL production   # paste the Railway https URL
vercel deploy --prod
```

---

## 3. CI

`.github/workflows/ci.yml` runs typecheck, lint, format check, test and build
on every push and pull request. Vercel builds on push to `main` once step 2.3
is done; Railway builds on push to `main` once step 1.2 is done. Neither needs
a secret in GitHub Actions: both services pull the repository themselves.

---

## Blocked on

Two things, neither of which this session can create, and no account has been
signed up for on anyone's behalf:

1. **Vercel → GitHub.** Either the owner connects GitHub to the Vercel account
   (step 2.2, two clicks, no token to share), or a `VERCEL_TOKEN` is put in
   this environment so the CLI can deploy the built output directly.
2. **Railway.** `RAILWAY_TOKEN` is not in this environment. Either the owner
   follows the dashboard steps in section 1, or puts a `RAILWAY_TOKEN` in the
   environment.

A third thing is waiting behind them: the Supabase project (anonymous auth,
profiles, RLS) for the stage after the demo. Creating it needs explicit
approval; the migration is written and ready to apply when that comes.

---

## 6 December 2026 — what changed tonight, and the one thing that will bite

Three things to know before you press deploy.

### 1. `ALLOWED_ORIGINS` is now required on the server, not optional

It used to gate the websocket only. It now also gates `POST /rooms`, the
route that opens a flat, because the CORS header never protected that route:
it tells a _browser_ not to let a page read the reply, and says nothing about
the side effect, and opening a flat is a side effect. Measured against a
production build before the change: a stranger's `Origin`, and no `Origin` at
all, both got 200 and left a live flat behind.

So on Railway, in production, set:

```
ALLOWED_ORIGINS=https://<your-vercel-domain>
```

Comma-separated if there is more than one. **If you leave it empty, nobody
can open a flat** — every create answers 403. That is the intended behaviour
and it is better than the alternative, but it will look like the game is
broken if you have not set it. Multiplayer was already broken without it,
since the websocket upgrade applied the same rule; this just moves the
failure earlier and makes it obvious.

In development nothing changes: a request with no `Origin` at all, which is
what curl and the tests are, is allowed.

### 2. The Vercel project exists and has never deployed

`roomate`, framework `vite`, node 22, `VITE_SERVER_URL` present with the
placeholder value `PENDING_RAILWAY_SERVER_URL`. Deployments: **zero**. The
build settings are right and `vercel.json` is right; what is missing is the
Git connection actually delivering pushes, which only you can fix, because
accounts belong to ROOMATE.

Check, in this order:

1. The Vercel GitHub App has access to `moderator29/ROOMATE`.
2. The project is linked to that repository in its Git settings.
3. The production branch. Everything built tonight is on
   `claude/great-fermi-wobbgh` and **nothing is on `main`**, by instruction.
   With the Git connection live, pushing that branch gives you a preview
   deployment to test; production waits until you merge.

Then set `VITE_SERVER_URL` to the Railway origin, e.g.
`https://<service>.up.railway.app`. It is baked in at build time, so changing
it needs a redeploy. Until it points somewhere real, the game still runs —
the single-player flat needs no server at all — and the Friends screen shows
its "cannot reach the server" state with a retry, which is correct rather
than broken.

### 3. What ships

`pnpm build:web` produces **3.81 MB** in `apps/client/dist`, against the 8 MB
ceiling in CLAUDE.md §9: 1.82 MB JavaScript (three.js is 201 KB gzipped of
it), 0.99 MB of raccoon meshes, 337 KB fonts, 290 KB audio, 179 KB images.
Source maps are written during the build and deleted by `build:web`, so the
source is not published; `pnpm build` on its own leaves them and measures
12.3 MB, which is why the two numbers differ.

Checked on the built output served locally, not only in development: the
title screen renders with The Boss facing the camera and **zero console
errors**.

## Accounts (login first, 4-digit email code)

The account routes are `api/auth/[action].ts` in the same Vercel project.
Until all of the following are done the game plays as before, without the
sign-in gate; once they are, the gate stands on the next page load.

1. **Apply the migration** `supabase/migrations/20261216200000_roomate_accounts.sql`
   (founder's word first).
2. **Resend:** verify `getroomate.app` as a sending domain (Resend gives DNS
   records; add them in Vercel > Domains > getroomate.app > DNS). Create an
   API key with "sending access" only.
3. **Vercel > Settings > Environment Variables** (Production and Preview),
   server only, never with a `VITE_` prefix:

   | Name                        | Value                                                                                      |
   | --------------------------- | ------------------------------------------------------------------------------------------ |
   | `SUPABASE_URL`              | Supabase > Settings > API > Project URL.                                                   |
   | `SUPABASE_ANON_KEY`         | The anon / publishable key.                                                                |
   | `SUPABASE_SERVICE_ROLE_KEY` | A secret key (`sb_secret_…`) is best; the legacy service_role key also works. Server only. |
   | `RESEND_API_KEY`            | The Resend key from step 2.                                                                |
   | `AUTH_CODE_PEPPER`          | A long random string: `openssl rand -hex 32`. Keep it; never share it.                     |

4. **Supabase dashboard:** Authentication > Sign In / Providers: turn off
   "Allow new users to sign up". Authentication > Sessions: inactivity
   timeout 10 days if the plan offers it.
   Settings > API: turn on **IP address forwarding**. With a secret key the
   route passes each player's address to the auth server (`sb-forwarded-for`),
   so its sign-in limit counts players, not Vercel's few addresses. With the
   legacy key, or the setting off, every sign-in counts against one address,
   and a busy evening can hit the auth server's per-address limit (players
   then see "Too many tries", not an error).
5. Redeploy, then one live test: sign up with a real address, check the
   4-digit email arrives from `hello@getroomate.app`, pick a username, sign
   out, sign in with the username, reset the password with a code.

## The purse (22 December 2026): needs the founder

Nothing below has been done. Nothing is applied to the hosted Supabase project and no variable is set on any host. These are the steps for whoever has the dashboards, in order. Until they are done the game server keeps purses in memory, which is lost on every restart.

**Where purses are kept, from least to most:**

| Setting on the game server | Where purses live                         | Good for                     |
| -------------------------- | ----------------------------------------- | ---------------------------- |
| nothing                    | memory                                    | a laptop                     |
| `PURSE_DIR=/data/purses`   | files on a disk that outlives the process | one server process           |
| `PURSE_DATABASE_URL=...`   | Postgres, through two functions           | more than one server process |

**To keep purses on one server (the quick step):**

1. Railway > the game server > Volumes > add a volume, mounted at `/data`.
2. Variables > `PURSE_DIR` = `/data/purses`. Railway redeploys.
3. Check: buy something, redeploy, and the balance is unchanged.

**To keep purses in Postgres (before a second server process):**

The game server connects as a database role of its own that can do exactly this: run `purse_read` and `purse_write`, and for a flat's household between rooms `home_read` and `home_write`. It is **never** given the service-role key.

1. Apply `supabase/migrations/20261222120000_roomate_purse.sql` and, for households, `supabase/migrations/20261222140000_roomate_homes.sql` to a Supabase **branch** first and work through the test plan at the bottom of each file. Then, on the founder's word only, to the live project.
2. In the SQL editor of the live project, create the login role. Choose a long random password and keep it in a password manager; it goes nowhere but step 4.

   ```sql
   create role roomate_game_server login password '<a long random password>' in role roomate_game;
   ```

3. Check what that role can do, in the SQL editor:

   ```sql
   set role roomate_game_server;
   select public.purse_read('g_nobodyatall');   -- runs, returns null
   select count(*) from public.purses;          -- permission denied
   select count(*) from public.profiles;        -- permission denied
   reset role;
   ```

4. Railway > the game server > Variables > `PURSE_DATABASE_URL` = the project's **session pooler** connection string (Supabase > Connect), with the user and password replaced by the role from step 2. Remove `PURSE_DIR`.
5. Check: `/health` answers, buy something, restart the server, and the balance is unchanged.

Later, for the founder's word: `supabase/pending/20261222170000_roomate_days_before.sql` lets the game server read how many days a signed-in player had played, so his count carries over. Not to be applied yet; its first lines say what must come before it.

To take it back: remove `PURSE_DATABASE_URL` (purses fall back to `PURSE_DIR` or memory; balances written to Postgres stay there), then `drop role roomate_game_server;`.

**Also the founder's, when the client is ready:** `PURSE_CLAIM_OPEN=1` switches on the one-time claim of a browser's old save. Leave it unset until the lead says the client sends the whole save.

**The five money switches do nothing in production yet.** `PURSE_CLAIM_OPEN`, `PURSE_SERVER_CHORES`, `PURSE_SERVER_HOUSEHOLD`, `PURSE_SERVER_COINS` and `PURSE_SEND_COIN` are ignored, and named in an error line at the start, while any Coin still moves on the device (`COIN_PATHS` in `packages/shared/src/coinPaths.ts`).

**Coin between players, sent or as a priced gift, is off** unless the game server has `PURSE_SEND_COIN=1`. Unset, or anything but `1`: every send and every gift is refused (`unavailable`) before a purse is read. The buttons are the client's own switch, `VITE_SEND_COIN`, set on Vercel at build time. Turn the server on first, then the client; turn the client off first, then the server. `/health` shows it under `switches.sendCoin`.
