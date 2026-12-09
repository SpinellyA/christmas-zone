# Deploying TheChristmasZone (Render + Supabase)

This puts the site on the internet for free:

```
 friends' browsers ──► tcz-web  (Render static site: the SvelteKit pages)
        │
        └──────────► tcz-api  (Render web service: the .NET API in Docker, region Singapore)
                          │
                          └──► Supabase Postgres (Singapore), through its connection pooler
```

Everything Render needs is in [`render.yaml`](render.yaml) (a "Blueprint") and [`api/Dockerfile`](api/Dockerfile).
You'll create the database first, then let Render read the Blueprint, then fill in a handful of settings.
Budget about an hour the first time.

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
2. Render reads `render.yaml` and shows two services: **tcz-api** (Docker web service, Singapore, Free) and
   **tcz-web** (static site). Give the Blueprint a name (e.g. `thechristmaszone`).
3. It asks for the values marked `sync: false`. Fill them in using the table below. You don't know the two
   `onrender.com` addresses for sure yet: use the likely ones (`https://tcz-api.onrender.com` and
   `https://tcz-web.onrender.com`); you'll check them in step 3.
4. **Apply**. Render creates both services and starts building them.

### Every setting

| Name | Service | Example / format | Where it comes from |
| --- | --- | --- | --- |
| `ConnectionStrings__Party` | tcz-api | `Host=aws-0-ap-southeast-1.pooler.supabase.com;Port=5432;Database=postgres;Username=postgres.<project-ref>;Password=<db-password>;SSL Mode=Require;Maximum Pool Size=10` | You type it (step 1). Secret |
| `Auth__JwtSigningKey` | tcz-api | 44 random characters | Render makes it (`generateValue`). Secret; at least 32 characters. To make your own, see "Making a secret" |
| `Locations__BlurSecret` | tcz-api | 44 random characters | Render makes it (`generateValue`). Secret; at least 32 characters |
| `Host__Tag` | tcz-api | `PartyHost` | You type it: your gamer tag (2 to 20 letters, digits, spaces, `_ - .`) |
| `Host__FullName` | tcz-api | `Your Full Name` | You type it |
| `Host__Code` | tcz-api | `482913` (6 digits) | You make it up (see "Making a secret"). Secret. Only its hash is stored; ignored once the Host exists |
| `Cors__WebAppOrigins__0` | tcz-api | `https://tcz-web.onrender.com` | The static site's address, no trailing slash. A custom domain goes in `Cors__WebAppOrigins__1` |
| `ASPNETCORE_ENVIRONMENT` | tcz-api | `Production` | Set by `render.yaml` |
| `Database__MigrateOnStartup` | tcz-api | `true` | Set by `render.yaml`: creates and updates the tables on start |
| `ForwardedHeaders__Enabled` | tcz-api | `true` | Set by `render.yaml` (see "Real caller IPs") |
| `ForwardedHeaders__TrustAnyProxy` | tcz-api | `true` | Set by `render.yaml` |
| `ForwardedHeaders__ForwardedForHeaderName` | tcz-api | `CF-Connecting-IP` | Set by `render.yaml` |
| `SecretSanta__CheckEverySeconds` | tcz-api | `30` | Set by `render.yaml` (0 switches the automatic draw off) |
| `PORT` | tcz-api | `10000` | Set by Render itself. Don't add it |
| `VITE_API_URL` | tcz-web | `https://tcz-api.onrender.com` | The API's address, no trailing slash. Without it the build stops (it would publish the demo data) |
| `NODE_VERSION` | tcz-web | `24` | Set by `render.yaml` |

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

Render builds both services at once. The API (a Docker build, then migrations) takes several minutes on the free
plan; the site usually finishes first.

1. **Wait for tcz-api to say "Live".** Its log ends with the API listening on port 10000. Open
   `https://<your-api>.onrender.com/health`: it should say `Healthy`. Then `/api/party` shows the party as JSON.
   (No Host? The log says which `Host__...` setting is missing or wrong.)
