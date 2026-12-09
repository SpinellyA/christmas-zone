# Deploying TheChristmasZone (Render + Supabase)

This puts the site on the internet for free:

```
 friends' browsers ──► tcz  (one Render web service in Docker, region Singapore)
                        │     the .NET API at /api, /hubs and /health,
                        │     and the built SvelteKit site at every other address
                        │
                        └──► Supabase Postgres (Singapore), through its connection pooler
```

One service, one address: the API serves the site itself, so there's no second address to point at, no CORS
setting and nothing to rebuild in a particular order.

Everything Render needs is in [`render.yaml`](render.yaml) (a "Blueprint") and the [`Dockerfile`](Dockerfile) at the
repository root. You'll create the database first, then let Render read the Blueprint, then fill in a handful of
settings. Budget about an hour the first time.

## Before you start

- The code is pushed to a GitHub repository (Render deploys from GitHub).
- A [Supabase](https://supabase.com) account and a [Render](https://render.com) account (both free; signing in to Render with GitHub is easiest).
- A password manager, or somewhere safe to keep a database password and your Host code.

> **⚠ Never reuse the development values.** `api/TheChristmasZone.Api/appsettings.Development.json` and
> `api/compose.yaml` are committed on purpose: the database password `tcz-local-dev`, the `dev-only-...` keys and the
> DevHost code `261226` are for your own machine only, and anyone who can read the repository can read them.
> Production uses fresh values (below).

## 1. Create the Supabase database

1. In Supabase, **New project**.
   - **Region:** *Southeast Asia (Singapore)*, next to the API's Render region.
   - **Database password:** use **Generate a password**, but make sure it is only letters and digits (generate again
     if it has symbols; a `;` or `'` in it would need quoting in the connection string). Save it in your password manager.
   - If the form offers **Enable Data API**, switch it **off**. We don't use it (the API talks to Postgres directly),
     and leaving it off means the tables can never be read through Supabase's own web API.
2. Wait for the project to finish setting up (a minute or two).
3. If the Data API is on (older form, or you missed it): **Integrations → Data API**, switch **Enable Data API** off.
   (Newer Supabase projects also don't expose new tables to it by default, but off is the simplest guarantee.)
4. Click **Connect** (top of the project page). Under **Session pooler** you'll see a URI like:

   ```
   postgresql://postgres.abcdefghijklmnop:[YOUR-PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
   ```

   Copy the three parts you need: the **username** (`postgres.abcdefghijklmnop`, it includes your project ref),
   the **host** (`aws-0-ap-southeast-1.pooler.supabase.com`; the number after `aws-` varies, so copy it, don't guess) and the port **5432**.
5. Turn it into the form .NET's PostgreSQL driver (Npgsql) reads. This is the value of `ConnectionStrings__Party`:

   ```
   Host=aws-0-ap-southeast-1.pooler.supabase.com;Port=5432;Database=postgres;Username=postgres.abcdefghijklmnop;Password=YOUR-DB-PASSWORD;SSL Mode=Require;Maximum Pool Size=10
   ```

### Why this connection, and not another

- **Not the "Direct connection"** (`db.<ref>.supabase.co`). It's IPv6-only unless you buy Supabase's IPv4 add-on,
  and Render's servers connect out over IPv4. The **pooler (Supavisor)** is reachable over IPv4 on every plan.
- **Session mode (port 5432), not transaction mode (6543).** The API is one long-running server with its own
  connection pool, which is what session mode is for: each of our connections keeps one real Postgres connection
  while it's open, so everything Postgres offers per connection works (session settings, locks held across
  statements, prepared statements), and the database migrations that run when the API starts behave exactly as they
  do against your local Postgres. Transaction
  mode hands the real connection to someone else after every transaction; it's meant for serverless functions that
  open many short-lived connections, and it breaks session features (Supabase: "doesn't support prepared statements
  in transaction mode"). With transaction mode you'd also need `No Reset On Close=true;Max Auto Prepare=0` and a
  separate direct connection for migrations. Not worth it for a 12-person party.
- **`Maximum Pool Size=10`.** On the free plan Supabase lets each database user hold **15** real connections through
  the pooler at once. Npgsql's default is 100, so this keeps the API under the limit with room left for the
  Supabase dashboard's SQL editor.
- **`SSL Mode=Require`.** The connection is always encrypted (Npgsql's default, `Prefer`, would quietly fall back to
  unencrypted). `Require` doesn't check *who* the server is (no protection against a man in the middle); that needs
  `SSL Mode=VerifyFull;Root Certificate=<path>` with Supabase's CA certificate from **Database settings → SSL**
  baked into the image. Optional hardening; `Require` is what Supabase's own guide asks for. (`Trust Server
  Certificate` isn't needed: in current Npgsql, `Require` doesn't validate the certificate anyway.)
- **`Database=postgres`.** Supabase gives you one database called `postgres`; the API's tables go in its `public` schema.

The migrations only create tables, indexes and keys, and run plain `UPDATE`s and `setval` on our own tables. No
extensions, roles, collations or other permissions, so Supabase's `postgres` user can run them all.

## 2. Create the Render Blueprint

1. In Render: **New → Blueprint**, connect your GitHub account if asked, and pick this repository.
2. Render reads `render.yaml` and shows one service: **tcz** (Docker web service, Singapore, Free). Give the
   Blueprint a name (e.g. `thechristmaszone`).
3. It asks for the values marked `sync: false`. Fill them in using the table below.
4. **Apply**. Render creates the service and starts building it.

### Every setting

| Name | Example / format | Where it comes from |
| --- | --- | --- |
| `ConnectionStrings__Party` | `Host=aws-0-ap-southeast-1.pooler.supabase.com;Port=5432;Database=postgres;Username=postgres.<project-ref>;Password=<db-password>;SSL Mode=Require;Maximum Pool Size=10` | You type it (step 1). Secret |
| `Auth__JwtSigningKey` | 44 random characters | Render makes it (`generateValue`). Secret; at least 32 characters. To make your own, see "Making a secret" |
| `Locations__BlurSecret` | 44 random characters | Render makes it (`generateValue`). Secret; at least 32 characters |
| `Host__Tag` | `PartyHost` | You type it: your gamer tag (2 to 20 letters, digits, spaces, `_ - .`) |
| `Host__FullName` | `Your Full Name` | You type it |
| `Host__Code` | `482913` (6 digits) | You make it up (see "Making a secret"). Secret. Only its hash is stored; ignored once the Host exists |
| `ASPNETCORE_ENVIRONMENT` | `Production` | Set by `render.yaml` |
| `Database__MigrateOnStartup` | `true` | Set by `render.yaml`: creates and updates the tables on start |
| `ForwardedHeaders__Enabled` | `true` | Set by `render.yaml` (see "Real caller IPs") |
| `ForwardedHeaders__TrustAnyProxy` | `true` | Set by `render.yaml` |
| `ForwardedHeaders__ForwardedForHeaderName` | `CF-Connecting-IP` | Set by `render.yaml` |
| `SecretSanta__CheckEverySeconds` | `30` | Set by `render.yaml` (0 switches the automatic draw off) |
| `PORT` | `10000` | Set by Render itself. Don't add it |

Not needed any more: `VITE_API_URL` (the Dockerfile builds the site with `/`, "the API is at this same address") and
`Cors__WebAppOrigins__...` (one address needs no CORS). `WebApp__Folder` is set inside the image; leave it alone.

`sync: false` values are only asked for when the Blueprint is first created. To change any value later, open the
service in Render → **Environment** → edit → **Save, rebuild, and deploy**.

### Making a secret

Render already made `Auth__JwtSigningKey` and `Locations__BlurSecret`. When you need a new one (rolling it, or
running the API somewhere else):

- PowerShell 7: `[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))`
- Windows PowerShell 5.1: `$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)`
- macOS / Linux / Git Bash: `openssl rand -base64 48`

(Avoid `Get-Random` for secrets: it isn't a cryptographic random source.)

A 6-digit Host code, in PowerShell:
`$b = New-Object byte[] 4; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); '{0:D6}' -f ([BitConverter]::ToUInt32($b, 0) % 1000000)`

## 3. The first deploy, in order

The Docker build makes the site (Node), then the API (.NET), into one image, then the API starts and runs the
migrations. On the free plan that takes several minutes.

1. **Wait for tcz to say "Live".** Its log ends with `Serving the web app from /app/wwwroot.` and the app listening
   on port 10000. (No Host? The log says which `Host__...` setting is missing or wrong.)
2. **Open the address** at the top of the service's page (e.g. `https://tcz.onrender.com`; Render adds a suffix if
   the name was taken). `/health` says `Healthy`, `/api/party` shows the party as JSON, and `/` is the site.

