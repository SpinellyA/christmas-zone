# TheChristmasZone API

The backend for the party site. It's an ASP.NET Core (.NET 10) app that serves the party data as JSON from a PostgreSQL database. The SvelteKit app in `../web` can read from it instead of using its built-in mock data.

**Now: invites, reads, writes, sign-in, live updates, events, The Tab and the automatic Secret Santa.** The guest list starts empty. The Host (made from the server settings on first start) invites each friend with a gamer tag, full name and photo; each invite gets a personal link and a 6-digit code. A friend joins by entering the code on their link's page, and signs back in later with tag + code. Public pages read without signing in; everything else needs a session. The Host runs the night from Admin (the party dates, the program of events and its results and brackets, invites, news, the Secret Santa draw date, The Tab, the TV), and every friend edits their own wishlist, potluck seats, tab and song hearts. The names are drawn by the server at the draw date, and the ring is revealed when the gift exchange starts. Open pages hear about other people's changes straight away over SignalR (see "Live updates"), and resetting a friend's code signs them out everywhere.

## What's in this folder

```
api/
  compose.yaml                 Starts PostgreSQL in Docker for local development
  dotnet-tools.json            Pins the `dotnet ef` tool (run `dotnet tool restore` once)
  TheChristmasZone.slnx        The solution: open this in Visual Studio / Rider
  TheChristmasZone.Api/        The API
    Program.cs                 Startup: database, CORS, sign-in, FastEndpoints
    Data/                      The DbContext, the seeder and the migrations
    Features/<Feature>/        One folder per feature ("vertical slices"): the table classes,
                               the seed data, the response records and one endpoint class per route
    Features/Participants/     The guest list: profiles (tag, full name, photo), tag rules, slugs, the photo route
    Features/Photos/           Shrinks an uploaded photo to a 512×512 WebP and drops its metadata (SkiaSharp)
    Features/Invites/          The Host's invite tools, the public invite page and joining with the code
    Features/SignIn/           Tag + code sign-in: code hashing, the lockout, session tokens
    Features/Admin/            Host-only odds and ends, and the Host bootstrap (the first Host from settings)
    Features/FriendLocations/  Home pins (Host only), the secret blur the public sees, the land outline and area names
    Features/LiveUpdates/      The SignalR hub, its groups and messages, and the broadcaster endpoints call after a save
    Features/Party/            The party row, its dates (the Host moves them), the gift-exchange time
    Features/Events/           The program: events, teams, the type defaults, times relative to the party start
    Features/Results/          Podiums (typed in, or written by a bracket) and GET /api/game-results
    Features/Brackets/         Single-elimination brackets for tournaments
    Features/Potluck/          Seats with prices: open, claim, waive, release, remove, the Host's edit
    Features/Tab/              The Tab: the shared bill, tanks, agreeing, paid marks and the lock
    Features/SecretSanta/      The draw, wishlists, and the automatic schedule (a background job)
    Shared/Security/           Policies (signed in, Host, the TV), rate limits, proxy and auth settings,
                               session versions (ending a friend's sessions)
    Shared/Time/ManilaTime.cs  Turns Manila (UTC+8) clock times into UTC
    Shared/WebApp/             Serves the built web app when hosted (clean URLs, the app shell, player card previews)
  TheChristmasZone.Api.Tests/  xUnit tests
    Unit/                      Plain tests of logic (leaderboard scoring, party times, tags, photos)
    Integration/               Real HTTP calls against the real API and a throwaway PostgreSQL
    TestData/                  The made-up test party (twelve friends and their data), test images
```

There is no MediatR and there are no separate Domain/Application/Infrastructure projects. For a 12-person party that would be a lot of setup for no gain. Each endpoint asks EF Core for what it needs. Logic that's worth testing on its own lives in a small class in its feature folder: `LeaderboardCalculator`, `TabCalculator` (the shared bill), `SingleEliminationBracket` (seeds, byes, winners, the podium), `EventTimes` and `EventRules` (the program), `SecretSantaSchedule` (when to draw and reveal), `ResultRules` (does a podium fit its event), `SecretSantaDraw` and `SecretSantaPairingRules` (one fair ring), `WishlistLock`, `AwardSeal`, `SongVoteRules`, `TagRules` and `ParticipantSlugs` (tags and slugs), `PhotoProcessor` and `CodeSignIn` (checking a code, shared by both ways in).

## Before you start

- .NET 10 SDK
- Docker Desktop, running
- Run `dotnet tool restore` once in this folder. It installs the `dotnet ef` command the migrations use.

## 1. Start PostgreSQL

```sh
cd api
docker compose up -d
```

This starts PostgreSQL 17 in a container named `tcz-postgres`. It listens on **port 5433** on your machine, because a PostgreSQL installed on this computer already uses the usual 5432. The data is kept in a Docker volume, so it survives restarts.

- Stop it: `docker compose stop`
- Wipe it and start fresh: `docker compose down -v` (the next API start makes the tables, the party and the Host again)

The username, password and database name are in `compose.yaml` and `TheChristmasZone.Api/appsettings.Development.json`. That password is for local development only. Never use it anywhere real.

## 2. Create the tables and fill them

You don't have to do anything here. When the API starts in Development, it applies any missing migrations, then fills an empty database with the party's details (`Database:MigrateOnStartup` in `appsettings.Development.json`), then makes the Host if there isn't one yet (see "The first Host").

To do it by hand instead:

```sh
dotnet ef database update --project TheChristmasZone.Api
```

**How the seed works.** `Data/PartySeeder.cs` adds what isn't about people, so the site isn't blank: the party, the venue, the info sections and FAQ, the first program of events (doors open, welcome toast, potluck dinner, TikTok Dance-Off, Truth or Dare, Tekken Tournament, Secret Santa exchange, midnight toast) and the award categories. **It adds no people**: the guest list starts empty, and so do results, news, Secret Santa, wishlists, potluck seats (friends open them), the tab and song requests. Each feature has its own `…Seed.cs` next to its tables. The seeder runs through EF Core's `UseSeeding`/`UseAsyncSeeding` hooks, right after migrations, and only fills tables that are still empty, so it's safe to run any number of times. (The twelve placeholder friends the site was built with now live only in the tests, in `TheChristmasZone.Api.Tests/TestData`.)