2. **Check the two real addresses** at the top of each service's page. If Render added a suffix
   (`tcz-api-x1y2.onrender.com`) because the name was taken, fix the settings that point at it:
   - tcz-api → `Cors__WebAppOrigins__0` = the site's address exactly (`https://...onrender.com`, no `/` at the end);
   - tcz-web → `VITE_API_URL` = the API's address.
3. **Rebuild the site once the API is live:** tcz-web → **Manual Deploy → Clear build cache & deploy** (or just
   "Deploy latest commit"). Its build log shows what happened:
   - `[wake-api] ... is up` and `[prerender] Building the public pages from the API`: the pages were built with
     the real data. This is what you want.
   - `[prerender] The API ... didn't answer, so the public pages are built as a neutral shell`: the build waited about
     two minutes and the API never answered (asleep too long, still deploying, or a wrong `VITE_API_URL`). The site
     still works: every page reads the real party from the API when it opens. But the HTML has no people, so link
     previews of player cards are missing until the next successful build. Deploy the site again once the API is up.

After this, pushing to GitHub redeploys only what changed: a change under `api/` rebuilds the API, a change under
`web/` rebuilds the site (each service only watches its own folder).

## 4. Sign in as the Host

1. Open the site, go to `/join` (the "Sign in" link), and type your `Host__Tag` and `Host__Code`.
2. You're in, with **Admin** in the menu. That's the Host.
3. Optional tidy-up: delete `Host__Code` from tcz-api's Environment. It's ignored now that the Host exists, and
   you can change your code from Admin (resetting your own code signs you out everywhere, including this browser).

## 5. Set the party dates and the Secret Santa draw date

1. **Admin → Party dates** (`/admin/party`): the start and end, in Philippine time (PHT). The program of events
   moves with the start.
2. **Admin → Secret Santa**: the draw date (no later than the party start). At that moment the API draws the names
   among everyone who has joined (at least 3), and the wishlists lock. The ring is revealed when the Gift exchange
   event starts.
3. **Admin → Invites**: invite each friend (tag, full name, photo). Each invite shows its code once; send the link
   and the code to that friend.
4. When most people are invited, deploy the site again (step 3.3) so their player cards get link previews.

## Free plan caveats

- **The API falls asleep** after 15 minutes without any request, and waking it takes about a minute. The first
  visitor after a quiet spell waits for that (pages show their prerendered content meanwhile and fill in after).
  A signed-in page with live updates open counts as activity (the SignalR connection pings the API every 15
  seconds, and Render counts WebSocket messages as traffic), so the API stays awake while a friend or the TV has the
  site open.
- **The automatic Secret Santa draw only runs while the API is awake.** If nobody has the site open at the draw
  date, the names are drawn when the next visitor wakes it, up to however long that takes. Same for the reveal. To be
  on time:
  - point a free uptime monitor (e.g. UptimeRobot, cron-job.org) at `https://<your-api>.onrender.com/health`
    every 5 to 10 minutes, around the draw date and during the party week; or
  - switch tcz-api to Render's **Starter** instance for the party week (it never sleeps), and back afterwards.
- A free instance has 512 MB of memory and is shared, so the first photo uploads after waking can be slow.
- Free hours: 750 instance hours a month for the whole workspace. One always-awake API uses about 744 hours in a
  31-day month, so don't keep two free services awake all month.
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

## How the static site is served

- The public pages (landing, guest list, player cards, `/join`) are real HTML, built at deploy time. After
  `vite build`, `web/scripts/after-build.ts` moves each one into its own folder (`participants.html` →
  `participants/index.html`), because Render serves `participants/index.html` at `/participants` but doesn't look for
  `participants.html`.
- Every other address (`/invite/...`, `/admin/...`, `/program/...`, `/tab`, `/party`, a player card for someone
  invited after the last build) has no file, so the rewrite `/* → /200.html` serves the app shell, which shows the
  right page. Render only applies rewrites when no file exists at the address, so the real pages and assets are never
  rewritten.
