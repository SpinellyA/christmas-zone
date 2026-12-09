# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **The 12 friends of TCZ** (primary). They use the site on their phones before the party to check the date, venue, their Secret Santa match and the program, and during the party to follow games, winners and announcements. One of them is the Host, who runs the night through the Admin page.
- **Friends of friends** (secondary, public pages only). The friends share the landing page link on socials and in other chats to show they're in the party ("heyy I'm in this Christmas party"). These visitors look but don't join, and there's no way for them to ask in.
- **A TV in the room** during the party, showing Party Mode (`/party`) to everyone at once.

## Product Purpose

TheChristmasZone is the single source of truth for one Christmas party held by a friend group called TCZ. It holds everything about the night in one place: countdown, guest list, program and games, winners and leaderboard, Secret Santa, venue and instructions. Success means the friends use it instead of scrolling the group chat, and they're proud enough of the landing page to share it.

## Positioning

Party tools like RSVP apps and Secret Santa sites (Elfster, DrawNames) each cover one piece and are private tools for the host. This site is both the event hub the group runs the night from and a public page the guests show off.

## Operating Context

- **The party:** TheChristmasZone 2026. Saturday, Dec 26, 2026, from 7:00 PM PHT until late (somewhere between midnight and 3 AM). At The TCZ House, Plaza Housing, Busay, Cebu City.
- **Before the party:** the Secret Santa draw opens on Dec 1. Friends check their match, fill in wishlists, sign up for the potluck and request songs.
- **During the party:** a phone in hand for games, scores and announcements, plus the TV view in the room.
- **Signing in:** each friend gets a personal link plus a PIN. There are no accounts or passwords.

## Capabilities and Constraints

- **Public pages:** the landing page (`/`), the guest list and player cards (`/participants`, `/participants/{slug}`), the join flow, and the TV view.
- **Private pages (PIN):** Secret Santa (each friend sees only their own match), the program and game rules, the leaderboard, location details, info and FAQ, announcements, potluck, awards, song requests, the gallery, and Admin (Host only).
- **Current state:** a frontend-only SvelteKit app (Svelte 5, TypeScript, Vitest) in `web/`, on mock data. The public pages are prerendered to static HTML so shared links get real previews. The private pages run in the browser behind the PIN session. There is no backend yet. Planned: an ASP.NET Core API with PostgreSQL, free cloud hosting, and live updates over SignalR. Each mock service sits behind an interface, swapped in one place (`web/src/lib/app/services.ts`). An earlier Blazor WebAssembly prototype was replaced by this app and removed on 2026-11-22.
- **Scoring:** 1st = 5, 2nd = 3, 3rd = 1. Every member of a winning team gets the full points, and ties share a rank.
- **Terminology:** TCZ always stands for TheChristmasZone. "Player card" is a friend's profile page. "Party Mode" is the TV view. "The Host" runs Admin.
- **Undecided:** the Secret Santa budget (₱1,000 is a placeholder), the wishlist lock date (Dec 9 is a placeholder), and arrival, parking and commute details for the venue.

## Brand Commitments

- **Name and group:** "TheChristmasZone" (written as one word, with "Christmas" set apart) and "TCZ". Every piece of copy keeps TCZ = TheChristmasZone and stays clean, with no innuendo.
- **Voice:** warm and witty. Friendly and a bit cheeky, readable by outsiders as well as the group, as in "One night. Twelve friends. Zero chill."
- **Look (owner's words):** "a more flat black theme… less gradient, something that's similar to the night sky, since it's gonna be held at night", with no snow ("we technically don't snow"). Also "not ERP style": the public pages should be a landing page worth flexing, not an app or dashboard. The chosen direction is "Busay Overlook" (2026-11-23): the night sky over Busay with Cebu City's lights below. The visual system lives in `DESIGN.md`. `VISION.md` is the original winter-blue brief, now superseded.

## Evidence on Hand

- **Real facts:** the date, venue and Secret Santa opening date above.
- **Placeholders:** the 12 participants (names, nicknames, roles, bios, fun facts), games, results, announcements, wishlists and FAQ are all mock data in the seed files under `web/src/lib/features/`. The party date lives in one place, `web/src/lib/features/party/partyNight.ts`. They will be replaced with the **real friends' names and photos**, and a real group photo is wanted for the hero.
- **Not on hand yet:** photos and real profiles. Until they arrive, don't fabricate photos, quotes or facts about real people.

## Product Principles

1. **One source of truth.** If it's about the party, it lives here, so nobody has to dig through the group chat.
2. **Worth showing off.** The public pages should make a friend proud to share the link. They should feel like an event, not a tool.
3. **Private things stay private.** Secret Santa matches and personal details sit behind each friend's PIN, and the public pages expose only what the group is happy to share.
4. **Phone first, TV second.** Friends use it on their phones, and the room watches it on the TV.
5. **Warm, never cringe.** Keep the copy cheeky and inclusive, and clean enough to share anywhere.

## Accessibility & Inclusion

No specific requirement was given. The current build already respects reduced motion, has visible keyboard focus and keeps text readable on the dark background. Keep that as the baseline.
