---
name: TheChristmasZone
description: One night above Cebu City. Twelve friends. The party hub for TCZ's Christmas party at the TCZ House, Busay.
colors:
  sky: "#000000"
  city-white: "#eef3ff"
  sodium: "#ffb347"
  led-white: "#dfe7ff"
  dim-blue: "#6f86bd"
  led-cyan: "#5ce1ff"
  deep-indigo: "#5b4fff"
  slate: "#3b4252"
  slate-bright: "#5d6679"
  plate-hover: "#ffffff"
  text-soft: "rgba(238, 243, 255, 0.74)"
  text-faint: "rgba(238, 243, 255, 0.56)"
  light-off: "rgba(93, 102, 121, 0.6)"
  light-dark: "rgba(93, 102, 121, 0.2)"
typography:
  hero:
    fontFamily: "'Overpass Variable', 'Overpass', system-ui, sans-serif"
    fontSize: "clamp(3.6rem, 18vw, 5.5rem)"
    fontWeight: 800
    lineHeight: 0.88
    letterSpacing: "-0.04em"
  display:
    fontFamily: "'Overpass Variable', 'Overpass', system-ui, sans-serif"
    fontSize: "clamp(2.6rem, 9vw, 4.8rem)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "'Overpass Variable', 'Overpass', system-ui, sans-serif"
    fontSize: "clamp(2rem, 6.4vw, 3rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "'Overpass Variable', 'Overpass', system-ui, sans-serif"
    fontSize: "clamp(1.25rem, 3.8vw, 1.6rem)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  lede:
    fontFamily: "'Overpass Variable', 'Overpass', system-ui, sans-serif"
    fontSize: "clamp(1.05rem, 3vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "'Overpass Variable', 'Overpass', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Overpass Variable', 'Overpass', system-ui, sans-serif"
    fontSize: "0.82rem"
    fontWeight: 700
    lineHeight: 1.4
  caption:
    fontFamily: "'Overpass Variable', 'Overpass', system-ui, sans-serif"
    fontSize: "0.85rem"
    fontWeight: 600
    lineHeight: 1.4
  data:
    fontFamily: "'Overpass Mono Variable', 'Overpass Mono', ui-monospace, monospace"
    fontSize: "clamp(1.5rem, 4.4vw, 2rem)"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0"
    fontFeature: "\"tnum\""
rounded:
  small: "2px"
  control: "3px"
  frame: "4px"
  pill: "999px"
spacing:
  gutter: "16px"
  gutter-wide: "48px"
  chapter: "clamp(72px, 12vw, 144px)"
  top-bar: "64px"
  bottom-bar: "60px"
components:
  button-primary:
    backgroundColor: "{colors.city-white}"
    textColor: "{colors.sky}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.plate-hover}"
    textColor: "{colors.sky}"
  button-outlined:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.city-white}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "44px"
  button-outlined-hover:
    backgroundColor: "{colors.city-white}"
    textColor: "{colors.sky}"
  button-text:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.city-white}"
    padding: "0 4px"
  button-disabled:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.text-faint}"
    rounded: "{rounded.control}"
  text-field:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.city-white}"
    rounded: "{rounded.control}"
    padding: "11px 14px 9px"
    height: "46px"
  badge-breaking:
    backgroundColor: "{colors.city-white}"
    textColor: "{colors.sky}"
    typography: "{typography.label}"
    rounded: "{rounded.small}"
    padding: "3px 8px 1px"
  badge-live:
    textColor: "{colors.sodium}"
    typography: "{typography.label}"
  chip:
    textColor: "{colors.text-soft}"
    height: "40px"
  chip-selected:
    textColor: "{colors.city-white}"
    height: "40px"
  menu:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.city-white}"
    rounded: "{rounded.frame}"
    padding: "6px"
    width: "250px"
  menu-item:
    textColor: "{colors.city-white}"
    rounded: "{rounded.small}"
    padding: "8px 10px"
    height: "40px"
  toast:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.city-white}"
    rounded: "{rounded.frame}"
    padding: "10px 8px 10px 16px"
  player-card:
    backgroundColor: "{colors.sky}"
    rounded: "{rounded.frame}"
    padding: "18px 20px 16px"
    width: "390px"
  person-avatar:
    size: "44px"
