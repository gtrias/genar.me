# Product

## Register

brand

## Users

Same two audiences as every Genar surface (see `~/src/genar-brand/PRODUCT.md`): developers and open-source peers checking whether the work is real, and potential clients judging whether he can ship a product. They arrive from a GitHub profile or a link, give the page a few seconds, and decide whether to dig further.

## Product Purpose

genar.me is the destination the other surfaces point to: who Genar is, where to find him, and what he has made. Success is a visitor reaching a product (PROJECTS) or a profile link within the first minute. The console is the memorable object; the product list is what it is for.

## Brand Personality

Inherited from genar-brand (`BRAND.md` → Voice): craftsmanlike, playful, hacker. Here it is made literal as a 1979 green-phosphor console with a terminal, a worn side panel and hidden screensavers. The wink is in the object, not in the copy: text stays short, plain and honest, in English.

## Objective

Technical authority through craft: one handmade, working piece instead of claims.

## Tone

Personal, brief, no marketing hook. Status stated honestly ("playable", "first beta"). Tools, AI included, are mentioned in passing.

## Anti-references

- Badge and stats walls, emoji template lists, long bios, generated-profile look.
- Nostalgia as costume: the CRT must stay legible and usable, never a gimmick that hides content.
- Glow for its own sake: bloom belongs to the glass only.

## Design Principles

1. **The object is the interface.** Everything reachable by typing is also reachable by panel keys and plain HTML.
2. **Faithful to the mock.** `retrofuturism-1` fixes proportions and positions; keep in sync rather than eyeballing.
3. **Signpost the identity, host the writing.** Identity, links and projects come from genar-brand; this site does not duplicate them. The writing lives here, at `/blog`: the posts are this site's own content, not a copy of something kept elsewhere.
4. **Say what to do.** A first-time visitor must learn from the screen that it is interactive.

## Accessibility & Inclusion

Terminal text is drawn on a WebGL canvas, so the essentials also exist as real HTML (heading, `noscript`, PROJECTS list). Text contrast at least 4.5:1, visible focus (amber outline), touch targets at least 44px, `prefers-reduced-motion` respected.
