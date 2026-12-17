# Christmas Party Site: Ideas & Decisions

**Status:** Frontend built in SvelteKit (`web/`) on mock data, no backend yet (2026-11-22; replaced the first Blazor WASM prototype). Product context in `PRODUCT.md`, design system in `DESIGN.md`, original creative brief in `VISION.md`.

**What it is:** one private website that's the single source of truth for our friend group's Christmas party: schedule, games and winners, Secret Santa, questions and instructions.

**Why build it (not use existing tools):** guest/RSVP apps and Secret Santa sites (Elfster, DrawNames) each cover one piece. None gives a shared page guests look at on the night that also runs the event.

## Decisions (agreed 2026-11-21)

| Topic | Decision | Why |
|---|---|---|
| Structure | Vertical slices: one API project by feature + Blazor WASM + tests | Clean Architecture + DDD is overkill for a one-party site |
| Stack | .NET 10, FastEndpoints, EF Core + Postgres, MudBlazor | Default stack otherwise unchanged |
| Login | Admin password for me; each friend gets a personal link + PIN | Secret Santa needs per-person secrecy without email/password friction |
| Hosting | Free cloud tiers (static host for WASM, free API host, free Postgres) | Friends need it before the party too (wishlists, instructions). Re-check free-tier limits at build time |
| Live updates | SignalR for winners, scores, announcements | Nice on a TV during the party |

## Feature ideas

| Idea | Status | Take |
|---|---|---|
| Event info: date, venue, dress code, instructions, FAQ | v1 | Core of "source of truth". Cheap to build |
| Participant showcase: names, photos, short bio | v1 | Fun, and the participant list is needed for Secret Santa anyway |
| Games / program list with winners | v1 | Main reason for the site. Admin records winners |
| Leaderboard (points across games) | v1-ish | Only worth it if games award points; decide the scoring rule first |
| Secret Santa: draw, exclusions, wishlist, see only your match | v1 | Hardest part (secrecy + a fair draw). Must be done well before the party so people can shop |
| Questions / Q&A | Undecided | Need to define it: an FAQ the admin writes (easy) or friends posting questions (more work)? |
| Live announcements on phones/TV | v1 (SignalR) | Pairs with leaderboard |

## Backend plan (agreed 2026-11-25)
- **Structure:** one ASP.NET Core (.NET 10) API project in `api/`, organised as vertical slices (`Features/<Feature>/`). FastEndpoints endpoints talk to EF Core (PostgreSQL) directly; MediatR is skipped because FastEndpoints already gives one class per route. Real logic (scoring, Santa pairing) lives in small domain classes with unit tests. (Take: right-sized for 12 people. Clean Architecture would be four projects of ceremony for a one-night site.)
- **Stages:** 1) read-only party data, 2) link + PIN sign-in and Host-only admin, 3) writes (Secret Santa, wishlists, potluck, songs, announcements), 4) SignalR live updates. Each stage ships with xUnit tests (Testcontainers for Postgres).
- **Frontend:** the SvelteKit app swaps its in-memory services for HTTP ones in `web/src/lib/app/services.ts`.
- **Status (2026-11-25):** all four stages built and tested (281 .NET tests, 307 web tests). Not hosted yet. Before hosting: the signing-key secret, the connection string, CORS origins, forwarded headers, the first Host PIN, and keeping `/hubs/party` query strings out of proxy logs. See `api/README.md`.

## Invites and profiles (agreed 2026-12-06)
- **Admin creates invites** by filling in **Tag** (gamer tag, unique), **Full Name** and **PFP**. Each invite gets a random **6-digit code** and a personal link. (Take: good call. Three fields is the right size for a friends-only party, and 6 digits (1,000,000 combinations) plus lockout is far stronger than the old 4-digit PIN.)
- **Invite page:** "Hello, [Tag]. You're invited to TheChristmasZone. Please enter your invite code to join:", plus the key party details. Entering the code = officially in.
- **Signing back in later:** tag + 6-digit code on a login page (not the link). The code works every time, with lockout after wrong guesses, and the Host can reset it. (Take: easy for friends. The risk is someone who knows a tag guessing codes, which the per-tag lockout and per-IP rate limit cover.)
- **Profiles start empty.** The 12 mock people are removed from the real database. Profiles are just Tag, Full Name and PFP; nickname, role, bio and fun fact are dropped. The Host is a hidden flag, not a role. The DJ role goes too, so only the Host marks songs played.
- **Guest list:** "officially in" friends are shown normally, and invited-but-not-joined people appear in a separate greyed-out section.
- **Photos** are stored in Postgres, shrunk server-side to a small square.
- **First Host login:** the Host account is created from server settings on first start, since the database starts empty.

## Frontend libraries considered (2026-12-07)
| Library | Decision | Take |
|---|---|---|
| GSAP | **Adopt**, for the landing arrival timeline only | One choreographed sequence: SplitText title reveal → city build → House leader line → crew list. Free for commercial use since Apr 2025 (the site charges nothing). Svelte transitions still handle everything else. |
| Tweakpane | Not now | The most useful as a dev-only art-direction panel for the 3D city; easy to add later behind `?tweak` with zero visitor cost. |
| Threlte | Skip | The city's custom instancing and GPU timing need plain Three.js; nothing else on the site is 3D. |
| Theatre.js | Skip | The last public release was Aug 2023, development moved private, and the studio is AGPL; GSAP covers the choreography. |
| Lenis | Skip | Hijacking native scroll hurts phones and reduced-motion users; the city's scroll tilt is done natively. |
| lil-gui | Skip | Redundant with Tweakpane. |