---

# Design System: TheChristmasZone

## Overview

**Creative North Star: "The Busay Overlook"**

Every page is the night sky seen from the TCZ House, up in Busay in the hills above Cebu City. The sky is flat true black. Type and line work are a cool city-white. Wherever the city appears, it is a pointillist field of tiny round lights: sodium street lamps, LED-white windows and the odd dim blue. One of those lights is bigger, amber and labelled on a hairline leader: the TCZ House. How much of the city is switched on follows the countdown. A month out the view is sparse. On the night it is dense, and at 7 PM the house light blazes and the site turns Live.

The system is flat and quiet. Things are separated by space and 1px hairlines in the horizon's slate. Controls are cut like road-sign plates, with square shoulders, bold short labels and 2–4px corners. The one typeface is Overpass, the open-source Highway Gothic of Philippine road signs. Its mono sibling sets measurements only. People are their photos, glowing their own colour: a round face (or one shared default silhouette) in a ring of their chosen colour with a tight halo. Never initials. Sodium amber is the one warm UI light: the TCZ House, "live", the winner, and "yours" in text and on your player card's edge, but never on avatars, where everyone glows their own colour.

The owner rejected two looks. The first is the category's red-and-green Santa page. The second is the previous winter world: snow, frost, aurora and gradient skies. Cebu doesn't get snow, and the party is at night. Structure never glows or blurs, and nothing drifts or falls. Only lights may carry a tight neon halo. Motion here is lights switching on (a strike, a stutter, then steady) and, in the 3D city, towers rising storey by storey. Floating layers only settle in over a few pixels.

**Key Characteristics:**
- Flat black sky everywhere, with no gradient, grain, haze or texture.
- One typeface family: Overpass at 800 for titles and Overpass Mono for times, scores, counts and the countdown.
- Hairlines (1px slate) instead of boxes, and dots instead of icons for state.
- Sodium amber has four meanings on the page (the TCZ House, yours, live, winner); in the light field it is ordinary street light.
- People shown as round photos glowing their own colour.
- The city is the real Cebu at night: a real photo from Busay first, then a live night map.
- Motion is switch-on and flicker with stepped timing; reduced motion shows a still field.
- Dark only (`color-scheme: dark`).

## Colors

A night palette: one black, one cool white, one warm amber, and the slates and dim lights between them.

### Primary
- **City White** (city-white): All text, line work that has to be read, the primary button plate, focus rings, the selected chip light, the active-nav dot and the text selection fill (inverted onto black). It is cool on purpose, so the one warm light stands out.

### Secondary
- **Sodium Amber** (sodium): The one warm light. In UI chrome it marks the TCZ House (its light, rings and detail line), what is yours (`.is-yours`, your person light, your player card's edge, your row), what is live (Live badge, the live hero heading, the countdown's last-minute seconds) and the winner (the 1st-place podium building). It is also the caret colour. Inside the city-light field it is the street lamps, an ambient material with no semantic meaning there.

### Tertiary
- **LED White** (led-white): Window and LED lights in the field, the default badge light, the toast's default light, a person light's neighbour dots and the 2nd-place podium windows.
- **Dim Blue** (dim-blue): The occasional blue light in the field. It is also the 3rd-place podium's windows and rank.
- **LED Cyan** (led-cyan) and **Deep Indigo** (deep-indigo): Cool LED lights inside the 3D city only, used sparingly (under 6% of windows). Cyan crowns the top storey of a few tall towers, and indigo replaces some dim-blue windows. They are never UI accents. Sodium stays the one warm light and keeps its four meanings.

