# TheChristmasZone: Creative Vision

**Status:** Direction for the first prototype (frontend-only Blazor WASM, .NET 10, MudBlazor, mock data). Written 2026-11-21.
**Name rule:** TCZ always means **TheChristmasZone**. Copy stays clean and friendly; no jokes about the letters.

---

## 1. Concept and mood

**"Lodge Lights on a Polar Night."** The site is a warm cabin window seen from a frozen lake at midnight. Outside: deep navy sky, a slow aurora ribbon, snow drifting past, ice panels with frost creeping in at the edges. Inside every card: a soft amber glow, as if a candle is lit behind frosted glass. That **cozy-cold contrast** is the whole idea. Cold blue for the world and the structure, warm amber only where something matters to *you* (your Secret Santa match, the next event, a winner, the countdown). It should feel calm and a little magical on a phone in bed weeks before the party, and loud and glowing on a TV on the night.

Feelings to hit: *hushed, glowing, crisp, a little bit fancy, never cheesy.*

---

## 2. Visual direction

### Palette (direction, not final tokens)

Dark theme only for this prototype. It suits the concept, the TV, and phones at night.

| Role | Name | Hex | Use |
|---|---|---|---|
| Background | Polar Night | `#07142B` | Page background, TV background |
| Surface 1 | Deep Fjord | `#0E2547` | Cards, app bar |
| Surface 2 | Glacier | `#1C4A7A` | Raised cards, hovered rows, chips |
| Primary | Ice Blue | `#6FB7E8` | Links, primary buttons, active nav |
| Soft text / borders | Frost | `#CFE8F7` | Secondary text, 1px "ice edge" borders at ~25% opacity |
| Main text | Snow | `#F4F9FD` | Headings, body text |
| **Accent 1 (warm)** | Candle Amber | `#FFB85C` | Countdown digits, "Now" badges, 1st place, your match. Use sparingly |
| **Accent 2 (magic)** | Aurora Mint | `#6EF0C8` | Aurora gradient, "Live" pulses, success states |
| Support (rare) | Holly Berry | `#FF7A8A` | Errors and the single "Breaking" announcement tag only |

- Aurora gradient: `#6EF0C8 → #6FB7E8 → #8B7CF6` (a touch of violet at the tail), blurred, low opacity behind hero areas.
- Medals: gold = Candle Amber, silver = Frost `#CFE8F7`, bronze = `#D9A17A`.
- Rule of thumb: **90% blues, 8% amber, 2% mint.** If a screen has amber in more than two places, remove some.

### Typography (Google Fonts)

| Role | Font | Notes |
|---|---|---|
| Display | **Fraunces** (variable; use high `SOFT` and `WONK` axis for headings) | Soft, warm serif with personality. Page titles, hero, countdown labels, award names |
| Body / UI | **Manrope** | Clean and readable at small sizes. Use `font-variant-numeric: tabular-nums` for all times, scores and countdown digits so numbers do not jiggle |

- Countdown digits: Manrope ExtraBold, tabular, very large. Labels under them ("DAYS", "HOURS") in Fraunces italic, small caps feel.
- TV/party mode: base size roughly 2.5x phone size; nothing smaller than ~28px on a 1080p screen.

### Motifs

- **Frosted glass panels:** translucent Deep Fjord cards with `backdrop-filter: blur`, a 1px Frost border at low opacity, and a faint frost texture creeping in from one corner.
- **Ice-crystal avatars:** initials on a hexagonal (snowflake-cell) tile with one of six cold gradients.
- **The aurora ribbon:** a slow, blurred band across the top of Home and Party Mode.
- **Candle glow:** a soft amber `box-shadow` halo marks "this is for you" or "this is happening now".
- **Thin snowflake dividers:** a small six-point glyph centered on a hairline between sections.

### Texture and motion

- Subtle noise/grain overlay (~3% opacity) so the dark gradients don't band on cheap screens.
- Snowfall: 2–3 CSS layers of dots drifting at different speeds (parallax depth). CSS only, no canvas.
- Aurora: a slow background-position shift over ~20s.
- Micro-interactions: cards lift 2px with a brighter ice edge on hover or tap; "Live" badges pulse mint every 2s.
- **Respect `prefers-reduced-motion`:** snow stops (shows a static light dusting), aurora freezes, countdown digits swap without the flip animation. There is also a manual "Snow: on/off" toggle in the app bar menu, saved in localStorage.