The build log line `[prerender] Same-origin build (VITE_API_URL=/) ...` is expected: no API is running while the
image builds, so the public pages are built without people (never the demo friends), and each page reads the real
party from the API when it opens. Player card link previews don't need a rebuild: the API writes each person's
preview into the page when it serves `/participants/<slug>`.

After this, every push to GitHub rebuilds and redeploys the one service (a minute or so of downtime on the free plan
while the new instance starts; pages reconnect by themselves).

## 4. Sign in as the Host

1. Open the site, go to `/join` (the "Sign in" link), and type your `Host__Tag` and `Host__Code`.
2. You're in, with **Admin** in the menu. That's the Host.
3. Optional tidy-up: delete `Host__Code` from tcz's Environment. It's ignored now that the Host exists, and
   you can change your code from Admin (resetting your own code signs you out everywhere, including this browser).

## 5. Set the party dates and the Secret Santa draw date

1. **Admin → Party dates** (`/admin/party`): the start and end, in Philippine time (PHT). The program of events
   moves with the start.
2. **Admin → Secret Santa**: the draw date (no later than the party start). At that moment the API draws the names
   among everyone who has joined (at least 3), and the wishlists lock. The ring is revealed when the Gift exchange
   event starts.
3. **Admin → Invites**: invite each friend (tag, full name, photo). Each invite shows its code once; send the link
   and the code to that friend. Their player card's link preview works straight away, no redeploy needed.