### Neutral
- **Sky** (sky): The page, and every surface that sits on the page: menus, toasts, the More sheet, fields, the player card. Surfaces are patches of sky, never panes.
- **Slate Horizon** (slate): The standard hairline (`--tcz-edge`) between list rows, countdown units and credit rows, plus the horizon line and a person light's ring. Also the scrollbar thumb.
- **Bright Slate** (slate-bright): The brighter hairline (`--tcz-edge-bright`): field and toast frames, hairline leaders to labels, link underlines at rest, the Busay ridge line and the podium's ground line.
- **Plate Hover** (plate-hover): Pure white, used only for the primary button's hover. The plate brightens a step.
- **Soft Text** (text-soft): Ledes, meta lines, nicknames, field labels and inactive nav.
- **Faint Text** (text-faint): Captions, units under numbers, hints, placeholders, disabled labels and tab-bar labels.
- **Light Off** (light-off): A light that exists but is off: the "done" badge light, dark podium windows and the house's dark neighbours.
- **Light Dark** (light-dark): A city light that hasn't switched on. It is barely there, so how much of the city is lit reads at a glance.

### Named Rules
**The One Warm Light Rule.** Outside the light field, sodium means the TCZ House, "yours", "live" or the winner, and nothing else. In the field it is street lighting and carries no meaning. Avatars and friends' towers never use sodium for "yours": everyone glows their own colour, and "That's you", "(you)" or the sodium name says which one is you.

**The Glow Palette.** Each person has a colour (`#rrggbb`) that they set themselves (the Host can too). New people get the next free hue from 16, handed out every 5th round the wheel so neighbours differ: #ff4d5e lantern red, #ff8a70 coral, #ff7a33 ember orange, #ffd23f marigold, #c8f53b lime, #4be36b green, #2de3b5 mint, #33d6f0 cyan, #4c9bff blue, #6f72ff indigo, #a066ff violet, #b7a6ff lavender, #d65cff orchid, #ff52c8 magenta, #ff5c8f pink, #ff9ebf blush. Sodium is deliberately excluded. A custom colour below 3:1 against black has its lightness lifted until it passes, and the person is told.

**The Light-Off Rule.** State is said with a light: lit, a hollow ring, a dashed ring or dark. A switched-off light stays visible at `light-off` or `light-dark` and is never removed, so the shape stays readable.

## Typography

**Display Font:** Overpass Variable (with Overpass, system-ui, sans-serif)
**Body Font:** Overpass Variable (same stack)
**Label/Mono Font:** Overpass Mono Variable (with Overpass Mono, ui-monospace, monospace)

**Character:** Road-sign gothic: open, plain and very legible at a distance. Titles go heavy (800) and tight. The wordmark and hero split the run-together name by weight ("The" and "Zone" at 800, "Christmas" at 300 in the wordmark and 250 in the hero) instead of using colour or spacing. Fonts are self-hosted via Fontsource, and both woff2 files are preloaded.

### Hierarchy
- **Hero** (800, clamp(3.6rem, 18vw, 5.5rem), 0.88; from 760px min(9.4vw, 8.6rem) on one line): The party name on the landing page only. It stacks as three words on phones.
- **Display** (800, clamp(2.6rem, 9vw, 4.8rem), 0.95, -0.03em): The title every inner page opens with (PageHeader), plus the landing section titles (clamp(2.6rem, 9vw, 5rem)) and the player-card name (clamp(2.8rem, 13vw, 3.8rem), -0.04em).
- **Headline** (800, clamp(2rem, 6.4vw, 3rem), 1, -0.025em): Chapter titles inside a page. From 900px they sit sticky in a left 4/12 column.
- **Title** (700, clamp(1.25rem, 3.8vw, 1.6rem), 1.15): The headline of a list row, such as names or schedule items.
- **Lede** (400, clamp(1.05rem, 3vw, 1.25rem), 1.55): The intro under a title in soft text, at 40–52ch.
- **Body** (400, 1rem, 1.5): Paragraphs, with `text-wrap: pretty`.
- **Label** (700, 0.82–0.95rem): Badges, buttons, chips, field labels and nav. Always sentence case.
- **Caption** (600, 0.72–0.85rem): Credit terms, menu headings, countdown units and card headers and footers, in faint text.
- **Data** (Overpass Mono 500, tabular figures): Times, the countdown, scores, ranks, player numbers, prices and dates in running text. The countdown runs clamp(1.5rem, 4.4vw, 2rem) on the landing page and 6em on the TV.