- Files under `/_app/immutable/` have content hashes in their names, so they're cached for a year.

## Custom domain (optional)

1. tcz-web → **Settings → Custom Domains → Add**, e.g. `tcz.example.com`, and add the DNS record Render shows at your
   domain registrar. Render issues the HTTPS certificate.
2. tcz-api → Environment → add `Cors__WebAppOrigins__1` = `https://tcz.example.com` (keep `__0` for the
   `onrender.com` address while you switch).
3. For the API too (optional): add e.g. `api.tcz.example.com` to tcz-api, then set tcz-web's `VITE_API_URL` to it
   and deploy the site again.

## Rolling secrets

| What | How | What happens |
| --- | --- | --- |
| `Auth__JwtSigningKey` | Make a new one (above), paste it in tcz-api → Environment, save and deploy | Every session ends: everyone signs in again with tag + code; reopen Party Mode on the TV |
| `Locations__BlurSecret` | Same | Everyone's blurred map spot moves (exact pins stay private) |
| Database password | Supabase → **Database settings → Reset database password**, then update `ConnectionStrings__Party` | The API reconnects with the new one after the deploy |
| Host code / a friend's code | Admin → Invites → **New code** | That person's sessions end; the old code stops working |
| A friend's invite link | Admin → Invites → **New link** | The old link stops working at once |

If a secret leaked through Git, roll it: deleting the commit doesn't take it back from anyone who copied it.

## Verify after deploy

- [ ] `https://<your-api>.onrender.com/health` says `Healthy`; `/api/party` shows the party.
- [ ] The site's landing page loads with no errors in the browser console (F12). No CORS errors means
      `Cors__WebAppOrigins__0` matches the site's address exactly.
- [ ] `/participants` and a player card like `/participants/<slug>` load directly (paste the address in a new tab,
      and reload). `/admin` and `/tab` load after a reload too.
- [ ] Sign in as the Host. In a second browser (or a private window) sign in as a friend; post an announcement from
      Admin: it pops up in the other window without a reload (live updates over SignalR/WebSockets).
- [ ] Invite a test friend, open their link in a private window, enter the code: "You're officially in". Their
      light appears on the guest list. Take the invite back afterwards if it was only a test (only while not joined).
- [ ] Upload a photo with an invite: it shows on the guest list and the player card.
- [ ] Paste a player card link (`https://<your-site>/participants/<slug>`) into Messenger, Discord or
      [opengraph.xyz](https://www.opengraph.xyz): the preview shows "<Tag> · TheChristmasZone 2026" and the
      "officially in" line. (People invited after the last site build need one more site deploy first.)
- [ ] Optional, the per-IP rate limit: with a made-up tag (so no real person's tag gets locked), more than 10
      sign-in tries within a minute from one device get told to wait;
      a phone on mobile data can still sign in at the same time (the limit sees real IPs, not Render's proxy).

## Sources

What this guide relies on (checked December 2026):

- Render Blueprint spec (`runtime`, `rootDir`, `dockerfilePath`, `region: singapore`, `healthCheckPath`, static
  `routes`/`headers`, `sync: false` only asked on creation, `generateValue` = base64 256-bit, `fromService` `host` is
  the *private* hostname so it can't fill `VITE_API_URL`): https://render.com/docs/blueprint-spec
- Render redirects and rewrites (files take precedence over rules): https://render.com/docs/redirects-rewrites
- Render serves `page/index.html` at both `/page` and `/page/`: https://feedback.render.com/features/p/configurable-trailing-slashes
- Render default environment variables (`PORT` default 10000, `RENDER=true`): https://render.com/docs/environment-variables
- Render free instances (15-minute spin-down, about a minute to wake, WebSocket messages count as traffic, 750 hours):
  https://render.com/docs/free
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