### Avoid

- Red-and-green Christmas palette, candy-cane stripes everywhere, Santa clip art, stock photos.
- Script/handwritten fonts (Mountains of Christmas, etc.). Too cheesy and hard to read on a TV.
- Pure white backgrounds (would break the night mood and blind the TV room).
- Heavy JS particle libraries or canvas effects that drain phone batteries.
- Glow on everything. Glow means "important".
- Emoji as the main iconography (MudBlazor Material icons instead; an occasional emoji in announcement copy is fine).

---

## 3. Sitemap

Mobile-first. Phone navigation: a **bottom nav bar** with 5 items (Home, Program, Santa, Leaderboard, More). "More" opens a sheet with the rest. Desktop/tablet: a left drawer with all pages.

| Page | Route | Priority |
|---|---|---|
| PIN login | `/join/{token}` | core |
| Home | `/` | core |
| Participants | `/participants` | core |
| Participant detail | `/participants/{slug}` | core |
| Program (schedule + games) | `/program` | core |
| Game detail | `/program/{slug}` | core |
| Leaderboard | `/leaderboard` | core |
| Secret Santa | `/secret-santa` | core |
| Location | `/location` | core |
| Info & FAQ | `/info` | core |
| Announcements | `/announcements` | core |
| Party Mode (TV) | `/party` | core (it's a signature moment) |
| Potluck sign-up | `/potluck` | nice-to-have |
| Awards / superlatives | `/awards` | nice-to-have |
| Song requests | `/playlist` | nice-to-have |
| Gallery | `/gallery` | nice-to-have |
| Admin (mock) | `/admin` | nice-to-have |
| Not found | any other | core (tiny: "You've wandered off the frozen lake" + back home) |

### Page details

**PIN login** `/join/{token}` (core)
- Purpose: each friend opens their personal link, enters a 4-digit PIN.
- Content: TCZ wordmark over aurora, "Welcome to TheChristmasZone, {first name}" (name looked up from the token), 4 large PIN boxes (numeric keypad on phones), "Let me in" button, small "Lost your PIN? Ask the Host."
- Prototype behavior: any 4 digits work. A visible **"Demo: pick who you are"** dropdown below the form lets testers switch user. Unknown token = friendly error card.
- All other pages require a "logged in" mock user; otherwise redirect to a simple `/join` page that says "Use the link the Host sent you" plus the demo picker.

**Home** `/` (core)
1. **Hero:** "TheChristmasZone 2026" in Fraunces, date/time/venue line, aurora behind.
2. **Big countdown** (see Signature moment A). Three states driven by the mock clock: *Before* (countdown), *Live* ("We're live! Now: {current event}" + next event), *After* ("Thanks for coming" + link to Awards/Leaderboard).
3. **Your quick card** (amber glow): "Hi Mika. Your Secret Santa is ready" (or wishlist reminder).
4. **Quick links grid** (2 columns on phone): Program, Secret Santa, Location, Info & FAQ, Participants, Leaderboard.
5. **Latest announcements:** the 3 newest, pinned first, "See all" link.
6. **Who's coming strip:** horizontally scrollable avatars of all 12 participants.

**Participants** `/participants` (core)
- Showcase grid: 2 columns on phone, 4 on desktop. Each card: ice-crystal avatar, name, nickname in Fraunces italic, role chip.
- Filter chips by role ("Crew" = anyone with a role other than Guest vs "Everyone").
- No search needed at 12 people.

**Participant detail** `/participants/{slug}` (core)
- Large avatar, name, nickname, role, bio, fun fact ("Fun fact" card), points so far and games won (from leaderboard data), "Wishlist" link **only if it's your Secret Santa match** (never reveal who has whom).

**Program** `/program` (core)
- **Tabs:** "Schedule" and "Games".
- Schedule: vertical timeline. Each row: time (tabular), title, short description, type icon (food, game, ceremony). States: done (dimmed, check), **now** (amber glow + "Now" badge), next (mint "Up next"), later.
- Games: cards with name, time, format (solo/teams/pairs), points, status chip (Upcoming / Live / Done), and podium avatars if done.

**Game detail** `/program/{slug}` (core)
- Name, time, location in venue, format, what you need, **rules** (numbered list), **scoring**, **results** (podium of 1st/2nd/3rd; teams show all member avatars) or "Not played yet".

**Leaderboard** `/leaderboard` (core)
- Scoring rule shown at the top in one line: "1st = 5 pts, 2nd = 3, 3rd = 1. Team wins give every member the points."
- Top 3 as a **podium** (amber/frost/bronze), rest as a ranked list with points and a small bar.
- Ties share a rank (1, 2, 2, 4). Tap a row to go to the participant.
- "Last updated {time}" line (mocked).

**Secret Santa** `/secret-santa` (core; shown as the logged-in friend's private view)
- Three states (mock switch): **Not drawn yet** ("The Head Elf draws names on Dec 1"), **Drawn** (default), **Revealed** (party night, after the exchange).
- *Drawn* sections:
  1. **Your match:** frosted "scratch" card. Hold to reveal (Signature moment C). Shows match's avatar, name, nickname.
  2. **Their wishlist:** items with optional note and price hint.
  3. **Your wishlist:** your own items, add/edit/remove (in-memory only), "Wishlists lock on Dec 9".
  4. **Rules:** budget, deadline, wrapping, exchange time.
  5. **Key dates:** draw, wishlist lock, exchange.
- *Revealed:* the full ring of who gave to whom, as an avatar chain, plus "Thank-you notes" placeholder.
- Privacy copy: "Only you can see this. Don't screenshot it into the group chat."

**Location** `/location` (core)
- Venue name, address with a "Copy address" button, "Open in Maps" button (link to a Google Maps search URL for the placeholder address).
- **Map placeholder:** a stylized dark-blue frosted tile with a pin and "Map coming soon". No embedded map in the prototype.
- Directions: by car, by ride-hailing, by commute. Parking notes. Arrival tips (gate, buzzer, which door).
- "Need a ride?" note: "Post in the group chat; the Host will match drivers."

**Info & FAQ** `/info` (core)
- Sections as expandable panels (MudExpansionPanels): **Dress code**, **What to bring**, **House rules**, **How the night works** (instructions), **FAQ**.

**Announcements** `/announcements` (core)
- Feed, newest first, pinned on top. Each item: tag (Info / Game / Food / Santa / Breaking), title, body, author avatar, relative time. Breaking items get the Holly Berry tag.
- Prototype: a "Simulate new announcement" button (only in demo mode) pushes a mock item and shows a toast. That stands in for SignalR later.

**Party Mode** `/party` (core): see Signature moment B. No bottom nav, no app bar, fullscreen button.

**Potluck** `/potluck` (nice-to-have)
- Categories (Mains, Sides, Desserts, Drinks, Ice) with slots; tap a slot to claim it under your name (in-memory). Shows what's still missing.

**Awards** `/awards` (nice-to-have)
- Superlatives decided on the night: "Most Festive Sweater", "Iciest Poker Face", "Warmest Heart", "Best Gift Wrapper", "Snowball MVP". Before the night: "Awards are sealed until 11:30 PM" in a frosted envelope. After: winners with avatars.

**Song requests** `/playlist` (nice-to-have)
- Submit a song title + artist, see the queue, upvote (in-memory). DJ marks "Played". Titles only; no lyrics anywhere.

**Gallery** `/gallery` (nice-to-have)
- Placeholder grid of frosted blank tiles: "Photos land here after the party." No uploads in the prototype.

**Admin (mock)** `/admin` (nice-to-have)
- Visible only when the demo user is the Host. Record a game result, post an announcement, change Secret Santa state, set the mock clock. All in memory.

---

## 4. Mock data spec

All mock data lives in one static in-memory source. Everything below is placeholder.

### Party

| Field | Value |
|---|---|
| Name | TheChristmasZone 2026 |
| Short name | TCZ |
| Tagline | "One night. Twelve friends. Zero chill." |
| Starts | **2026-12-23 19:00, Asia/Manila (UTC+8)** = `2026-12-23T19:00:00+08:00` **PLACEHOLDER DATE, not confirmed** |
| Ends | 2026-12-24 00:30 (+08:00) |
| Secret Santa draw | 2026-12-01 (placeholder) |
| Wishlist lock | 2026-12-09 (placeholder) |
| Gift budget | ₱1,000 (placeholder) |

- Show a small "Date TBC" chip next to the date everywhere until the owner confirms.
- Time zone: use a fixed **+08:00 offset** (the Philippines has no daylight saving). Always display party times in Manila time regardless of the viewer's device time zone, labeled "PHT".

### Mock clock (important for the prototype)

The app reads "now" from a clock service, never directly from the system clock. Demo presets (switchable from a small demo menu):

| Preset | Fake "now" | What it shows |
|---|---|---|
| Real time (default) | Actual time | Countdown to Dec 23 |
| Party is tomorrow | 2026-12-22 19:00 +08:00 | Countdown under 24h (aurora intensifies) |
| **Mid-party** | 2026-12-23 21:55 +08:00 | Live state; 4 games done, Wrap Battle is now |
| After party | 2026-12-24 01:00 +08:00 | After state, awards visible |

The game results below describe the **Mid-party** snapshot. In other presets, the UI should still show recorded results (it's mock data); only the "now/next" highlighting depends on the clock.

### Participants (12)

Avatar approach: initials on a hexagonal tile, gradient picked from 6 cold gradients by participant index (Ice, Fjord, Aurora, Twilight, Glacier, Frostbite). No photos. Slugs are lowercase first names.

| # | Name | Nickname | Role | Bio | Fun fact |
|---|---|---|---|---|---|
| 1 | Alpha Andi | The Snow Plow | Host | Opened their home, their fridge and their heart. Please use coasters. | Has watched the same holiday movie every Dec 23 for 10 years. |
| 2 | Beta Bea | Blizzard Bea | Decor Lead | Will turn any room into a snow globe with fairy lights and tape. | Owns 400+ fairy-light bulbs, counted. |
| 3 | Demo Dana | Frostbyte | Timekeeper | Keeps the night on schedule with a whistle and a smile. | Can name every planet's moons (most of them). |
| 4 | Draft Drew | Sleet Drew | Snack Captain | In charge of the snack table and the emergency chips. | Once baked 12 dozen cookies in a single night. |
| 5 | Filler Faye | Flurry | Photographer | Will ask you to "do that again but slower" for the photo. | Has a film camera older than everyone here. |
| 6 | Mock Mika | Icicle | Head Elf | Runs the Secret Santa draw. Sworn to secrecy. | Has never once peeked at the names. Allegedly. |
| 7 | Proxy Pia | Polar Pia | DJ | Owns the aux cord. Takes requests, judges them silently. | Knows the intro of 200 carols by the first two notes. |
| 8 | Sample Sam | Snowball Sam | Games Master | Designs the games, explains the rules, enforces them fairly-ish. | Undefeated at rock-paper-scissors since 2019. |
| 9 | Stub Sky | Northern Sky | Scorekeeper | Guardian of the leaderboard. Bribes not accepted (mostly). | Can do mental math faster than a calculator app. |
| 10 | Temp Tala | Tundra | Hype Crew | Loudest cheer in the room, guaranteed. | Has a different laugh for every occasion. |
| 11 | Test Toni | Toni Tinsel | Guest | Here for the food, staying for the games. | Wraps gifts using only newspaper comics. |
| 12 | Dummy Dex | Dex the Yeti | Guest | Tall, cozy, and always cold somehow. | Wears a scarf indoors, all year. |

Andi (Host) is also the mock **admin**. Mika is the **default demo viewer**.

### Schedule (Dec 23, PHT)

| Time | Item | Type |
|---|---|---|
| 19:00 | Doors open; Ice Breaker Bingo cards handed out | Arrival |
| 19:30 | Welcome toast and house rules (Andi) | Ceremony |
| 19:45 | Potluck dinner | Food |
| 20:30 | Game: Snowball Toss | Game |
| 20:50 | Game: Frozen Charades | Game |
| 21:20 | Game: Name That Carol | Game |
| 21:45 | Ice Breaker Bingo closes, winners checked | Game |
| 21:50 | Game: Wrap Battle | Game |
| 22:15 | Game: Ugly Sweater Runway | Game |
| 22:35 | Game: Candy Cane Hook | Game |
| 22:50 | Secret Santa exchange | Ceremony |
| 23:30 | Awards and final leaderboard | Ceremony |
| 00:00 | Christmas Eve toast and group photo | Ceremony |

### Games and events

Scoring: **1st = 5, 2nd = 3, 3rd = 1.** In team games every member gets the team's points. Ties on the leaderboard share a rank.

| Slug | Name | Time | Format | Status (mid-party) | Points | Rules (short) |
|---|---|---|---|---|---|---|
| `ice-breaker-bingo` | Ice Breaker Bingo | 19:00–21:45 | Solo | Done | 5/3/1 | 1) Get a 4x4 card of prompts ("has been to a snowy country"). 2) Find a different person for each square and get their initials. 3) First three full cards win. |
| `snowball-toss` | Snowball Toss | 20:30 | Solo | Done | 5/3/1 | 1) Paper "snowballs" into a bucket from 3 m. 2) 5 throws each. 3) Most in wins; ties go to a sudden-death throw. |
| `frozen-charades` | Frozen Charades | 20:50 | 3 teams of 4 | Done | 5/3/1 per member | 1) Act out a winter or holiday title, no talking. 2) 60 seconds per turn. 3) Most correct guesses after 3 rounds wins. |
| `name-that-carol` | Name That Carol | 21:20 | Solo | Done | 5/3/1 | 1) DJ plays the first seconds of a carol. 2) First correct title shouted wins the point. 3) 15 songs; most points wins. |
| `wrap-battle` | Wrap Battle | 21:50 | Pairs | **Live** | 5/3/1 per member | 1) One partner wraps with only their left hand, the other only their right. 2) 3 minutes. 3) Crowd votes the neatest. |
| `ugly-sweater-runway` | Ugly Sweater Runway | 22:15 | Solo | Upcoming | 5/3/1 | 1) Walk the hallway runway. 2) 20 seconds to pose. 3) Everyone votes; you can't vote for yourself. |
| `candy-cane-hook` | Candy Cane Hook | 22:35 | Solo | Upcoming | 5/3/1 | 1) Hold a candy cane in your mouth. 2) Hook as many other candy canes off the table as you can in 60 s, no hands. 3) Most hooked wins. |
| `secret-santa-exchange` | Secret Santa Exchange | 22:50 | Everyone | Upcoming | No points | 1) Sit in a circle. 2) Givers reveal themselves one at a time. 3) Open gifts in order around the circle. |