### Named Rules
**The Distance Plate Rule.** Overpass Mono is for measurements only, meaning things you could read off a road sign's distance plate: times, counts, scores, ranks, numbers, money. Words are never set in mono. In mono every space is a full cell, so units sit tight ("1h 30min", not "1 h 30 min").

**The Middle Dot Fix.** Overpass's own "·" has no width, so it would sit on the space after it. A one-character face, 'TCZ Middle Dot' (the "·" from Overpass Mono, the file already loaded), comes first in the display and body stacks, so every separator keeps its spacing. Use " · " freely.

**The Balanced Line Rule.** Headings, ledes and podium names use `text-wrap: balance`, and paragraphs use `pretty`. No word dangles alone.

**The Sentence Case Rule.** No uppercase and no letter-spaced labels anywhere. Supporting lines sit under a title on a short hairline leader, never above it.

## Layout

Inner pages are one calm reading column (max 1040px). The padding is 28px with the 16px gutter on phones, and 56px with the 48px gutter from 960px. The bottom padding clears the 60px phone tab bar. The landing page uses full-bleed sections, each with its own centred 1280px column and a generous chapter gap (`chapter`) between them.

The landing first view fills the screen below the 64px top bar. The sky takes whatever space is left, with the name floating in its upper middle. Below the first view, the 3D city spans edge to edge at clamp(320px, 56svh, 640px), or clamp(250px, 36svh, 340px) on phones. It pins under the top bar while the crew list scrolls up beneath it, and its build-time scrubber sits at its foot. Pages that keep the flat SVG city use a thin band of 56–96px. From 900px the date and actions sit left and the countdown sits right, against a slate hairline.

Chapters split into a 4/12 + 8/12 grid from 900px with a 56px gap, and the title stays sticky. Key facts ("credits") run as a 2-column grid under a top hairline, then 3 columns from 760px. Lists are unboxed rows divided by single hairlines. Navigation is a slim top bar from 960px. Below that it is a fixed 60px bottom tab bar, and everything scrolls to a stop above it.

## Elevation & Depth

There are no shadows, no blur and no glass in the interface. The only blur anywhere is the light halo in the 3D city (see the Lights-Glow Rule). Depth comes only from layering black on black and drawing a hairline edge. Anything that floats (menus, toasts, the More sheet) is a patch of sky (`sky`) with a 1px slate frame. The modal sheet dims the page behind it with a plain black scrim at 72%. Inside the light field, distance is shown by size and fill opacity: far lights are smaller and at 50%, mid lights at 75%. There is no haze or gradient. The one inset 1px ring on the join PIN boxes is a focus or filled marker, not elevation.

### Named Rules
**The Flat Sky Rule.** Separate with space and hairlines. A frame means "this floats" or "this is a thing you hold" (the shareable player card). Lists, sections and forms are never boxed.

**The Lights-Glow Rule.** Lights may glow; structure never does. In the 3D city, lit lights (windows, street lamps, roof lights, the TCZ House, the lifted tower and the live House ring) carry a tight neon halo: one or two blurred levels at a fraction of the canvas's resolution, added on top of hard-edged dots. Building faces, hairlines, contours, shores and all UI chrome never glow. There is no haze, no fog, and no glow on type or controls. Without a capable GPU the dots stay hard-edged with no glow. In the flat SVG fields, brightness is still shown only by size, a hairline ring or opacity. People are lights too: an avatar carries a tight halo in its owner's colour (see Person Avatar), and that is the only glow in the UI outside the city.

## Shapes

Shapes are square-shouldered plates and perfect circles. Controls (buttons, fields, the skip link, the sheet close button) use a 3px corner. Floating frames and the player card use 4px. Badge plates, menu items and podium roofs use 2px. Every light is a circle (`border-radius: 50%`), whether it is a city dot, a state dot, a radio, a person light or the house. The pill radius appears once, on the TV's fade-in controls. Hairlines are always 1px, and SVG strokes use `vector-effect: non-scaling-stroke` so they stay 1px at any size. Leaders are 1px vertical or horizontal lines that end at a label set on a patch of black, so city lights never run into the words. The Busay ridge is the one curve: a single hairline over black ground in the overlook's near-left corner.

## Components