## City rebuild and personal colours (agreed 2026-12-07)
- **City = real Cebu (prototype option 2) + the real Busay photo (option 4).** MapLibre GL draws the real geography (coast, channel, roads, terrain, OSM buildings) in a night style, with a Three.js layer on top that keeps rising towers, windows switching on and friends' towers. The CC BY-SA 4.0 photo "WikiNights Cebu – Tops Lookout (001)" by Bjeweld is the instant poster and the phone/low-power fallback. (Take: the real place is the strongest story, but OSM has few building footprints in Cebu, so it needs fill buildings placed along real roads to read as a city, plus lazy loading for the 5–9 MB of tiles. It depends on OpenFreeMap, which has no uptime guarantee, so keep the photo fallback for when tiles fail.)
- **Everyone glows their own colour.** Each person has a colour that they set themselves (the Host can set it too), shown as a glow around their avatar and on their tower in the city. (Take: a great personal touch for a friend group. Guardrails: very dark colours are brightened so they glow on black; amber stops meaning "yours" on avatars.)

## Friend locations and fly-to (agreed 2026-12-07)
- **Clicking a friend's light** flies the camera close, slowly circles their glow, and slides their card in at the side. On phones (the photo) it zooms and pans to their pin. Drag-to-turn is not coming back.
- **The Host assigns locations** on a flat top-down map in Admin. Anyone not placed keeps an automatic spot.
- **The TCZ House is a special case:** a "lives at the TCZ House" flag (2 people today). Their light is the House; clicking them or the House flies to it and shows its residents. No map lookup for the House is needed.
- **Privacy:** the Host drops the exact pin, but the public site only ever shows it blurred about 400 m (a fixed, secret per-person offset) with a neighbourhood name ("around Banilad"). The exact pin is visible only in Admin. (Take: right call. The landing page is public, and exact pins would publish where friends live.)

## Events, potluck prices, The Tab, dates (agreed 2026-12-07)
- **Events replace "games".** An event is a block of the night with an agenda, which could be a game. Fields: title; type (Meal, Game, Tournament, Gift exchange, Toast, Free time); start (stored relative to party start) and duration; where (optional); host/MC (a guest); agenda; rules (games); format (solo, pairs, teams, everyone); teams; scoring (none, podium 5/3/1, or tournament with a single-elimination bracket the Host advances); what to bring; results. The Host can add, edit, remove and reorder. First examples: Meal, a TikTok-based game, Truth or Dare, Tekken Tournament, Secret Santa gift exchange. (Take: types keep the admin form short, because each type shows only the fields that apply. Brackets are the most work but make Tekken feel real.)
- **Potluck:** anyone can open a seat in any category; Ice becomes **Ice & Utilities**. Every seat has a price, and a claimer can **Waive** it (they cover it, so it's left out of the total).
- **The Tab** (the shared bill): the total of claimed, non-waived seat prices, split evenly among everyone who's joined. **Tank** = choose to pay a set amount (at least your fair share), and the rest splits among the others. **Net it out:** your number is your share minus what you already spent on non-waived dishes; positive means you pay the Host's pot, negative means the Host pays you back. Friends mark **Agreed**, and the Host marks **Paid**. (Take: netting gives everyone one honest number. Agreements should be flagged if the total changes afterwards, and the Host should be able to lock the tab before collecting.)
- **Dates the Host controls:** the party's date, start and end (the countdown and the whole program follow), and the **Secret Santa draw date**. Before it, everyone writes wishlists; at that moment the server draws automatically among the joined people and wishlists lock. The gift ring is revealed when the Gift exchange event starts.

## Swapping Secret Santa matches (built 2026-12-17)
- **Two friends can trade who they buy for:** one asks, the other accepts. It only works if nobody ends up with themselves and no two people end up with each other. (Take: good for people stuck on a match. The catch is secrecy, so the sender is never told that a swap can't work, only that it didn't happen. Each swap does tell two more people who has whom, and it needs at least 6 people in the draw.)

## Activity pool (built 2026-12-17)
- **Friends suggest what to do at the party:** a name, a kind (Game, Event or Something else) and optional details, on its own page. Others heart the ones they like; the author or the Host can remove one. (Take: hearts make it useful, because the Host sees what people would really join instead of a long wish list. It stays separate from the program on purpose: the Host still adds the real event by hand. A "put it on the program" button is worth adding only if that gets annoying.)

## Anonymous songs and ideas (built 2026-12-17)
- **Friends can stay anonymous** when they ask for a song or suggest an activity. (Take: gets the shy and the silly ideas out. It's hidden from the Host too, otherwise the word means nothing; the Host can still remove an idea, and the database keeps the author in case something really needs sorting out.)

## Confirmed facts
- **Date:** Saturday, Dec 26, 2026, 7:00 PM PHT. End time "we'll see" (midnight to ~3 AM); the site treats the party as live until 3 AM. Change it in `web/src/lib/features/party/partyNight.ts`; everything else follows.
- **Venue:** The TCZ House @ Plaza Housing, Busay (Cebu City).
- **Secret Santa** opens Dec 1.
- **Public audience:** friends of friends see the landing page when we share it; they can't ask to join.
- **Real content:** the mock people get swapped for the real friends' names and photos, plus a real group photo for the hero. (Take: this is the single biggest upgrade for the "flex" feel. Get everyone's OK before their face goes on a public page.)

## Open questions
- Secret Santa budget (₱1,000 is a placeholder) and wishlist lock date (Dec 9 placeholder).
- Arrival / parking / commute details for the venue.