Teams for Frozen Charades: **Team Icicle** (Andi, Drew, Mika, Tala), **Team Sleet** (Bea, Faye, Pia, Sky), **Team Slush** (Dana, Dex, Sam, Toni).

### Recorded results (mid-party snapshot)

| Game | 1st (5) | 2nd (3) | 3rd (1) |
|---|---|---|---|
| Ice Breaker Bingo | Faye | Sam | Mika |
| Snowball Toss | Sam | Toni | Bea |
| Frozen Charades | Team Icicle | Team Sleet | Team Slush |
| Name That Carol | Pia | Dex | Andi |

### Resulting leaderboard (builders should compute this; use it to check the math)

| Rank | Name | Points |
|---|---|---|
| 1 | Sample Sam | 9 |
| 2 | Filler Faye | 8 |
| 2 | Proxy Pia | 8 |
| 4 | Alpha Andi | 6 |
| 4 | Mock Mika | 6 |
| 6 | Draft Drew | 5 |
| 6 | Temp Tala | 5 |
| 8 | Beta Bea | 4 |
| 8 | Test Toni | 4 |
| 8 | Dummy Dex | 4 |
| 11 | Stub Sky | 3 |
| 12 | Demo Dana | 1 |

### Secret Santa

- Default state: **Drawn**. Viewer: **Mock Mika**, whose match is **Stub Sky**.
- Full pairing (giver → receiver), one single ring, nobody draws themselves. Only shown in the *Revealed* state:
  Andi → Pia, Bea → Dex, Dana → Toni, Drew → Faye, Faye → Sam, Mika → Sky, Pia → Bea, Sam → Tala, Sky → Drew, Tala → Andi, Toni → Mika, Dex → Dana.
