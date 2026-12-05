# Deploying ROOMATE

Two halves. The client is static files on Vercel; the game server is a Node
process on Railway that holds the websockets. They find each other through one
environment variable, `VITE_SERVER_URL`, which is baked into the client at
build time, and one allowlist on the server, `ALLOWED_ORIGINS`.

> **Status, 5 December 2026: not deployed. Both halves are blocked on access
> this session does not have.** What is missing, and who can unblock it, is at
> the bottom under "Blocked on". Nothing in this file has been run against the
> live services; the steps are written from the current dashboards and the
> files in this repository, and the first person to run them should expect to
> correct a label or two.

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
   declares: framework **Vite**, install `pnpm install --frozen-lockfile`,
   build `pnpm build`, output `apps/client/dist`. Root directory stays `./`,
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
