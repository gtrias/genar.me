# BIOS boot sequence

## Intent

The CRT set should boot like a 1979 machine: a short BIOS/POST sequence types itself onto the
phosphor before the familiar banner appears. It plays on the first page load and every time the
power button switches the set back on, so the set never "just is on" again — it comes up.

## Goals

- BIOS lines type onto the screen line by line (one write per line, paced with small delays),
  then the banner and prompt appear exactly as they do today.
- Plays on initial page load, in place of the current 100ms "write banner" step.
- Plays again on power button off → on: the terminal buffer is reset and the BIOS replays while
  the glass opens (the existing `is-on` animation runs under it). Power on no longer writes
  `[RESUMED]`.
- While the BIOS is running, keyboard and keypad input is ignored, and the idle screensaver
  cannot start (`blockScreensaver` until boot finishes).

## Non-goals

- No graphics in the boot: no progress bars, no glow, no per-character typing. Plain phosphor
  text on the existing render path.
- No `reboot` command this round (the boot function will be easy to call from one later).
- No change to the power-off animation, the off state, or the `[PAUSED]` line written on off.

## Anti-goals

- The boot must not feel like a loading screen that withholds the page: total boot time under
  ~2.5s, and any key press skips it (see below).

## Constraints

- Brand copy lives in `src/brand/` (vendored, never edited) — BIOS copy therefore lives in its
  own config file.
- The texture is refreshed at 100ms; line-level pacing (not frame-level) is what that supports.
- `prefers-reduced-motion`: the boot still plays; it is text output, not motion. (My call.)

## Approaches

1. **BIOS in the terminal buffer (chosen).** The POST lines are written to xterm with a delay
   between lines; the banner follows. Power-on resets the buffer and replays. Single render
   path (the real phosphor pipeline), the text stays scrollable in the buffer, minimal code,
   and the same replay can later back a `reboot` command.
2. BIOS painted into the CRT texture like a screensaver. Rejected: a second text-drawing path
   (font work on the texture canvas), the text would not live in the terminal buffer, and on a
   phosphor screen the result looks identical to option 1.

## How

- `src/config/bios.ts`: the boot lines (with per-line delay), e.g.
  ```
  GEAR BIOS v1.79 (C) 1979 Genar Systems
  Memory test  ... 64K OK
  Keyboard     ... OK
  Video        ... OK
  Booting shell
  ```
  (Exact wording is the builder's, marked here only as the shape.)
- `Terminal.tsx`: a `booting` signal and a `playBoot()` step that resets the terminal, writes
  the lines paced by the config delays, then writes `shell.getBanner()` and the prompt.
  `start()` calls it instead of the current 100ms banner write; `togglePause()`'s on-branch
  calls it instead of writing `[RESUMED]`.
- Input: `onData` returns early while `booting`; the first key press flushes the boot (remaining
  lines written at once, banner and prompt shown) so a visitor can never be stuck.
- `blockScreensaver()` for the duration of the boot, released when it finishes.

## Builder's discretion

Line wording, exact delays, whether the header line mentions the machine's name, flush-on-key
detail (it does not clear the buffer, just fast-forwards).