### Buttons
Road-sign plates: bold, short, square-shouldered.
- **Shape:** Slightly squared corners (3px), with min-height 44px (36px small, 54px large) and 0 18px padding.
- **Primary:** A solid city-white plate with black Overpass 700 at 0.95rem. There is one per section ("I'm on the guest list").
- **Hover / Focus:** On hover the primary plate brightens to pure white. Any trailing arrow nudges 3px right on hover, and the button presses 1px down when active. Focus is a 2px city-white outline at a 3px offset. Colour transitions take 0.2s on the settle ease.
- **Outlined:** A city-white 1px frame on black. On hover it fills city-white with black text.
- **Text:** An underlined word with a bright-slate underline at a 6px offset that turns city-white on hover (Sign out, Meet the crew).
- **Disabled:** Transparent, with a slate frame and faint text.

### Chips
- **Style:** Exactly-one filters (Everyone / Crew) built on native radios. Each option is a 9px light followed by a bold 0.95rem label, with no box. Options sit 24px apart and are 40px tall.
- **State:** Unselected options show a bright-slate ring and soft text. Hover turns the ring city-white. The selected light fills city-white and its text goes full city-white. Focus outlines the whole option.

### Badges
- **Style:** A 7px light plus a bold 0.82rem word, with no pill or box. *now* is lit sodium. *live* is sodium with a stepped flicker every 2.8s. *next* is a hollow city-white ring. *done* is a dark light with faint text. *tbc* is a dashed ring. The default is an LED light.
- **Breaking:** The only plate badge: city-white with black text and a 2px corner, for Breaking news only.

### Cards / Containers
- **Corner Style:** 4px, on the player card only.
- **Background:** Sky.
- **Shadow Strategy:** None (see Elevation & Depth).
- **Border:** 1px bright slate. On the viewer's own card it is sodium.
- **Internal Padding:** 18px 20px 16px. The card holds about 5:7 up to 390px wide and has a city slice edge to edge across the top third.
- Everything else uses the **hairline list**: unboxed rows with a 1px slate rule between them. Each row has a Title-scale name, a soft meta line and Mono figures.