- Rules: budget ₱1,000 (placeholder); one gift, wrapped, name tag with the receiver's name only; bring it by 22:30 and leave it under the tree; wishlists lock Dec 9; keep your match secret until the exchange.

### Wishlists (2–4 items each; item = title, optional note, optional price hint)

| Person | Items |
|---|---|
| **Stub Sky** (Mika's match) | Fuzzy winter socks (note: "the thicker the better", ~₱300); A puzzle book (note: "logic puzzles, not crosswords", ~₱400); Hot chocolate sampler (~₱500); Desk plant, small (~₱350) |
| **Mock Mika** (viewer's own) | Mini instant-camera film pack (~₱800); Glow-in-the-dark star stickers (~₱200); Any good mystery novel (note: "surprise me") |
| Alpha Andi | Board game expansion (note: "ask Sam which one"); Coaster set |
| Beta Bea | Warm-white fairy lights; Washi tape set |
| Demo Dana | Pocket stopwatch; Space-themed mug |
| Draft Drew | Cookie cutter set; Fancy sea salt |
| Filler Faye | Film roll (any ISO); Camera strap |
| Proxy Pia | Wired earphones (note: "the cheap reliable kind"); Vinyl-style coaster |
| Sample Sam | Deck of cards with a weird design; Tiny trophy |
| Temp Tala | Noise-maker party horn; Scrunchies |
| Test Toni | Comic book; Gift-wrap kit |
| Dummy Dex | Scarf (note: "I know, I know"); Lip balm |

### Venue (placeholder)

| Field | Value |
|---|---|
| Name | The Snow Globe Clubhouse (placeholder) |
| Address | 123 Placeholder Street, Sample Village, Quezon City, Metro Manila (placeholder) |
| Host contact | "Message Andi in the group chat" (no phone numbers in mock data) |
| Arrival | Blue gate with the fairy lights. Ring the bell; don't knock, the dog will answer. |
| Parking | 4 slots inside the gate (first come), street parking on the even-number side after 6 PM |
| Ride-hailing | Set the drop-off pin to the village gate; tell the guard "TCZ party at #123" |
| Commute | Jeepney/UV to the village entrance, then a 5-minute walk; Sky will be at the gate 18:45–19:15 |
| Going home | Last group ride-share call at 00:30; nobody walks to the gate alone |

### Announcements

| Time posted (PHT) | Tag | Pinned | Title | Body | Author |
|---|---|---|---|---|---|
| 2026-11-25 10:00 | Info | Yes | Save the date: Dec 23 | TheChristmasZone 2026 is on! Date is still a placeholder until everyone confirms. | Andi |
| 2026-12-01 20:00 | Santa | No | Names are drawn | Your Secret Santa match is waiting in the Santa tab. Keep it secret! | Mika |
| 2026-12-05 18:00 | Food | No | Potluck slots are open | We need desserts and ice. Lots of ice. | Drew |
| 2026-12-09 23:59 | Santa | No | Wishlists are locked | No more edits. Happy shopping. | Mika |
| 2026-12-23 20:52 | Game | No | Team Icicle takes Charades | Clean sweep in round 3. Leaderboard updated. | Sky |
| 2026-12-23 21:50 | Breaking | No | Wrap Battle starts NOW | Grab a partner and head to the living room. | Sam |

### FAQ

| Question | Answer |
|---|---|
| What time should I arrive? | Doors open at 7:00 PM. The welcome toast is at 7:30, so aim for before that. |
| Can I bring a plus-one? | This one is just the twelve of us. Ask Andi if something's come up. |
| What's the gift budget? | ₱1,000 (placeholder). Spend less if you like; thoughtful beats expensive. |
| I lost my link or PIN. | Message Andi; they'll send a fresh link. |
| Do I have to play every game? | No. Points only count for games you join. Cheering is mandatory, though. |
| How are points counted? | 1st = 5, 2nd = 3, 3rd = 1. In team games every member gets the points. |
| What if I'm running late? | Post in the group chat. The Timekeeper will slot you into the next game. |
| Is there food for dietary needs? | Add a note on your potluck dish. Drew will label everything on the table. |
| When does it end? | Around 12:30 AM, after the Christmas Eve toast and group photo. |

### Info page content

- **Dress code: "Frost & Flannel."** Wear wintery blues, whites, silver, or flannel. Ugly sweaters are very welcome (there's a runway). Comfortable shoes; there's a game where you walk the hallway.
- **What to bring:** your wrapped Secret Santa gift (name tag only), your potluck dish, a reusable cup with your name on it, phone charged (for the site and photos).
- **House rules:** shoes off at the door (slippers provided); coasters on the wooden table; the balcony closes at 11 PM; be kind to the dog; nobody drives home tired. Ask for a ride instead.
- **How the night works:** check the Program tab for what's now and next; points show up on the Leaderboard; announcements appear on Home and on the TV; the Secret Santa exchange is at 10:50 PM.

### Potluck slots (nice-to-have)

Mains (2), Sides (2), Desserts (3), Drinks (2), Ice (1). Pre-claimed: Drew = Desserts ("Cookies, a lot"), Andi = Mains ("Baked ham"), Bea = Drinks ("Hot chocolate bar"). The rest open.

---

## 5. Signature moments

**A. The Ice-Block Countdown (Home)**
- Days / Hours / Minutes / Seconds each sit in a frosted glass "ice block" with Candle Amber digits glowing from inside.
- Changing digits do a short vertical flip (CSS transition on a key change). Reduced motion: instant swap.
- Under 24 hours: the aurora behind the hero gets brighter and the label changes to "Tomorrow night."
- Under 60 seconds: the seconds block pulses mint.
- At zero: the blocks "thaw" (fade and blur away) and a "We're live!" banner appears with the current event.
- Copy under the countdown: "until TheChristmasZone begins · Dec 23, 7:00 PM PHT · Date TBC."

**B. Party Mode for the TV** (`/party`)
- Full-screen 16:9 layout, no navigation, huge type, readable from across the room.
- Left two-thirds rotates panels every ~12s: **Now & Next** → **Leaderboard top 5** → **Countdown to the next event** → **Latest announcement** → **Who's here** (avatar wall).
- Right third is fixed: party clock in PHT, the current event, and a QR code placeholder box labeled "Scan your personal link" (static image in the prototype).
- A new "Breaking" announcement takes over the full screen for 8s with a frost-crack-in transition, then returns to the rotation. The prototype triggers it from the demo "Simulate announcement" button.
- Fullscreen button and "Snow: on/off" in a corner that fades out after 3s of no mouse movement.

**C. Scrape the Frost (Secret Santa reveal)**
- Your match card is covered in heavy frost (blur + frost texture). Press and hold for ~1.5s: a ring fills around your thumb, then the frost melts outward and your match appears with a soft amber glow.
- It stays revealed for the session; "Hide again" button for when someone is looking over your shoulder.
- Reduced motion: a plain "Reveal my match" button with a simple fade.

**D. Snowfall that behaves** (site-wide)
- Pure CSS layered snow with depth (2–3 layers at different speeds), on by default everywhere.
- Stops automatically for `prefers-reduced-motion` (a static light dusting stays) and can be toggled from the app bar menu.
- Sits behind content with `pointer-events: none`, so it never blocks taps.

---

## 6. Out of scope for this prototype

| Item | Prototype stand-in |
|---|---|
| Real auth (links, PINs, admin password) | Any 4-digit PIN works; "Demo: pick who you are" switcher; current user kept in memory and localStorage |
| Backend / API / database | Static in-memory mock data; edits (wishlists, potluck, admin) live only until refresh |
| Real-time updates (SignalR) | "Simulate new announcement" button; leaderboard "last updated" text is static |
| Real Secret Santa draw algorithm | Fixed pairing from the mock data |
| Map embed | Styled placeholder tile + "Open in Maps" link |
| Photo upload, gallery | Placeholder tiles |
| Real QR codes on the TV | Static placeholder box |
| Light theme | Dark only |
| Push/email notifications | None |

---

## Decisions made in this document (owner should confirm)

1. **Dark-only theme** for the prototype; it fits the concept and the TV.
2. **Party Mode is core,** not nice-to-have, because the TV use case is in the brief.
3. **Mock clock with presets** so builders and the owner can see Before / Live / After states without waiting for December.
4. **Scoring rule** 5/3/1, team members each get full points, ties share a rank. IDEAS.md said to decide scoring first; this is a proposal.
5. **Prototype login accepts any PIN** and has a visible demo user switcher.
6. **Secret Santa budget ₱1,000, draw Dec 1, wishlist lock Dec 9,** all placeholders like the party date.
7. **Program and games share one page** (`/program`, with tabs) instead of separate "Events" and "Games" pages, to keep phone navigation to five tabs.
8. **Mock admin page** is listed as nice-to-have; the real admin role comes with the backend.