**An older development database** is fine. The `EventsPotluckTabAndDrawDate` migration turns every game into an event (same id and slug, so its teams and results stay attached; times become minutes after the party start; its spot becomes "where", its schedule row's description the agenda), turns schedule rows that weren't about a game into events of their own (Food → Meal, Ceremony → Toast, Arrival → FreeTime, lasting until the next row), keeps each potluck seat's dish as its label (prices start at 0, "Ice" becomes "Ice & Utilities"), and makes the old wishlist-lock date the Secret Santa draw date. It can't be undone (its Down throws). From before the invites: the `InvitesAndProfiles` migration removes the twelve mock friends and everything that pointed at them, keeps the rest, and the next start makes the Host. If anything looks odd, `docker compose down -v` and start again.

We picked this over EF Core's `HasData` because `HasData` copies every row into the migration files. That means you'd need a new migration for every typo fix, and you'd have to hard-code an id for every row, including team members and podium places. The seeder is plain C# that reads like the TypeScript seed files.

**Changing the tables.** Edit the class in `Features/...`, then add a migration:

```sh
dotnet ef migrations add DescribeYourChange --project TheChristmasZone.Api --output-dir Data/Migrations
```

The next API start applies it.

## 3. Run the API

```sh
dotnet run --project TheChristmasZone.Api
```

It listens on **http://localhost:5300**. Try http://localhost:5300/api/party in a browser.

**Who can call what.**

- *Public* routes answer anyone: they're exactly what the public pages (landing, guest list, player cards, the invite page) read.
- *Friend* routes need `Authorization: Bearer <session token>` from a friend's sign-in, and answer 401 without one. Personal routes act on **the friend named in the token**, never on a slug the request sends, so nobody can change someone else's wishlist, seat or heart.
- *TV* routes also answer the Party Mode display session (see "The TV" below). Every other signed-in route refuses it with 403, so new routes are private by default.
- *Host* routes answer only the Host (403 for other friends and the TV). There's no DJ any more: marking songs played is the Host's.

| Route | Access | Does |
| --- | --- | --- |
| `GET /api/party` | Public | Party details (name, dates, Secret Santa rules) |
| `GET /api/venue/basics` | Public | Just the venue's name and address |
| `GET /api/info/dress-code` | Public | `{ headline }`: the dress code line the landing page shows |
| `GET /api/participants` | Public | The guest list: joined and invited people, public profile only (see "Profiles") |
| `GET /api/participants/{slug}` | Public | One person, or 404 |
| `GET /api/participants/{slug}/photo` | Public | Their photo (a 512×512 WebP), or 404. See "Photos" |
| `GET /api/events` | Public | The program in start order, with real times. `results` and `bracket` are filled only for signed-in friends and the TV (null for the public). See "Events" |
| `GET /api/events/{slug}` | Public | One event (same rule), or 404 |
| `GET /api/invites/{token}` | Public, rate limited | `{ tag, photoUrl, status }` for the invite page, or a plain 404 |
| `POST /api/invites/{token}/join` | Public, rate limited | Join with `{ code }` (see "Joining and signing in"). 404 for an unknown link |
| `POST /api/session` | Public, rate limited | Sign in with `{ tag, code }` |
| `GET /api/game-results` | Friend, TV | `{ lastUpdatedAt, results: [{ gameSlug, placements }] }`: every recorded podium (`gameSlug` is the event's slug; kept from before events) |
| `GET /api/leaderboard` | Friend, TV | Ranked points for everyone who has joined, worked out on the server from the results (5/3/1, team members all score, ties share a rank 1, 2, 2, 4) |
| `GET /api/announcements` | Friend, TV | The news feed, pinned first, then newest first |
| `GET /api/venue` | Friend | The venue and getting-there notes |
| `GET /api/info/sections` | Friend | The Info page sections |
| `GET /api/info/faq` | Friend | The FAQ |
| `GET /api/secret-santa/state` | Friend | `{ state, drawAt, drawBlockedReason, wishlistsLocked }`; `state` is `NotDrawn`, `Drawn` or `Revealed`. See "Secret Santa schedule" |
| `GET /api/secret-santa/match` | Friend | `{ receiverSlug }`: who you buy for. 404 until the names are drawn (or if you joined after the draw) |
| `GET /api/secret-santa/ring` | Friend | Every `{ giverSlug, receiverSlug }`, only once Revealed (404 before) |
| `GET /api/secret-santa/swaps` | Friend | `{ canAsk, outgoing, incoming, swappedWithSlug }`: your side of any match swaps. See "Swapping matches" |
| `POST /api/secret-santa/swaps` | Friend | `{ recipientSlug }`: asks them to swap. One waiting request at a time (409) |
| `POST /api/secret-santa/swaps/{id}/accept`, `.../decline` | Friend | Answers a request sent to you. Accepting exchanges the matches; 409 if it would break the draw |
| `DELETE /api/secret-santa/swaps/{id}` | Friend | Takes back (or clears) your own request |
| `GET /api/admin/secret-santa/matches` | Host | Every `{ giverSlug, receiverSlug }` once drawn, before the reveal too |
| `GET /api/wishlists/{slug}` | Friend | Your own wishlist, or your match's once drawn. Anyone else's is 403 |
| `PUT /api/my/profile/color` | Friend | Set your own glow colour `{ color: "#rrggbb" }`. Answers `{ color, wasBrightened }` (a colour too dark to glow on black is brightened and saved). 400 for anything but `#rrggbb`; the TV gets 403. Sends `GuestsChanged` |
| `POST /api/my/wishlist` | Friend | Add a wish `{ title, note?, priceHint? }` (201). 409 once the names are drawn |
| `PUT /api/my/wishlist/{id}` | Friend | Edit one of your wishes. Someone else's is 404. 409 once the names are drawn |
| `DELETE /api/my/wishlist/{id}` | Friend | Remove one of your wishes (204). Someone else's is 404. 409 once the names are drawn |
| `GET /api/potluck` | Friend | Every seat, by category in menu order. See "Potluck and The Tab" |
| `POST /api/potluck/seats` | Friend | Open a seat `{ category, label, price }` (201) |
| `POST /api/potluck/seats/{id}/claim` | Friend | Claim an open seat `{ waive, price? }`. 409 if taken or the tab is locked |
| `PUT /api/potluck/seats/{id}/claim` | Friend | Change your claim `{ waive, price? }`. 403 not yours, 409 locked |
| `DELETE /api/potluck/seats/{id}/claim` | Friend | Release your claim. 403 not yours, 409 locked |
| `DELETE /api/potluck/seats/{id}` | Friend | Remove a seat (204): its opener while unclaimed, or the Host. 403 otherwise; 409 for a claimed seat while locked |
| `GET /api/tab` | Friend (not the TV) | The Tab. See "Potluck and The Tab" |
| `PUT /api/tab/me` | Friend | `{ agreed, tankAmount }`: agree and/or tank |
| `GET /api/activity-ideas` | Friend | The activity pool: `{ id, title, kind, details, suggestedBySlug, hearts, isHearted, isMine }`, most hearts first. See "Staying anonymous" |
| `POST /api/activity-ideas` | Friend | Suggest one `{ title, kind, details?, isAnonymous? }` (201); `kind` is `Game`, `Event` or `Other`. It gets your heart |
| `PUT /api/activity-ideas/{id}/vote`, `DELETE ...` | Friend | Heart an idea (once per person), or take your heart back |
| `DELETE /api/activity-ideas/{id}` | Friend | Remove your own idea (204); the Host can remove any. 403 otherwise |
| `GET /api/songs` | Friend | The request queue: unplayed first, most hearts first |
| `POST /api/songs` | Friend | Ask for a song `{ title, artist, isAnonymous? }` (201); it gets your heart |
| `PUT /api/songs/{id}/vote` | Friend | Heart a song (once per person: twice still counts once). 409 once played |
| `DELETE /api/songs/{id}/vote` | Friend | Take your heart back. 409 once played |
| `POST /api/songs/{id}/played` | Host | Mark a song played |
| `GET /api/awards` | Friend | `{ isSealed, revealAt, awards }`. Until the reveal time (server clock), names only; after it, an award nobody has won yet still has a null winner |
| `GET /api/admin/ping` | Host | `{ hostSlug }` |
| `GET /api/admin/invites` | Host | Everyone on the guest list with status and invite link, never codes |
| `POST /api/admin/invites` | Host | Invite someone (multipart form: `tag`, `fullName`, `photo`, `color`; the last two optional). Answers 201 with the code, once |
| `PUT /api/admin/invites/{slug}` | Host | Change their tag, full name, photo and/or colour (multipart form) |
| `POST /api/admin/invites/{slug}/code` | Host | A new random code, answered once. Ends their sessions |
| `POST /api/admin/invites/{slug}/link` | Host | A new personal link; the old one 404s at once |
| `DELETE /api/admin/invites/{slug}` | Host | Take back an invite nobody has used (204). 409 once they've joined |
| `PUT /api/admin/party/dates` | Host | Move the party `{ startsAt, endsAt }`; the program moves with the start. See "Party dates" |
| `POST /api/admin/events` | Host | Add an event (201). See "Events" |
| `PUT /api/admin/events/{slug}` | Host | Replace an event's fields |
| `DELETE /api/admin/events/{slug}` | Host | Remove an event (204), with its teams, bracket and result |
| `PUT /api/admin/events/order` | Host | `{ slugs }`: every slug once; sets `sortOrder` |
| `PUT /api/admin/events/{slug}/results` | Host | Record or replace a Podium event's podium `{ placements: [{ place, participantSlugs, teamName? }] }`. Checked: exactly 1st, 2nd, 3rd; whole teams for team events, two partners for pairs, one person otherwise; everyone has joined, nobody twice. Stamped with the server's clock |
| `DELETE /api/admin/events/{slug}/results` | Host | Remove a podium (204) |
| `PUT /api/admin/events/{slug}/bracket/entrants` | Host | `{ participantSlugs }`: a tournament's entrants (a fresh bracket) |
| `PUT /api/admin/events/{slug}/bracket/matches/{matchId}` | Host | `{ winnerSlug }` (null undoes) |
| `PUT /api/admin/potluck/seats/{id}` | Host | Edit any seat `{ category, label, price }` |
| `PUT /api/admin/tab/{slug}` | Host | `{ paid }` |
| `PUT /api/admin/tab/lock` | Host | `{ locked }` |
| `PUT /api/admin/secret-santa/draw-date` | Host | `{ drawAt }`, no later than the party start |
| `POST /api/admin/announcements` | Host | Post news `{ tag, title, body, isPinned }` (201). Author and time come from the server |
| `PUT /api/admin/secret-santa/state` | Host | `{ state }`, the manual override. Drawn/Revealed need a draw first (409). Answers the state |
| `POST /api/admin/secret-santa/draw` | Host | "Draw now" (or redraw to include late joiners): one ring through everyone who has joined (at least 3, else 409), nobody draws themselves; locks wishlists. Answers only the state, so even the Host doesn't see who has whom. 409 once Revealed |
| `GET /api/admin/locations` | Host | Everyone with their **exact** pin and the blurred spot the public sees (see "Friend locations") |
| `PUT /api/admin/participants/{slug}/location` | Host | Exactly one of `{ lat, lng }` (drop a pin), `{ livesAtHouse: true }` or `{ clear: true }`. Answers their admin row. 400 for any other body or a pin outside Metro Cebu, 404 for an unknown slug. Sends `GuestsChanged` |
| `POST /api/admin/display-session` | Host | A 24-hour session for the TV (see below) |
| `/hubs/party` (SignalR) | Friend, TV | Live updates (see "Live updates") |

Times are sent in UTC (`"2026-12-26T11:00:00+00:00"` is 7 PM in Manila). Field names are camelCase, so they match the frontend's TypeScript types.

**Errors.** A refused write answers with FastEndpoints' error shape, `{ statusCode, message, errors: { field: ["..."] } }`. The messages are written for people ("Wishlists are locked. No more edits; happy shopping."), and the web app shows the first one as a toast. Validation is 400, not allowed 403, not found 404, and "someone got there first", "taken" or "locked" 409.

**Kept private:** invite links, code hashes, exact home pins, Secret Santa pairings and wishlists are in the database. Only the routes above return any of it, and only to the people they belong to. Codes themselves are never stored.

### Profiles

Someone on the guest list is a **tag** (their gamer tag), a **full name** and a **photo**. The public shape, everywhere a person is sent (guest list, leaderboard, a session's `viewer`):

```json
{ "slug": "mika", "tag": "Mika", "fullName": "Mock Mika", "photoUrl": "/api/participants/mika/photo?v=4234a223e75e2cf9", "status": "Joined", "joinedAt": "2026-12-06T10:00:00+00:00", "color": "#33d6f0", "livesAtHouse": false, "location": { "lat": 10.3456, "lng": 123.913, "area": "Banilad" } }
```

- **livesAtHouse** / **location**: where their light goes on the map. `location` is always the **blurred** spot (never the exact pin) and is null when the Host hasn't placed them or when they live at the TCZ House (the House is their light). See "Friend locations".

- **status** is `Invited` (the Host made the invite, the code hasn't been used yet; `joinedAt` is null) or `Joined` (officially in). The guest list shows both, so the page can grey out the invited. Everything else (leaderboard, podiums, the Secret Santa draw, and anything you need to be signed in for) is joined people only: an invited person can't sign in until they've joined.
- **Tags** (`Features/Participants/TagRules.cs`): trimmed, inner spaces squashed to one, 2 to 20 characters of letters, digits, spaces and `_ - .`, with at least one letter or digit. Unique ignoring case ("Mika" and "MIKA" are the same tag), and that's also how sign-in finds them.
- **Slugs** (`ParticipantSlugs.cs`) are made from the tag when the invite is created: lower case, anything else becomes `-`, accents dropped ("Mika the Elf" is `mika-the-elf`, "Ñiño" is `nino`), and a number on the end if it's taken (`mika-2`). **A slug never changes**, even when the Host renames the tag: it's in shared links, session tokens and every record about them.
- **Colour** (`Features/Participants/GlowColor.cs`, `GlowPalette.cs`): everyone glows their own `#rrggbb`, in lower case. New invites (and the Host made at startup) get a palette colour: sixteen vivid hues that glow on black, handed out every fifth one round the wheel so neighbours differ; the first one nobody has, then (all taken) one of the least used, picked by the slug. A friend changes theirs with `PUT /api/my/profile/color`, the Host with the invite form's `color`. Only `#rrggbb` is accepted, and a colour under 3:1 contrast against black keeps its hue and saturation while its lightness goes up just until it passes (black becomes `#5a5a5a`); the answer says `wasBrightened`. The `AddParticipantColor` migration gave people already on the list palette colours in invite order.
- **The Host** is a hidden flag (`IsHost`), never shown on the guest list. A session says `isHost` to its own owner.

### Photos

Uploaded with the invite (optional), as a JPEG, PNG or WebP of up to 8 MB. HEIC isn't supported (the image library can't read it on Windows or Linux): the API says so, and a JPEG or a screenshot works. `Features/Photos/PhotoProcessor.cs` (SkiaSharp, MIT licence) turns it the right way up (phone photos often say "rotate me" in their metadata), cuts the biggest square from the middle, scales it to **512×512** and saves it as **WebP**. Drawing it again keeps only the pixels, so the camera's metadata (GPS location, phone model, time taken) is gone. Pictures over 50 megapixels are refused, so a small file can't unpack into gigabytes. A file that isn't a photo is a 400 with a message the Admin page can show.

The bytes live in PostgreSQL (`ParticipantPhotos`, one row per person, with its content type and a short hash). They're public, like the guest list: `GET /api/participants/{slug}/photo?v={hash}`, the `photoUrl` the API hands out. With the current `v`, the answer says `Cache-Control: public, max-age=31536000, immutable`, because a new photo gets a new `v`. Without it (or with an old one) it's `no-cache`, and the `ETag` turns the re-check into a cheap 304.

### Joining and signing in

Each invite has a personal link (`/invite/{token}`, a page in the web app) and a 6-digit code (`000000` to `999999`, leading zeros count), both made from a cryptographic random source.

1. The invite page calls `GET /api/invites/{token}` to greet them ("Hello, Mika.").
2. They type the code, and the web app sends `POST /api/invites/{token}/join` with `{ "code": "123456" }`.
3. The right code gets `200` with `{ accessToken, expiresAt, viewer, isHost }`. The first time, they become **Joined** (and everyone's guest list updates live). The web app keeps `accessToken` and sends it as `Authorization: Bearer ...` on every call.

Later, on a login page: `POST /api/session` with `{ "tag": "mika", "code": "123456" }` (any casing) gets the same answer. **The code works every time**; it's not a one-time code. Signing in with tag + code before ever opening the link counts as joining too.

**The session token** is a JWT signed with `Auth:JwtSigningKey` (FastEndpoints.Security). It lasts **14 days** and carries `slug`, `name` (the tag when it was signed) and `sv` (session version, below) claims, plus `role: host` for the Host.

**Resetting a code ends that friend's sessions everywhere.** Each friend has a `Participants.SessionVersion` number, and every token carries the version it was signed with (`sv`). The Host's "new code" adds one to it, so:

- every request (and every live-update connection) checks the token's `sv` against the database after the signature checks out (`JwtBearerEvents.OnTokenValidated`, rule in `Shared/Security/SessionVersionRule.cs`). An old token gets **401**, and the web app sends that browser to sign in again;
- the friend's open live-update connections are closed at once (`Shared/Security/SessionEnder.cs`). Their browser tries to reconnect with the old token, gets 401 and signs out by itself;
- a token without `sv` is refused too.

A **new link** doesn't sign anyone out: a link alone can't sign anyone in, it still needs the code. If the code may have leaked as well, reset the code.

*The cost of the check:* each friend's version is remembered in memory for **30 seconds** (`Shared/Security/SessionVersions.cs`), so a busy friend costs at most one tiny database read per half minute. The reset clears that memory, so on this server the old token is refused straight away. If the API ever runs as **more than one copy**, the other copies could accept the old token for up to those 30 seconds.

*The TV is not affected:* the display token names nobody, so no friend's reset ends it. It expires after 24 hours. Note the Host resetting **their own** code signs themselves out too.

**Codes** are never stored. `Participants.CodeHash` holds a salted PBKDF2 hash from ASP.NET Core's `PasswordHasher` (`Features/SignIn/CodeHasher.cs`).

**Brute-force protection:**

- A wrong code and an unknown tag get the same empty `401`, and take the same time (an unknown tag is checked against a decoy hash).
- **Lockout:** 5 wrong codes for one tag within 15 minutes lock that tag for **15 minutes** (`429` with `Retry-After`), even for the right code. Joining through the link and signing in with the tag count towards **the same lockout** for that person, so switching between them gives no extra guesses. Tags nobody has are counted the same way, so a lockout doesn't reveal which tags exist. Resetting someone's code lifts their lockout. The counts live in memory, so restarting the API clears them.
- **Rate limits** (ASP.NET Core rate limiting, per caller IP, one-minute windows): `POST /api/session` and `POST /api/invites/{token}/join` **10** a minute each, `GET /api/invites/{token}` **20** a minute. Over the limit is `429` with `Retry-After`.
- When this is hosted behind a proxy, switch on `ForwardedHeaders:Enabled` (see "Production settings"), or every caller shares the proxy's IP and the IP limits apply to everyone together.

The numbers live in `Features/SignIn/LockoutRules.cs` and `Shared/Security/RateLimitPolicies.cs`.

### The first Host

The guest list starts empty, and only the Host can invite, so on startup, **if nobody is the Host yet**, the API makes one from the `Host` settings, already Joined (`Features/Admin/HostBootstrap.cs`):

| Setting | Environment variable | What |
| --- | --- | --- |
| `Host:Tag` | `Host__Tag` | The Host's gamer tag (the tag rules above) |
| `Host:FullName` | `Host__FullName` | Their full name |
| `Host:Code` | `Host__Code` | Their 6-digit sign-in code. Only its hash is saved |

- In Development these are in `appsettings.Development.json`: tag **DevHost**, code **261226**. Test values for your own machine only.
- Once a Host exists, the settings are ignored (changing them later changes nothing). Change the code from Admin instead.
- Without the settings, the API logs a warning and starts anyway, with no Host. With wrong ones (a bad tag, a code that isn't 6 digits, a tag someone else has), it refuses to start and says which setting to fix. The code is never logged.

### Invites (Admin)

The Host's **Invites** tool:

- **Invite** (`POST /api/admin/invites`, multipart form with `tag`, `fullName` and an optional `photo` file) answers `201` with `{ participant, linkPath, code }`. The page shows the code **once**, with a Copy button: only its hash is stored, it isn't logged, and nobody can read it again. `GuestsChanged` goes out to everyone.
- **The list** (`GET /api/admin/invites`) shows everyone with their status and invite link (so it can be copied again), never codes.
- **Edit** (`PUT /api/admin/invites/{slug}`, the same form; leave `photo` out to keep the current one). The slug, code, link and sessions stay as they are.
- **New code** (`POST /api/admin/invites/{slug}/code`) answers `{ slug, code }`, once. The old code stops working, their sessions end, and their lockout is lifted.
- **New link** (`POST /api/admin/invites/{slug}/link`) answers `{ slug, linkPath }`. The old link 404s at once.
- **Take back** (`DELETE /api/admin/invites/{slug}`) only while they're still Invited. Someone who has joined may already be in the Secret Santa ring, on a podium, bringing a dish or hearting songs, so removing them is refused (409) rather than quietly breaking those; there's no "remove guest" yet.

### Friend locations

The Host places each friend on a map in Admin. The landing page is public, so **the public only ever sees a blurred spot**; the exact pin stays with the Host (`Features/FriendLocations/`).

**Stored** on `Participants` (migration `AddFriendLocations`; everyone already on the list starts unplaced): `HomeLat`, `HomeLng` (the exact pin, nullable) and `LivesAtHouse` (default false). The Host made at startup is unplaced too.

**The Host's routes** (Host only: 401 signed out, 403 for friends and the TV):

- `GET /api/admin/locations`: everyone, in invite order, as `{ slug, tag, fullName, photoUrl, color, status, livesAtHouse, exactLat, exactLng, location }`. `exactLat`/`exactLng` are the pin (null if not placed); `location` is the public blurred spot, so Admin can preview it.
- `PUT /api/admin/participants/{slug}/location` with **exactly one** of:
  - `{ "lat": 10.3431, "lng": 123.9127 }`: drop the pin (and they no longer live at the House);
  - `{ "livesAtHouse": true }`: they live at the TCZ House (any pin is removed);
  - `{ "clear": true }`: not placed at all.

  Answers `200` with the same row as the list. Anything else (an empty body, half a pin, `false`, two shapes at once) is `400`; a pin outside the **Metro Cebu box** (latitude 10.20 to 10.45, longitude 123.80 to 124.05, edges included) is `400` with a message saying so; an unknown slug is `404`. Every change sends `GuestsChanged { slug }`, never a coordinate.

**The privacy rule.** The exact pin appears **only** in those two Host routes. The guest list, a person by slug, the leaderboard (TV too), a session's `viewer` and every live-update message carry the blurred `location` or nothing. The pin isn't logged (EF Core doesn't log parameter values, and nothing else logs it); the tests check the answers, the hub message and the logs for the exact numbers.

**The blur** (`LocationBlur.cs`):

- HMAC-SHA256 of the person's **slug**, keyed with **`Locations:BlurSecret`**, gives a distance and a direction. The distance is 260 to 440 m (inside the promised **250 to 450 m**, so rounding can't push it out) and the direction is anywhere round the compass.
- It's **fixed per person**: the same slug, pin and secret always give the same spot, so asking again and again can't average the blur away. Without the secret it can't be undone. A new secret moves everyone to a new spot.
- The result is **rounded to 4 decimals** (about 11 m).
- It stays **on land**: if the spot is in the sea (a coarse hand-drawn outline of the mainland coast and Mactan, `MetroCebuLand.cs`), the next of **8** evenly spaced directions is tried. A pin with sea all round it (dropped in the channel, say) gets the nearest neighbourhood middle at least 250 m away instead.

**The area** (`CebuAreas.cs`): the name of the nearest of **43** well-known Metro Cebu neighbourhoods and barangays (Lahug, Banilad, IT Park / Apas, SRP, Mandaue City Centre, Lapu-Lapu / Pusok, Cordova, Liloan, ...), measured from the **blurred** spot, never the pin. The middle points come from general knowledge and are approximate; the names are public anyway. The web app shows it as "around Banilad".

**The setting.** `Locations:BlurSecret`, at least 32 characters. The API **refuses to start** without it, in every environment (set `Locations__BlurSecret` in production). Development has a dev-only value in `appsettings.Development.json`, and the tests use their own.

### The TV (Party Mode display session)

On Admin, **Open Party Mode on this screen** calls `POST /api/admin/display-session`. That returns a **24-hour** token with `role: display` and no slug. The browser then forgets the Host's own sign-in, keeps the display token, and opens `/party`. A display session:

- reads only the routes marked "TV" in the table, plus the public ones (403 on everything else, Admin included);
- has nobody signed in, so the personal pages send it to `/join`, and it gets no Demo menu;
- ends after 24 hours (a 401 sends that browser to `/join`), or when someone signs in on it.

Endpoints opt in with `Options(route => route.WithMetadata(new ShownOnPartyScreen()))`. The rule is in `Shared/Security/PartyScreenAccess.cs`, and Program.cs applies the `SignedIn` policy to every signed-in route.

### Live updates (SignalR)

Open pages stay connected to one SignalR hub at **`/hubs/party`** and hear when something changes, so nobody has to reload. It's one-way: the server talks, browsers listen.

**Connecting.** The hub takes the same session token as the API, from a friend or the TV (it's marked `ShownOnPartyScreen`); anyone else gets 401. Browsers can't put an `Authorization` header on a WebSocket, so the token may also come as `?access_token=...`, **on the hub's address only** (`JwtBearerEvents.OnMessageReceived` in `Shared/Security/SecurityServiceExtensions.cs`). A connection closes when its token expires (`CloseOnAuthenticationExpiration`).

**Groups.** Each connection joins groups when it connects (`Features/LiveUpdates/PartyHubGroups.cs`): **everyone** (all connections), **friends** (tokens with a slug) and **display** (the TV; nothing is sent only to it yet).

**Messages** (`Features/LiveUpdates/PartyHubEvents.cs`). They carry an id or public data only. For anything protected, the page reads it again through the normal routes, which only answer what that person may see.

| Message | Payload | Who hears it | Sent after |
| --- | --- | --- | --- |
| `ResultRecorded` | `{ gameSlug }` (the event's slug) | everyone (TV too) | a podium recorded, replaced or removed (typed in, by a bracket's final, or an event removed) |
| `AnnouncementPosted` | the announcement, as `GET /api/announcements` shows it | everyone (TV too) | `POST /api/admin/announcements` |
| `SecretSantaChanged` | nothing (never the pairs) | friends | the draw (by the Host or automatic), the automatic reveal, the state and the draw date |
| `PotluckChanged` | `{ slotId }` | friends | any seat opened, claimed, changed, released, edited or removed |
| `ProgramChanged` | `{ slug }` (null after a reorder) | everyone (TV too) | an event added, edited, removed or reordered, a bracket's entrants or a match |
| `PartyChanged` | nothing | everyone (TV too) | the party dates or the draw date (re-read `/api/party` and `/api/events`) |
| `TabChanged` | nothing (never an amount) | friends | every potluck change but opening a seat, a tank or agreement, a paid mark, the lock |
| `ActivityIdeasChanged` | none | friends | an idea suggested, hearted, un-hearted or removed |
| `SongsChanged` | `{ songId }` | friends | a request, a heart, a heart taken back, "played" |
| `GuestsChanged` | `{ slug }` (never a code or link) | everyone (TV too) | an invite created, edited or taken back, someone joining for the first time, someone changing their colour, and the Host changing someone's location (never with coordinates) |

Wishlists, codes, invite links and display sessions are never broadcast. Note the hub needs a session, so the public guest list page (nobody signed in) doesn't hear `GuestsChanged`; a signed-in page does.

**How endpoints send them.** After a successful save, an endpoint calls one line on `PartyBroadcaster` (e.g. `live.PotluckChangedAsync(slotId, ...)`), a thin wrapper over SignalR's `IHubContext` that decides the audience and the payload. It's sent with `CancellationToken.None`: the change is saved, so the others should hear about it even if the caller hung up.

**The web app** (`web/src/lib/features/live/`) connects only in API mode, once this browser has a session (a friend or the TV), with `@microsoft/signalr`. It reconnects by itself (straight away, then 2, 4, 8, 16, then every 30 seconds), follows sign-in, sign-out and the TV hand-over, and on a 401 forgets the session and goes to `/join`. Each message fires the hook the pages already listen to (`onResultsChanged`, `onPosted`, `onStateChanged`, plus `onSlotsChanged` and `onQueueChanged` for the potluck and song pages), so the pages read their data again. After a dropped connection comes back, every page reads again once, in case it missed something. CORS allows the two extra headers SignalR sends (`X-Requested-With`, `X-SignalR-User-Agent`); no cookies are used, so credentials stay off.

Good to know: a token in a query string can end up in a proxy's access log. When hosting, keep request logging for `/hubs/party` off, or strip the query.

### Party dates

The party's start and end are stored in the `PartyDetails` row (seeded from `Features/Party/PartyNight.cs`, which is now only the seed's source). The Host moves them with `PUT /api/admin/party/dates` `{ startsAt, endsAt }` (UTC):

- The end must be after the start (400 "The party has to end after it starts.") and the party at most 24 hours long (400 "Keep the party under 24 hours.").
- Events are stored as minutes after the start, so **the whole program moves with the start**. The gifts-due, exchange and awards times move by the same amount.
- Shortening the party so an event would start at or after the new end is refused: 409 `"<title>" would start after the party ends. Move it earlier first.`
- Answers the party details (as `GET /api/party`); everyone hears `PartyChanged`.
- `GET /api/party`'s `exchangeAt` is the Gift exchange event's start; `secretSantaDrawOn` is the draw date, and `wishlistLocksOn` is the same moment (kept for the current web app).

### Events

Events replaced the games and the schedule (`Features/Events/`). An event: `slug` (made from the title when created, never changes; "order" is never used), `title`, `type` (`Meal`, `Game`, `Tournament`, `GiftExchange`, `Toast`, `FreeTime`), `startsAt`/`endsAt` (real UTC times) with `startOffsetMinutes` (how it's stored: minutes after the party start) and `durationMinutes`, `where`, `hostSlug` (a joined guest), `agenda`, `rules`, `format` (`Solo`, `Pairs`, `Teams`, `Everyone`), `teams` (`[{ name, memberSlugs }]`, Teams format only), `scoring` (`None`, `Podium` = 5/3/1 typed in by the Host, `Tournament` = a bracket), `whatToBring`, `sortOrder`, `results` and `bracket`.

- **Order:** by start time, then `sortOrder` (it decides between events starting at the same minute). `PUT /api/admin/events/order` sets it from a full list of slugs.
- **Writes** take one form for create and replace (`POST /api/admin/events`, `PUT /api/admin/events/{slug}`): `title` and `type` and `startsAt` are needed; left-out `format`, `scoring` and `durationMinutes` get the type's defaults (Meal: Everyone/None/60; Game: Solo/Podium/30; Tournament: Solo/Tournament/60; GiftExchange: Everyone/None/45; Toast: Everyone/None/15; FreeTime: Everyone/None/30). Checked (400): it starts during the party; teams only with the Teams format, different names, nobody twice, everyone joined; the host has joined; a tournament is Solo. No overlap check.
- **Results:** Podium events take `PUT .../results` (as before), `DELETE .../results` clears it. Turning scoring off while there's a result is 409; a tournament's podium comes only from its bracket (409 on the results routes).
- **Brackets** (single elimination, `Features/Brackets/SingleEliminationBracket.cs`): the Host sets the entrants (2 to 64 joined people); the server shuffles them into a stored random seed order and fills up to a power of 2 with byes for the top seeds (1 v 8, 4 v 5, 2 v 7, 3 v 6), so two byes never meet. The Host records each match's winner (`r1m2` = round 1, match 2); byes go through by themselves. Changing or undoing (`winnerSlug: null`) a winner clears every later match on its path. When the final is decided the podium is written to the event's results: **champion 1st, finalist 2nd, and both semi-final losers share 3rd** (no 3rd-place match; a semi-final that was a bye has no loser). Undoing the final removes it. Setting the entrants again starts a fresh bracket.
- Everyone hears `ProgramChanged`, plus `ResultRecorded` when a podium changes.

### Potluck and The Tab

**Seats** (`Features/Potluck/`): `{ id, category, label, price, openedBySlug, claimedBySlug, waived }`. Categories: `Mains`, `Sides`, `Desserts`, `Drinks`, `Ice & Utilities`. Prices are whole pesos, 0 to 1,000,000. Any friend opens a seat; one person claims it (an atomic update: 409 if someone got there first), optionally with the real price and/or waived (they cover it themselves, so it isn't on the tab). Only the claimer changes or releases their claim. The opener (while unclaimed) or the Host removes a seat; the Host edits any seat's category, label and price.

**The Tab** (`Features/Tab/TabCalculator.cs`), whole pesos:

- **Total** = the prices of seats that are claimed and not waived. **Members** = the joined friends. **Fair share** = total ÷ members, rounded up.
- **Tanks:** a member may pay a set amount, at least the current fair share and at most the total (400 otherwise). Tankers pay their tank; the rest is split evenly among the others. If tanks add up to more than the total (it shrank later), they are **scaled down in proportion** to add up exactly, and the others pay 0. A tank that has fallen below a grown fair share is set aside (`tankActive: false`): that member splits evenly until they set a new tank.
- **Rounding:** leftover pesos go one each to the first members in slug order, so shares add up to exactly the total.
- **Net** = share − fronted (what they spent on seats they claimed and didn't waive). Positive: they pay the Host's pot; negative: they get paid back. The nets add up to 0.
- **Status:** `Pending`, `Agreed` (the friend's `PUT /api/tab/me`; the net they agreed to is stored, and `agreementStale` says if it has changed since) or `Paid` (the Host's `PUT /api/admin/tab/{slug}`).
- **The lock** (`PUT /api/admin/tab/lock`): while locked, claims, waivers, prices of claimed seats, releasing or removing claimed seats and tank changes are 409 ("The tab is locked while the Host collects, ..."). Opening seats, agreeing and paid marks still work.
- `GET /api/tab` is for signed-in friends only (401 public, 403 the TV). `TabChanged` carries no amounts.

Example: seats Lechon ₱6,000 (Bea) and Ice ₱400 (Dex) on the tab, five friends, Sam tanks ₱2,000. Total ₱6,400, fair share ₱1,280. Sam pays 2,000; the other ₱4,400 splits ₱1,100 × 4. Nets: Bea 1,100 − 6,000 = −4,900 (gets back), Dex 1,100 − 400 = 700, the other two 1,100, Sam 2,000; they add up to 0.

### Secret Santa schedule

- The Host sets the **draw date** (`PUT /api/admin/secret-santa/draw-date` `{ drawAt }`, no later than the party start, else 400). It replaced the separate wishlist-lock date.
- Before it: `NotDrawn`, wishlists editable. **At it**, a background job (`SecretSantaScheduler`, every 30 seconds; `SecretSanta:CheckEverySeconds`, 0 switches it off) draws the names among the joined friends, sets `Drawn` (wishlists lock) and sends `SecretSantaChanged`. With fewer than 3 joined it keeps trying, and the state shows `drawBlockedReason`.
- When the **Gift exchange event starts**, it sets `Revealed`.
- Each step happens once per draw date / exchange start (remembered in `PartyDetails.AutoDrawHandledFor` / `AutoRevealHandledFor`), so restarts never redraw and the job never fights the Host: if the Host hides the ring again, it stays hidden. A new draw date or a moved exchange arms that step again.
- The Host can still "draw now" (`POST /api/admin/secret-santa/draw`, also locks wishlists) and redraw to take in late joiners (refused once Revealed), and set the state by hand.

### Swapping matches

Two friends can trade who they're buying for, while the state is `Drawn`. One asks, the other accepts, and the server tries the swap first (`SantaSwapRules`): afterwards **nobody may buy for themselves and no two people may buy for each other**. In a single ring that rules out the two people on either side of you, so it takes at least 6 people for any swap to work.

A sender is never told that a swap couldn't work, because the reason would point at their Secret Santa. The request goes out anyway, the person asked sees that it can't be accepted, and a "no" looks the same either way. A redraw clears all requests.


### Staying anonymous

A song request or activity idea can be sent with `isAnonymous: true`. Then its author's slug is `null` for everyone, the Host included; only the author's own answers say `isMine`. Hearts are counted but never named, because the author's heart is always the first one. The author is still stored in the database, so they can remove their own idea.

### Production settings

> **⚠ Never reuse the values in `appsettings.Development.json` or `compose.yaml` anywhere real.** They're committed on
> purpose, because they're only for your own machine: the database password `tcz-local-dev`, the `dev-only-...`
> signing key and blur secret, and the DevHost code `261226` are public to anyone who can read this repository.
> Production gets fresh random values (Render makes the two secrets itself; see `../DEPLOY.md`).

Hosting on Render with Supabase is written up step by step in [`../DEPLOY.md`](../DEPLOY.md) (with `../render.yaml` and `../Dockerfile`). Hosted, it's **one service**: the API also serves the built web app from its own address (see "Serving the web app" below), so there's no separate site and no CORS to set.

Nothing secret lives in `appsettings.json`. On the host, set these as environment variables or secrets (a double underscore `__` stands for a `:` in the setting name):

| Variable | What |
| --- | --- |
| `Auth__JwtSigningKey` | A random secret of at least 32 characters that signs session tokens. The API won't start without it. The key in `appsettings.Development.json` is for local development only. |
| `Locations__BlurSecret` | A random secret of at least 32 characters that decides everyone's blurred map spot. The API won't start without it. Keep it as secret as the signing key: with it, the blur could be undone. The one in `appsettings.Development.json` is for local development only. |
| `ConnectionStrings__Party` | The PostgreSQL connection string, e.g. `Host=...;Port=5432;Database=thechristmaszone;Username=...;Password=...` |
| `Cors__WebAppOrigins__0` (`__1`, ...) | Optional. Only for a web app on **another** address (local development sets `http://localhost:5186` and `5187` in `appsettings.Development.json`). The hosted site is served by the API itself, so it needs none. |
| `WebApp__Folder` | Where the built web app is (default `wwwroot` next to the API; the image sets `/app/wwwroot`). Served only when the folder exists. |
| `ForwardedHeaders__Enabled` | `true` when the API sits behind a hosting proxy, so the rate limits see real caller IPs (from `X-Forwarded-For`). Off by default, because without a proxy anyone could fake that header. |
| `ForwardedHeaders__KnownProxies__0` / `ForwardedHeaders__KnownNetworks__0` | The proxy's IP (`10.0.0.5`) or network (`10.0.0.0/8`) to trust. With neither, only a proxy on the same machine is trusted. |
| `ForwardedHeaders__TrustAnyProxy` | `true` to trust the header from anywhere. Only where the API can't be reached except through the proxy. |
| `ForwardedHeaders__ForwardedForHeaderName` | The header that names the caller (default `X-Forwarded-For`). On Render: `CF-Connecting-IP` (see `../DEPLOY.md`, "Real caller IPs"). |
| `PORT` | Set by the host (Render: 10000). When it's there the API listens on `http://0.0.0.0:<PORT>`; without it, as before (`launchSettings.json` locally, 8080 in the container). |
| `Host__Tag`, `Host__FullName`, `Host__Code` | The first Host (see "The first Host"). Without them the API starts with no Host and logs a warning. |
| `SecretSanta__CheckEverySeconds` | How often the automatic Secret Santa checks (default 30; 0 switches it off). |
| `Database__MigrateOnStartup` | `true` to apply migrations (and the seed) when the API starts. Otherwise run `dotnet ef database update` yourself. |

The first Host comes from `Host__Tag`, `Host__FullName` and `Host__Code` (see "The first Host"). Set them before the first start; once the Host exists they're ignored, so they can be removed. Never reuse the Development values.

**`GET /health`** answers `200` with the text `Healthy` to anyone, once the API has started (migrations run before it starts listening). It says nothing about the database. The host's health check, an uptime monitor, and a web build against an API elsewhere (`web/scripts/wakeApi.ts`) use it.

**The container.** `docker build -t tcz .` in the **repository root** builds the image (`../Dockerfile`): Node builds the web app with `VITE_API_URL=/`, the .NET 10 SDK publishes the API, and the small chiseled ASP.NET runtime runs both as a non-root user, with the site in `/app/wwwroot`. It listens on 8080, or on `PORT` when that's set.

### Serving the web app

When `WebApp:Folder` exists (in the container), the API serves the built SvelteKit site from the same address (`Shared/WebApp/`, wired in Program.cs by `UseWebApp()` right after the forwarded headers, before CORS, sign-in and the rate limits). Without the folder (your own machine) nothing changes.

- `/api`, `/hubs` and `/health` are always the API's: they never fall back to a page, so an unknown `/api/...` stays a 404.
- A file that exists is served; `/x` is served `x/index.html` (clean URLs, `/` is `index.html`); a missing file under `/_app/` is a 404.
- Any other GET gets the app shell, `200.html` (read once and kept in memory). For `/participants/{slug}` the API first puts that person's `<title>`, `og:*` and `twitter:*` tags into its head (`PlayerCardMetaReader`, worded like the web app's `playerCardMeta.ts`, HTML-escaped); an unknown slug gets the party's name and tagline. If the database can't answer, the plain shell goes out.
- `/_app/immutable/*` is cached for a year (`immutable`); pages and everything else are `no-cache`.

To try it locally: `npm run build` in `web/` with `VITE_API_URL=/`, then run the API with `WebApp__Folder` pointing at `web/build` (or copy the build to `TheChristmasZone.Api/wwwroot`, which Git ignores) and open http://localhost:5300.

## 4. Point the web app at the API

The web app chooses its data source from the `VITE_API_URL` environment variable:

- **Not set:** in-memory mock data, the same as before. `npm run build` works with no API running. The demo has twelve friends who are in and two who are invited (no photos), a demo invite at `/invite/demo-kai`, and any demo tag with any six digits signs in. Admin's Invites tool works too, but only in that browser's memory, and it hands out made-up codes.
- **Set:** everything comes from the API and every change is saved there: sign-in, the party data, Secret Santa, wishlists, awards, potluck, songs and the Admin tools.
- **Set to `/`:** the same, with the API at the page's own address (`/api/...`, `/hubs/party`). That's how the Docker image builds the hosted site. The build doesn't wait for an API: the public pages are prerendered as the neutral shell (no people), and the API adds player card previews when it serves them.

With the API running, in PowerShell:

```powershell
cd web
$env:VITE_API_URL = "http://localhost:5300"
npm run dev
```

(bash: `VITE_API_URL=http://localhost:5300 npm run dev`)

If you run `npm run build` with the variable set, the prerendered public pages (landing, guest list, player cards) are built from the API's data. The build first asks the API's `/health` (retrying for up to about two minutes, which also wakes a sleeping host). If it never answers, the build doesn't fail: the pages are built as a neutral shell with no people and no program (never the demo friends), and the browser reads the real data when a page opens (see `web/src/lib/app/prerender/`). Without the variable, they're built from the seed files. Either way, in API mode the guest list and crew are read again in the browser, and a player card for someone invited after the build still loads (the API serves the app shell).

Good to know in API mode:

- Every write shows the server's result: the page reloads from the API afterwards, and the leaderboard redraws after a result is recorded. If the API refuses (validation, 403, 409), its message shows as a toast and the form keeps what you typed.
- Other people's changes show up live (results, the leaderboard, news, Secret Santa, potluck, songs): see "Live updates" above. Wishlists still show what was there when you opened the page.
- The leaderboard's "Last updated" is the newest recorded result. Seeded results are stamped no later than when they were seeded (they'd otherwise sit on the future party night and outrank every real result); a migration fixed databases seeded before that.
- **Joining and signing in.** A friend's invite link opens `/invite/{token}` (a browser-only page, never prerendered): it calls `GET /api/invites/{token}` to say "Hello, [Tag]" (with their photo), shows the party details (date, venue, dress code, what to bring, countdown), and sends the 6-digit code to `POST /api/invites/{token}/join`. The right code switches their light on ("You're officially in") and keeps the session. A wrong code, a lockout (the wait comes from `Retry-After`) and a dead link (404) are each explained on the page. Later, `/join` is the sign-in page: gamer tag + the same code, sent to `POST /api/session`, with the same messages. The old `/join/{token}` PIN page is gone.
- **The Host** is whoever the session's `isHost` says (kept with the token in `tcz.session`); Admin shows only for them. Admin's **Invites** tool creates invites (tag, full name, photo with preview; checked in the browser first, then by the API, with its messages shown under the right field), shows the code and full link **once** with Copy buttons and a ready-to-paste message, and lists everyone with edit, new code, new link and take back (while still invited).
- **The guest list and the crew** show the officially-in normally and the invited in a separate, dimmed section. The prerendered pages are read again in the browser, so new joiners appear without a rebuild, and `GuestsChanged` refreshes the guest list, the crew, Admin's list and the TV's avatar wall live (only when the browser has a session, since the hub needs one). An invited person's player card shows a "not in yet" light instead of a card.
- **Photos** come from `photoUrl`, which the web app prefixes with `VITE_API_URL` (nothing to prefix with `/`). People without one show as their light.
- The demo tools that skip the code ("Demo: pick who you are" on /join, "Switch who you are", "any six digits work") are hidden, and so are the ones that would change real data: the Secret Santa state in the Demo menu and on the Santa page, and "Simulate new announcement" (Demo menu and TV). Only the clock presets are left, and they change only that screen's clock. Everything is still there on the mock data.
- The awards and the wishlist lock follow the **server's** clock: the demo clock can't unseal the winners or reopen a locked wishlist.
- The session token is kept in the browser's localStorage (`tcz.session`, which also records whether it's a friend or the TV). When the API answers 401 (expired, refused, or the Host gave you a new code), the app forgets you and sends you to `/join` to sign in with your tag and code.
- Party Mode (`/party`, the TV): use **Open Party Mode on this screen** on Admin (see "The TV" above). A friend's own session can open `/party` too.
- In dev, SvelteKit logs a `window_fetch_in_load` warning. That's expected: the services use the browser's `fetch` so the pages didn't have to change.

## 5. Run the tests

```sh
dotnet test
```

Docker must be running. The integration tests use **Testcontainers**: they start a fresh PostgreSQL container, run the real API against it (migrations and seed included), call it over HTTP, then throw the container away. They don't touch your `tcz-postgres` data. The API makes the Host (Andi) from test Host settings, then the tests add the made-up test party on top (`TestData/TestParty.cs`: twelve joined friends, one invited, six test games with results, a priced potluck table, news, a draw and so on; Mika and Bea have home pins and Toni and Tala live at the House, `TestData/TestLocations.cs`). The tests use their own signing key, blur secret and test code (`Infrastructure/PartyApiFactory.cs`), and give every test client its own fake IP so the rate limits don't leak between tests. The tests that change data run in their own collection (`WritesCollection`), with a second container, so the read-only tests always see the untouched test party. The automatic Secret Santa is off in the test APIs; its test starts the background job itself for its own duration.

If the tests fail at startup with `Could not find resource 'DockerContainer'`, Testcontainers' cleanup container (Ryuk) couldn't start on this machine. Run them with it switched off; each test run still removes its own container:

```powershell
$env:TESTCONTAINERS_RYUK_DISABLED = "true"; dotnet test
```

The web app's tests (including the HTTP services, with a fake `fetch`) run from `web/` with `npx vitest run`.