## Free plan caveats

- **The whole site falls asleep** after 15 minutes without any request (the pages and the API are one service now).
  The first visit after a quiet spell waits for it to wake: about 30 to 60 seconds, with Render's loading page
  meanwhile. A signed-in page with live updates open counts as activity (the SignalR connection pings every 15
  seconds, and Render counts WebSocket messages as traffic), so it stays awake while a friend or the TV has the site
  open.
- **The automatic Secret Santa draw only runs while the service is awake.** If nobody has the site open at the draw
  date, the names are drawn when the next visitor wakes it. Same for the reveal.
- **The fix for both: a free uptime monitor** (e.g. UptimeRobot, cron-job.org) asking
  `https://<your-site>.onrender.com/health` every 5 to 10 minutes keeps it awake all the time. Or switch tcz to
  Render's **Starter** instance for the party week (it never sleeps), and back afterwards.
- **Free hours:** 750 instance hours a month for the whole workspace; time asleep doesn't count. One service kept
  awake all month uses about 744 hours in a 31-day month, so it fits, but a second free service kept awake would run
  the workspace out. When the hours run out, Render suspends every free web service in the workspace until the next
  month starts.
- **Build minutes:** every deploy is a full Docker build (Node, then .NET), which counts against the workspace's
  included pipeline minutes (500 a month on the Hobby plan). A few deploys a day is fine; dozens may not be.
- A free instance has 512 MB of memory and 0.1 CPU, shared, so the first photo uploads after waking can be slow.
- The disk is wiped on every restart and deploy. Nothing is stored on it (photos live in the database).
- Restarts and deploys drop live-update connections for a moment; pages reconnect by themselves.
- Supabase may pause a free project after about a week of low activity (it emails you first). Restore it from the
  Supabase dashboard if that happens; visiting the site regularly in the weeks before the party avoids it.

## Real caller IPs (rate limits)

Sign-in is rate-limited per caller IP (10 tries a minute). Behind Render, every request arrives from Render's own
proxy, so the API must be told where the real caller's address is, or everyone would share one limit:

- All traffic to a Render web service comes through Cloudflare and then Render's load balancer. The API can't be
  reached any other way, so it's safe to trust the forwarded header from any proxy (`ForwardedHeaders__TrustAnyProxy`).
  Render's internal proxy addresses aren't published, so a "known networks" list would be guesswork.
- Which header: Render's `X-Forwarded-For` keeps whatever the caller put in it and then adds the real address
  *and* proxy addresses after it (e.g. `fake, real, 172.71.x.x, 10.x.x.x`), so neither its first nor its last entry
  is the caller. Cloudflare's **`CF-Connecting-IP`** holds exactly the real caller, and a request that tries to send
  its own is refused at the edge. So the API reads that one (`ForwardedHeaders__ForwardedForHeaderName`).
- Without Render (or behind another proxy), leave these off or set them for that proxy; see `api/README.md`.

WebSockets (the live updates) work on Render web services with no extra settings.

## How the site is served

The API serves the built site from `/app/wwwroot` in the container (`api/TheChristmasZone.Api/Shared/WebApp/`):

- `/api/...`, `/hubs/...` and `/health` are always the API's. An unknown `/api/...` address is the API's own 404,
  never a web page.
- A file that exists is served as it is (`/favicon.svg`, `/_app/...`).
- Clean URLs: `/participants` is served `participants/index.html` (after `vite build`, `web/scripts/after-build.ts`
  moves each prerendered page into its own folder), and `/` is `index.html`.
- Every other address (`/invite/...`, `/admin/...`, `/program/...`, `/tab`, `/party`, `/participants/<slug>`) gets
  the app shell (`200.html`), which shows the right page in the browser. For a player card the API first writes that
  person's title and preview tags into the page from the database ("Sky · TheChristmasZone 2026" / "Sky Santos is
  officially in for TheChristmasZone 2026."), so link previews in Messenger or Discord show them. An unknown slug gets
  the party's name and tagline.
