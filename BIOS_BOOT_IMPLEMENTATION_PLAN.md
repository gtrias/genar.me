# BIOS Boot Sequence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The CRT set boots with a short BIOS/POST sequence that types itself onto the phosphor, on first page load and on every power-button on, before the banner and prompt appear.

**Architecture:** The BIOS lines are written into the real xterm buffer (the same path as the banner) with a delay between lines, then the existing banner + prompt follow. A `booting` signal gates input (any key flushes the boot) and blocks the idle screensaver. Power on resets the buffer and replays the boot while the glass opens; power off aborts an in-flight boot.

**Tech Stack:** TypeScript, SolidJS (signals), xterm.js, the project's existing render pipeline (xterm canvas → three.js texture → CRT shader). No new dependencies.

**Spec:** `BIOS_BOOT_PLAN.md`

## Global Constraints

- 2-space indent, semicolons, `const` by default; PascalCase components, camelCase utils. Solid patterns (signals) as in `src/components/Terminal.tsx`.
- `src/brand/` is vendored — never edited. BIOS copy lives in `src/config/bios.ts`.
- No automated test framework exists in this repo: verification is `npm run build` plus manual checks on the dev server (`npm run dev`, http://localhost:3000) in a desktop viewport and a ~390px mobile viewport, in a browser with a real device pixel ratio.
- The picture animation rules stay as documented: only switching the set off and on animates the picture (CSS `is-off`/`is-on` on `.crt-picture`); the BIOS adds text, not picture animation.
- While `prefers-reduced-motion` is set the BIOS still plays (it is text output, not motion).

## Review Focus

1. Power off pressed while the BIOS is still typing: pending boot timers must not fire afterwards. Expected: power on always starts from a clean `reset()`, no stale lines.
2. Power on pressed while a boot is running (fast off→on toggle): the new boot must cancel the old one. Expected: exactly one clean BIOS run, then banner + prompt, no duplicated lines.
3. Any key (including Tab and keypad keys) pressed during the boot: the boot flushes to the banner + prompt and the key is swallowed, never delivered to the shell. Expected: no stray prompt characters, no completion list mid-boot.
4. Resize or DPR change mid-boot: boot lines are plain text (no logo cells), so reflow must not corrupt them. Expected: lines wrap/shift cleanly, boot completes.
5. The idle screensaver must not start during the boot. Expected: no screensaver frame while booting; the timer resumes after the banner.

---

### Task 1: BIOS config and boot on page load

**Files:**
- Create: `src/config/bios.ts`
- Modify: `src/components/Terminal.tsx` (imports; boot state next to the `isPaused` signal at lines ~49; `onData` gate at ~170-174; replace the 100ms banner write at ~156-165; `togglePause`'s off-branch abort at ~319-322)

**Interfaces:**
- Consumes: `shell.getBanner()`, `shell.getPrompt()` (`src/utils/shell.ts`), `blockScreensaver()` (`src/state/screensaver.ts`), `PHOSPHOR` theming (unchanged).
- Produces (used by Task 2):
  - `playBoot(): void` — component-level function in `Terminal.tsx`: aborts any in-flight boot, `terminal.reset()`, sets `booting` true, blocks the screensaver, writes each `BIOS_LINES` entry paced by its `pauseMs`, then writes `shell.getBanner()` + `shell.getPrompt()` and finishes (unblocks, `booting` false).
  - `skipBoot(): void` — cancels pending boot timers, immediately writes all lines not yet written plus banner + prompt, finishes.
  - `abortBoot(): void` — cancels pending timers and finishes without writing anything (power off mid-boot).

- [ ] **Step 1: Create `src/config/bios.ts`**

```ts
/**
 * The BIOS POST sequence typed onto the phosphor at boot: page load and every power-button on.
 * `pauseMs` is the delay after the line is written, so pacing reads like a 1979 self-test.
 */
export interface BiosLine {
  text: string;
  pauseMs: number;
}

export const BIOS_LINES: BiosLine[] = [
  { text: 'GEAR BIOS v1.79 (C) 1979 Genar Systems', pauseMs: 450 },
  { text: 'Memory test ... 64K OK', pauseMs: 300 },
  { text: 'Keyboard .... OK', pauseMs: 250 },
  { text: 'Video ....... OK', pauseMs: 300 },
  { text: 'Booting shell', pauseMs: 450 },
];
```

- [ ] **Step 2: Add the boot state machine to `Terminal.tsx`**

Next to the `isPaused` signal (~line 49) add the `booting` signal and the timers. Below it (component scope, like `start`) add `cancelBoot`, `finishBoot`, `playBoot`, `skipBoot`, `abortBoot`. Reference implementation — the state machine is the subtle part of this task:

```ts
const [booting, setBooting] = createSignal(false);
let bootTimers: number[] = [];
let bootDone = 0;
let releaseScreensaver: (() => void) | undefined;

const cancelBoot = () => {
  bootTimers.forEach((id) => window.clearTimeout(id));
  bootTimers = [];
};

const finishBoot = () => {
  setBooting(false);
  releaseScreensaver?.();
  releaseScreensaver = undefined;
};

const abortBoot = () => {
  cancelBoot();
  if (booting()) finishBoot();
};

// Types the BIOS POST lines, then the banner and prompt, onto the (reset) terminal.
const playBoot = () => {
  const term = terminal;
  if (!term) return;
  cancelBoot();
  term.reset();
  bootDone = 0;
  setBooting(true);
  releaseScreensaver = blockScreensaver();
  let offset = 0;
  BIOS_LINES.forEach((line, i) => {
    bootTimers.push(
      window.setTimeout(() => {
        if (!booting()) return; // aborted by a power toggle
        term.write(line.text + '\r\n');
        bootDone = i + 1;
      }, offset),
    );
    offset += line.pauseMs;
  });
  bootTimers.push(
    window.setTimeout(() => {
      if (!booting()) return;
      term.write(shell.getBanner());
      term.write(shell.getPrompt());
      finishBoot();
    }, offset),
  );
};

// Any key pressed during the boot: show the rest of the lines at once and land on the prompt.
const skipBoot = () => {
  const term = terminal;
  if (!term || !booting()) return;
  cancelBoot();
  for (let i = bootDone; i < BIOS_LINES.length; i++) {
    term.write(BIOS_LINES[i].text + '\r\n');
    bootDone = i + 1;
  }
  term.write(shell.getBanner());
  term.write(shell.getPrompt());
  finishBoot();
};
```

Import `BIOS_LINES` from `../config/bios` at the top.

- [ ] **Step 3: Boot on page load and gate input**

- Replace the `setTimeout(() => { … banner … prompt … }, 100)` block in `start()` (~lines 156-165) with `window.setTimeout(playBoot, 100);` — same "wait for the terminal to settle" delay as before.
- In the `onData` handler (~line 170), before the existing `isPaused()` check, add:
  ```ts
  if (booting()) {
    skipBoot();
    return; // the key that woke the boot is swallowed, like a screensaver wake
  }
  ```
  This also covers Tab and the panel keypad, since the keypad types through `terminal.input` into the same handler.
- In `togglePause`'s off-branch, call `abortBoot()` before writing `[PAUSED]` (an in-flight boot must not continue while the set is off). Leave the rest of the function unchanged in this task — Task 2 changes the on-branch.

- [ ] **Step 4: Verify page-load boot**

Run: `npm run build` — must pass with no type errors.
Run: `npm run dev`, open http://localhost:3000 in a desktop browser.
Expected: the BIOS lines type out over ~2s, the banner + prompt appear; typing any key mid-boot jumps straight to banner + prompt with that key swallowed; the idle screensaver does not start during the boot (wait >60s after the prompt: a screensaver starts as it does today).
Repeat at a ~390px mobile viewport: boot lines wrap cleanly, boot completes.

- [ ] **Step 5: Commit**

```bash
git add src/config/bios.ts src/components/Terminal.tsx
git commit -m "Add BIOS boot sequence on page load"
```

---

### Task 2: Boot on power-button on

**Files:**
- Modify: `src/components/Terminal.tsx` (`togglePause` on-branch, ~lines 323-327)

**Interfaces:**
- Consumes: `playBoot()` from Task 1.
- Produces: nothing new.

- [ ] **Step 1: Replay the boot on power on**

In `togglePause`'s on-branch, replace the `[RESUMED]` write and the `shell.getPrompt()` write with a call to `playBoot()`:

```ts
} else {
  terminal.options.disableStdin = false;
  playBoot();
}
```

`playBoot()` resets the buffer (clearing the `[PAUSED]` line written on off), types the BIOS, then banner + prompt — while the `is-on` picture animation opens the glass underneath.

- [ ] **Step 2: Verify the power cycle**

Run: `npm run build` — must pass.
Run: `npm run dev`, open the page, wait for the boot to finish.
Expected, in order:
1. Press power: picture collapses to a line, `[PAUSED]` in the buffer, lamp off.
2. Press power again: glass opens and the BIOS types out, then banner + prompt. No `[RESUMED]` line anywhere.
3. Press power off during a running boot (wait for the power-on animation to start the BIOS, press off ~1s in): no further BIOS lines appear while off; pressing on again gives exactly one clean BIOS run to banner + prompt, no duplicated lines.
4. Double-toggle quickly (on→off→on within a second): the last on wins; one clean boot, no interleaved lines.
Repeat the sequence at ~390px mobile.

- [ ] **Step 3: Commit**

```bash
git add src/components/Terminal.tsx
git commit -m "Boot the BIOS on power-button on"
```

---

### Task 3: Document and final verification

**Files:**
- Modify: `AGENTS.md` (the power-button paragraph, ~line 17 of the file: the sentence "Only switching the set off and on animates the picture; it comes up already on at page load")

**Interfaces:**
- Consumes: nothing.
- Produces: nothing.

- [ ] **Step 1: Update `AGENTS.md`**

Extend the power-button paragraph with one or two sentences in the file's existing style, stating: on page load and on every power-button on the BIOS POST sequence (`src/config/bios.ts`) types itself onto the phosphor before the banner; any key skips it; a power-off mid-boot aborts it.

- [ ] **Step 2: Full manual verification**

Run: `npm run build` — must pass.
Run: `npm run dev` and check, in a desktop browser with a real device pixel ratio and again at ~390px:
1. Page load: BIOS → banner + prompt; `help`, `ls projects`, a keypad key all work after the boot.
2. Power off → on: BIOS replays, no `[RESUMED]`.
3. Key mid-boot skips to the prompt; the pressed key is not inserted.
4. >60s idle after the prompt: a screensaver starts (boot no longer blocks it).
5. `prefers-reduced-motion` (browser emulation): the picture animation is suppressed as before and the BIOS text still plays.
6. Resize the window (or the DevTools device size) while the BIOS is typing: the lines reflow cleanly and the boot completes to banner + prompt.

- [ ] **Step 3: Commit**

```bash
git add AGENTS.md
git commit -m "Document the BIOS boot sequence"
```
