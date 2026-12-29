---
name: genar.me
description: A 1979 green-phosphor console on a dark page, with a worn metal side panel
colors:
  page: "#1b1b19"
  phosphor-background: "#082510"
  phosphor-foreground: "#d2ffe6"
  phosphor-logo: "#b2fac0"
  phosphor-cursor: "#b8ffc9"
  phosphor-glass: "#b4f8cc"
  phosphor-dim: "#4fa774"
  housing: "#cbbfab"
  housing-hi: "#d3c8b5"
  housing-lo: "#c0b29c"
  metal: "#5a5045"
  metal-hi: "#6f6457"
  metal-lo: "#3a332b"
  ink: "#2a261f"
  amber: "#ffb23e"
  lamp-green: "#43f06c"
  power-red: "#e0322b"
typography:
  terminal:
    fontFamily: "JetBrains Mono, monospace"
    fontWeight: 300
  label:
    fontFamily: "Barlow Semi Condensed, DIN Alternate, Bahnschrift, Arial Narrow, sans-serif"
    fontWeight: 800
  keypad:
    fontFamily: "Barlow Semi Condensed, sans-serif"
    fontWeight: 600
spacing:
  page-pad-y: "clamp(24px, 7vh, 80px)"
  page-pad-x: "clamp(16px, 4vw, 72px)"
---

# Design System: genar.me

Brand identity (name, bio, links, projects) is not defined here: it is vendored from genar-brand into `src/brand/` and must be changed there (`~/src/genar-brand/BRAND.md`). This file covers only the site's own visual system. Product context: `PRODUCT.md`. Code conventions: `AGENTS.md`. Vocabulary: `CONTEXT.md`.

## 1. Overview

One physical device on a calm dark page: a cream plastic monitor with a curved green CRT, beside a worn metal side panel. The look reproduces the approved mock `retrofuturism-1` (1536x1024). The site's own palette is diegetic (phosphor, plastic, metal, lamps) and deliberately not the brand's pink/cyan terminal palette: the brand mandates the content, the console is the costume. Color strategy: committed, the phosphor green carries the screen; the page around it stays near-black.

## 2. Colors

Phosphor values live in `src/config/phosphor.ts` (shared by xterm, the screen backdrop and the WebGL clear colour so the three layers never show a seam); housing, metal and lamp values are CSS variables in `src/index.css`.

- **Phosphor foreground** `#d2ffe6` on **background** `#082510`: 13 to 15:1. Logo strokes start greener (`#b2fac0`) because long strokes bloom more than text.
- **Phosphor dim** `#4fa774`: secondary text and borders on the glass, 5.5:1 on the background (was `#3e8a5c`, 3.9:1, below 4.5:1).
- **Housing** cream trio and **metal** brown trio: lit from above-left, so the top slope of a recess is in shadow and the bottom one bright.
- **Amber** `#ffb23e`: focus outline everywhere. **Lamp green** and **power red**: status lamps only.

- **Classic page, light theme** (`src/classic/classic.css`): page `#f1ead9` (warm paper), ink `#10281a`, accents `#2c6c47` (dim) and `#0c5a31` (glass), amber darkened to `#a85a00` for focus. Screenshots are a mint-tinted grey print, their own colours on hover or focus. Dark uses the console's page and phosphor values.

Rules: no `#000` or `#fff`; every neutral is warm-tinted. Text on the glass uses the post-bloom colour (`glass`) for HTML drawn over the screen.

## 3. Typography

- **Terminal:** JetBrains Mono Light (300), self-hosted. Grid set by `gridFor` in `Terminal.tsx`: the banner's longest line fills the text area, rows keep the mock's pitch.
- **Panel labels:** Barlow Semi Condensed 800, DIN-style, self-hosted so labels match the mock everywhere. Keypad digits 600.
- Projects screen tagline is at least 11px.

## 4. Elevation and the bezel

Depth is moulded, not blurred. `CRTFrame.tsx` draws the bezel as SVG over the glass, with band widths and per-face colours measured on the mock. Sockets for lamps and keys are pressed in: inner shadow on the top and left walls, a light edge along the bottom. Textures are static SVGs in `public/textures/` (`grime`, `metal`, `screw`, `screw-steel`): noise filters plus seeded rust specks. The glass is curved on purpose (`curvature={0.08}`); do not flatten it to chase the mock.

## 5. Spacing and layout

The console keeps the mock's 3:2 frame at every desktop size, so sizes are container units (`cqh`/`cqw` of `.console-monitor` for the monitor, of `.console` for the panel) and positions measured on the mock map straight on. Page padding uses the two clamp variables above. Below 900px the panel's keypad is hidden; touch targets of small controls are enlarged with an invisible hit area, not by resizing the socket.

## 6. Motion

- Power: the picture collapses to a line and a dot and opens back out (CSS keyframes in `index.css`); page load does not animate.
- Keys: 120ms ease-out press scale (0.92).
- Easings are exponential ease-out; no bounce, no layout-property animation.
- `prefers-reduced-motion`: the picture just goes and comes back; screensavers and the idle timer stay off.
- Screensavers are an easter egg drawn into the CRT texture so the shader still applies.

## 7. Components

- **Classic page** (`/classic`): typographic, chrome almost absent; the thesis set huge in condensed caps, then what I do, selected work (screenshot rail, Sunflare then Vesta, a list on phones), writing (the blog's newest three posts), open source and contact. Its only objects are the two slide switches (Dark/Light, Classic/Terminal): metal slot, cream knob, amber lamp on the chosen side; they follow you down the page to the bottom-right corner (the whole bottom edge on phones).

- **Panel keys** (PROJECTS, ARCHIVE, GitHub, GitLab, LinkedIn, Articles), keypad, avatar: in `ControlPanel.tsx`.
- **Projects screen:** shelves Apps ("Try") and Games ("Play") of screenshot cards, tinted phosphor green, true colour on hover or focus. Screenshots 640x400 webp from the live products.
- **Archive screen:** what fiction-os is, one bordered link to the whole collection, and six of its systems as the same cards, three across or two on a phone, without an action of their own.
- **Front controls:** full-screen key and power button with one fixed accessible name each; status lamp.

## 8. Do's and Don'ts

Do: keep sizes in container units; keep terminal-only features reachable from panel keys; put identity changes in genar-brand; keep focus outlines amber.
Don't: edit `src/brand/`; use glow outside the glass; hardcode a hex that already exists as a variable; flatten the curvature; move PROJECTS under `/projects/` (redirected to `/`).