- Files under `/_app/immutable/` have content hashes in their names, so browsers keep them for a year. Pages and
  everything else are re-checked on every visit, so a deploy shows up at once. A missing `/_app/` file is a 404, not
  a page.

## Custom domain (optional)

tcz → **Settings → Custom Domains → Add**, e.g. `tcz.example.com`, and add the DNS record Render shows at your
domain registrar. Render issues the HTTPS certificate. Nothing else changes: the site and the API share whatever
address the browser used.

## Rolling secrets

| What | How | What happens |
| --- | --- | --- |
| `Auth__JwtSigningKey` | Make a new one (above), paste it in tcz → Environment, save and deploy | Every session ends: everyone signs in again with tag + code; reopen Party Mode on the TV |
| `Locations__BlurSecret` | Same | Everyone's blurred map spot moves (exact pins stay private) |
| Database password | Supabase → **Database settings → Reset database password**, then update `ConnectionStrings__Party` | The API reconnects with the new one after the deploy |
| Host code / a friend's code | Admin → Invites → **New code** | That person's sessions end; the old code stops working |
| A friend's invite link | Admin → Invites → **New link** | The old link stops working at once |

If a secret leaked through Git, roll it: deleting the commit doesn't take it back from anyone who copied it.

## Verify after deploy

- [ ] `https://<your-site>.onrender.com/health` says `Healthy`; `/api/party` shows the party as JSON;
      `/api/does-not-exist` is a 404, not a web page.
- [ ] The landing page loads with no errors in the browser console (F12), and the guest list and program fill in.
- [ ] `/participants` and a player card like `/participants/<slug>` load directly (paste the address in a new tab,
      and reload). `/admin`, `/tab` and an invite link load after a reload too.
- [ ] In the browser's Network tab (F12), a file under `/_app/immutable/` has
      `Cache-Control: public, max-age=31536000, immutable`, and the page itself `no-cache`.
- [ ] Sign in as the Host. In a second browser (or a private window) sign in as a friend; post an announcement from
      Admin: it pops up in the other window without a reload (live updates over SignalR/WebSockets).
- [ ] Invite a test friend, open their link in a private window, enter the code: "You're officially in". Their
      light appears on the guest list. Take the invite back afterwards if it was only a test (only while not joined).
- [ ] Upload a photo with an invite: it shows on the guest list and the player card.
- [ ] Paste a player card link (`https://<your-site>/participants/<slug>`) into Messenger, Discord or
      [opengraph.xyz](https://www.opengraph.xyz): the preview shows "<Tag> · TheChristmasZone 2026" and the
      "officially in" line (or "is invited to" before they join). No redeploy needed for new people.
- [ ] Set up the uptime monitor on `/health` (see "Free plan caveats") and check it reports the site up.
- [ ] Optional, the per-IP rate limit: with a made-up tag (so no real person's tag gets locked), more than 10
      sign-in tries within a minute from one device get told to wait;
      a phone on mobile data can still sign in at the same time (the limit sees real IPs, not Render's proxy).

## Sources

What this guide relies on (checked December 2026):

- Render Blueprint spec (`runtime`, `dockerfilePath`, `dockerContext`, `region: singapore`, `healthCheckPath`,
  `sync: false` only asked on creation, `generateValue` = base64 256-bit): https://render.com/docs/blueprint-spec
- Render default environment variables (`PORT` default 10000, `RENDER=true`): https://render.com/docs/environment-variables
- Render free instances (15-minute spin-down, about a minute to wake, WebSocket messages count as traffic, 750 hours
  per workspace and suspension when they run out, 0.1 CPU / 512 MB, no persistent disk): https://render.com/docs/free
- Render pipeline minutes (Hobby: 500 a month included): https://render.com/docs/build-pipeline
- Render WebSockets (no extra configuration): https://render.com/docs/websocket
- All Render web traffic passes through Cloudflare: https://render.com/articles/how-render-handles-ddos-attacks
- How the IP headers behave behind Render (spoofed `X-Forwarded-For` kept, `CF-Connecting-IP` can't be spoofed):
  https://github.com/johnbeynon/header-test
- Supabase connection methods (direct is IPv6 unless the IPv4 add-on; pooler session mode 5432 vs transaction 6543;
  `postgres.<ref>` username; pooler host must be copied, not composed; SSL `require`):
  https://supabase.com/docs/guides/database/connecting-to-postgres
- Supabase pool size on the free plan (15): https://supabase.com/docs/guides/platform/compute-and-disk
- Supabase Data API switch and the change to new tables in `public`: https://supabase.com/docs/guides/api/hardening-data-api,
  https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically
- Npgsql SSL modes (`Prefer` default, `Require` encrypts without verifying, `VerifyFull` + `Root Certificate`):
  https://www.npgsql.org/doc/security.html