### Inputs / Fields
- **Style:** A 1px bright-slate frame on black with a 3px corner, min-height 46px and 16px text (so phones don't zoom). The label sits above in bold soft text, and "(optional)" follows in faint text. Hints go below in faint text.
- **Focus:** The frame turns city-white, plus a 2px city-white outline at a 3px offset on keyboard focus. On hover the frame goes to soft text.
- **Errors:** a dashed frame and the message behind a hollow light, placed next to the field the API names.

### Navigation
- **Desktop (from 960px):** Text links in 600 soft text that go city-white on hover. The current page gets a 4px lit dot under its name. "More" opens a dropdown menu: black, a slate frame, 4px corners, 40px items, a faint caption heading and an 8% city-white highlight. The viewer's own person light (sodium) sits at the right and opens their player card. It grows 1.5x on hover.
- **Phone:** A fixed 60px tab bar of black over a slate top hairline. It has 4 tabs plus More, each with a 20px stroke icon and a 0.75rem 600 label in faint text. The active tab is city-white with a 5px lit dot sitting on the hairline. More opens a native modal sheet from the bottom with a 1px top edge, a 36px hairline handle and hairline-divided 48px links.

### Person Avatar (signature)
How a person appears anywhere: their profile photo, round, inside a ring in their own colour (1–2px) with a tight two-step halo of that colour reaching about a tenth of the avatar's width (3–20px). The photo is turned down a touch, as if seen at night, but never recoloured. Without a photo, or if it fails to load, everyone gets the same default: a silhouette on a near-black disc, faintly tinted with their colour. It never shows initials, random colours or a made-up face. A parent turns the glow up on hover or focus with `--person-lift: 1`, and `lit` turns it fully up for big moments (joining, the Secret Santa reveal, the TV leader). Invited people get a faint dashed ring in their colour, no halo, and a greyscale, dimmed picture. The name always sits beside it and the picture's accessible name is the tag; colour is never the only cue.

### Your Glow picker
On your own player card: your lit avatar, a short line, and Change/Done. Swatches are 20px glowing lights in 40px targets, as native radios with spoken names; the picked one gets a city-white ring with its name and hex written out. "Custom" is a dashed hollow light over the native colour input. A pick saves at once, with the lift message when a colour was brightened. Admin → Invites uses the same swatches, with "Automatic (the next free colour)".

### City Lights and the TCZ House (signature)
The light field is a seeded, prerendered SVG of tiny circles. The overlook view has a horizon hairline, Mactan's shore, the dark channel, sodium streets converging in perspective and the Busay ridge in the foreground. `lit` (0–1) follows the countdown. Lights switch on in rank order with a stepped strike-stutter-steady (0.7s, or 1.1s for sodium), and a few flicker irregularly every 2–6s. Far-away detail is dropped below 640px.

The flat SVG field now appears only in thin bands (hub page footers, player cards, join and invite pages, Secret Santa) and as the prerendered fallback for the 3D city.

### The Real City (signature)
On the landing page and the TV, the city is the real Cebu at night, seen from Busay.
- **Photo poster first:** the CC BY-SA 4.0 photo "WikiNights Cebu – Tops Lookout (001)" by Bjeweld, cropped and darkened, is always the first frame, prerendered as AVIF/WebP with a phone crop. Its credit line is always visible while it shows, and the landing footer lists all city credits. It has a gentle pointer parallax, friends as glowing pins in their colours, and the TCZ House pin. "Builds itself" on the photo means its lights switching on with the lit share.
- **Live map over it:** on capable desktops and the TV, a MapLibre night map fades in once ready: near-black land and sea, the real coast and the Mactan channel, terrain with the Busay ridge, roads as chains of sodium lamps (major roads denser over a faint glow), and OSM's buildings with lit windows. A three.js layer adds fill buildings along real roads and land use, rising storey by storey with each pane striking on as the lit share sweeps. The overview camera is fixed; the only camera move is the fly-in the visitor asks for.
- **Friends are lights in their colour:** a friend stands at their public location, which the server blurs about 400 m from the Host's pin and names by neighbourhood ("around Banilad"). Until the Host places them they keep an automatic district spot. A joined friend's tower has windows tinted toward their colour, a crown band and a glow point in their colour; an invited friend's is a scaffold in their colour. People who live at the TCZ House have no tower: their colours ring the House.
- **Fly-in:** tapping a light, the House or a crew name (moved under 6px, same target) flies in. On the map the camera swoops to zoom 15, pitch 62 over 2.4s, then circles the glow at 8°/s until touched (paused 4s). On the photo the picture zooms about 2.4× toward the pin on a soft spring. Their card settles in at the right (a bottom sheet on phones). Esc, close or a tap on empty city flies back out. Reduced motion jumps instead and never circles.
- **Fallbacks:** the photo stays with no WebGL2, reduced motion, phones and weak GPUs, Save-Data, repeated tile errors, or if the map isn't ready in 14s.
- **Credits:** "© OpenStreetMap contributors · OpenFreeMap © OpenMapTiles · Terrain: Mapzen Terrain Tiles on AWS Open Data" stays visible under the map.

### Money
Money is a measurement: pesos are set in Overpass Mono with tabular figures, ₱ included, through the `Money` component. On The Tab, your one number ("You pay the pot" / "The Host pays you back" / "You're square") is set at clamp(3rem, 13vw, 5.2rem), with "share − fronted = net" underneath. Waived amounts are struck through in faint text with "Off the tab". Copy stays plain, and nobody is shamed for not having paid.

### Bracket
Matches are two players on a hairline bracket stroke: the winner's light is on and the loser's is switched off; byes ("Straight through on a bye") and empty slots ("To be decided") are dashed rings. Rounds run as columns on desktop and stack on phones with the champion first. The champion is in sodium with a crown. The bracket writes the podium: 1st champion, 2nd finalist, 3rd both semi-final losers.

### Light Switch
An on/off choice drawn as a ring whose inner light switches on (used for Waive: "I've got this one").

### Fly-in Card
A floating patch of sky with a 1px bright-slate frame and 4px corners: a big lit avatar, the tag at 800, the full name, "Lives around X" (or "Somewhere in the city") behind a light in their colour, points and rank in Mono (signed-in visitors only), and an outlined "Open player card". The House variant reads "The TCZ House" with a "Lives here" list of residents. It is a labelled non-modal dialog; focus moves into it, Esc closes it, and focus returns to what opened it. Invited people read "Invited, not in yet" with no link.

### Admin → Locations
A flat, top-down Operate map of Metro Cebu (pitch 0, no rotation, street and area labels, credits visible). The selected person's exact pin is a ringed light in their colour you can drag; everyone else's is a small light. "Visitors see" is a dashed ring with a hollow light at the blurred point, labelled "around X". The side list (searchable) shows "Placed around X", "At the TCZ House" or "Not placed", with "Pin at the middle of the map" as the keyboard way in, plus "Lives at the TCZ House" and "Remove location". Exact coordinates appear only here.

### Build-time Scrubber
A slim strip under the landing page's city, on a slate top hairline. "Watch it build" is set in bold soft text, and the moment shows in Overpass Mono (a date, or a time on the night) with words beside it ("17 days to go", "The party's on"). The track is a row of step lights: LED white through the month, sodium through the night, slate after, lit up to the city-white thumb and dark beyond. It is a real range input with spoken values ("12 days before the party, Dec 14"), and it only changes what the city shows: the map's buildings and windows, or the photo's lights. Let go, or leave it for 3s, and it springs back to now; with reduced motion it jumps back. It is on the landing page only, never the TV.

**The TCZ House** (in the flat SVG field) is a 9px sodium light with two sodium hairline rings and a bright-slate leader up to a label on black: the name in bold, then a sodium detail line with the time in Mono. It has three states. *Waiting* hums slightly. *Blazing* doubles in size to 19px, switches its hillside neighbours on and sends out a 3.2s hairline beacon ring. *Embers* burns low, with only a few neighbours still up. **Friend markers** are 6px city-white lights in a faint 14px ring. When their name is hovered in the list they brighten to 9px and 26px, and the name appears on a leader.

### Night Countdown (signature)
Days, hours, minutes and seconds in Overpass Mono 500 with tabular figures, divided by slate hairlines, with faint caption units below. A changed digit flickers on in 0.36s steps rather than sliding. In the last minute the seconds turn sodium. On the TV it is set at 6em.

### Podium
Three hairline buildings standing on a bright-slate ground line, with heights following the slot (2nd, 1st, 3rd). Each building's windows are a dot pattern with one window dark per block, lit in the medal's light: sodium walls and windows for 1st, LED for 2nd, dim blue for 3rd. The rank sits on the roof in Mono. The windows switch on floor by floor.

## Do's and Don'ts

### Do:
- **Do** keep every page on flat `sky` black, with city-white type and 1px slate hairlines.
- **Do** draw state as a light: lit, hollow ring, dashed ring or switched off (`light-off`).
- **Do** keep sodium for the TCZ House, "yours", "live" and the winner whenever it appears outside the light field.
- **Do** set times, counts, scores, ranks and player numbers in Overpass Mono with tabular figures, and set everything else in Overpass.
- **Do** show a person as their PersonAvatar, glowing their own colour, with their name beside it.
- **Do** put labels inside the light field on a patch of black at the end of a hairline leader.
- **Do** animate with stepped switch-on and flicker timing, and give every animation a `prefers-reduced-motion` still state.

### Don't:
- **Don't** use snow, frost, aurora, crystals or any winter-blue world. It doesn't snow in Cebu.
- **Don't** use gradients, grain, glass, backdrop blur or drop shadows anywhere, or glow on anything but the 3D city's lights.
- **Don't** make the red-and-green Santa page.
- **Don't** box lists, sections or forms in cards. The only framed objects are floating layers, fields and the player card.
- **Don't** add new accent colours. Blue stays the occasional dim light, never an accent.
- **Don't** use uppercase or letter-spaced labels, or put a line above a title as an eyebrow.
- **Don't** make anything drift, fall or pan, except the fly-in, the one camera move the visitor asks for. Lights switch on. Floating layers (menus, toasts, the sheet) only settle in over 4–32px in 0.3s or less.
