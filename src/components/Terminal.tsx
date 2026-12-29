import { onMount, onCleanup, createSignal, createEffect, For, Show } from 'solid-js';
import { Terminal } from '@xterm/xterm';
import { CanvasAddon } from '@xterm/addon-canvas';
import { WebLinksAddon } from '@xterm/addon-web-links';
import ArchiveScreen from './ArchiveScreen';
import CRTFrame from './CRTFrame';
import CRTScene from './CRTScene';
import ProjectsScreen from './ProjectsScreen';
import Shell from '../utils/shell';
import { KEYPAD_EVENT } from '../config/keypad';
import { PHOSPHOR } from '../config/phosphor';
import { XTERM_INSET, XTERM_SCROLLBAR } from '../config/screen';
import { BIOS_LINES } from '../config/bios';
import { dayLabel } from '../config/now';
import { LAST_WRITE } from '../utils/nowLog';
import { identity } from '../brand/identity.js';
import { blockScreensaver, watchIdle } from '../state/screensaver';
import { glassScreen } from '../state/glassScreen';
import { skipLaunch } from '../state/launch';

const MONO_FONT = '"JetBrains Mono"';
// JetBrains Mono advance width, in em
const GLYPH_WIDTH = 0.6;
// Slots in the front vent grille, as on the mock
const VENT_SLOTS = Array.from({ length: 11 });
// The text area is this many columns wide: the banner's longest line fills it, as on the mock
const BANNER_COLUMNS = Math.max(...identity.intro.map((line) => line.length));
// Narrowest cell, in CSS px; narrower text areas get fewer columns and wrap the banner
const MIN_CELL = 5.5;
// Row pitch over cell width, measured on the mock (31.75px rows, 13.9px cells)
const PITCH_RATIO = 2.284;

/**
 * Grid for a text area, and the font size whose whole-pixel cell comes closest to it. The CRT view
 * stretches the terminal canvas over the text area, so columns and rows land where the mock has them
 * whatever xterm rounds its cells to.
 */
const gridFor = (width: number, height: number) => {
  const cols = Math.max(1, Math.min(BANNER_COLUMNS, Math.floor(width / MIN_CELL)));
  const cell = width / cols;
  const rows = Math.max(1, Math.round(height / (cell * PITCH_RATIO)));
  // xterm floors the glyph advance to device pixels: aim at the middle of the nearest whole one
  const dpr = window.devicePixelRatio;
  const deviceCell = Math.max(1, Math.round(cell * dpr));
  return { cols, rows, fontSize: (deviceCell + 0.5) / dpr / GLYPH_WIDTH };
};

const TerminalComponent = () => {
  let terminalContainer: HTMLDivElement | undefined;
  let terminal: Terminal | undefined;
  let bezelEl: HTMLDivElement | undefined;
  let screenEl: HTMLDivElement | undefined;
  const [terminalReady, setTerminalReady] = createSignal<Terminal | undefined>(undefined);
  const [isPaused, setIsPaused] = createSignal(false);
  const [booting, setBooting] = createSignal(false);
  let bootTimers: number[] = [];
  let bootDone = 0;
  let releaseScreensaver: (() => void) | undefined;
  const shell = new Shell();
  let currentLine = '';
  // A command is running: keys go to it, not to the line editor
  let running = false;
  let cursorPosition = 0;

  const insertText = (text: string) => {
    const restOfLine = currentLine.slice(cursorPosition);
    currentLine = currentLine.slice(0, cursorPosition) + text + restOfLine;
    cursorPosition += text.length;
    terminal?.write(text + restOfLine);
    if (restOfLine.length > 0) terminal?.write('\x1b[' + restOfLine.length + 'D');
  };

  const complete = async () => {
    const before = currentLine.slice(0, cursorPosition);
    const matches = await shell.getCompletions(before);
    // The line may have changed while suggestions were computed
    if (isPaused() || currentLine.slice(0, cursorPosition) !== before || matches.length === 0) return;

    const word = before.match(/\S*$/)![0];
    let completion = matches.reduce((prefix, match) => {
      let i = 0;
      while (i < prefix.length && prefix[i] === match[i]) i++;
      return prefix.slice(0, i);
    });
    if (matches.length === 1 && !completion.endsWith('/')) completion += ' ';

    if (completion.length > word.length) {
      insertText(completion.slice(word.length));
      return;
    }
    if (matches.length === 1) return;

    // The word can't grow: list the candidates by their last path segment, then redraw the line
    const dirLength = word.lastIndexOf('/') + 1;
    const restOfLine = currentLine.slice(cursorPosition);
    terminal?.write('\r\n' + matches.map((match) => match.slice(dirLength)).join('  ') + '\r\n');
    terminal?.write(shell.getPrompt() + currentLine);
    if (restOfLine.length > 0) terminal?.write('\x1b[' + restOfLine.length + 'D');
  };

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
    releaseScreensaver?.();
    releaseScreensaver = undefined;
    term.reset();
    // The buffer is wiped, so the line editor's ghost state must go with it
    currentLine = '';
    cursorPosition = 0;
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

  // Runs a line the visitor entered, then gives the prompt back
  const runLine = (line: string) => {
    currentLine = '';
    cursorPosition = 0;
    if (!line.trim()) {
      terminal?.write(shell.getPrompt());
      return;
    }
    running = true;
    shell
      .executeCommand(line, terminal)
      .then((result) => {
        if (result.output) terminal?.write(result.output);
      })
      .catch((error) => terminal?.write(`Error: ${error}\r\n`))
      .finally(() => {
        running = false;
        terminal?.write(shell.getPrompt());
      });
  };

  // The front panel's LAST WRITE strip: types `now` at the prompt as if the visitor had, dropping
  // whatever was half typed
  const runNow = () => {
    if (!terminal || isPaused() || running) return;
    skipBoot();
    terminal.write('\r\x1b[2K' + shell.getPrompt() + 'now\r\n');
    runLine('now');
    terminal.focus();
  };

  // xterm measures glyphs once, when it opens: start it only after the webfont is ready
  const start = () => {
    if (!terminalContainer) return;

    // The container is a scrollbar wider than the text area the CRT view shows
    const grid = () => gridFor(terminalContainer!.clientWidth - XTERM_SCROLLBAR, terminalContainer!.clientHeight);
    const fitGrid = () => {
      if (!terminal) return;
      const { cols, rows, fontSize } = grid();
      if (terminal.options.fontSize !== fontSize) terminal.options.fontSize = fontSize;
      if (terminal.cols !== cols || terminal.rows !== rows) terminal.resize(cols, rows);
    };
    const initial = grid();

    // Initialize terminal
    terminal = new Terminal({
      cursorBlink: true,
      theme: {
        background: PHOSPHOR.background,
        foreground: PHOSPHOR.foreground,
        cursor: PHOSPHOR.cursor,
        brightBlack: PHOSPHOR.dim,
      },
      fontSize: initial.fontSize,
      cols: initial.cols,
      rows: initial.rows,
      fontFamily: `${MONO_FONT}, Consolas, "Courier New", monospace`,
      // Light: the mock's phosphor strokes are thin, with the glow doing the rest
      fontWeight: 300,
      allowTransparency: false,
      convertEol: true,
      scrollback: 1000,
      disableStdin: false, // Ensure input is enabled
    });

    // Set up link handler for OSC 8 escape sequences (official xterm.js way)
    const linkHandler = {
      activate: (_event: MouseEvent, uri: string) => {
        // Open link in new tab with security attributes
        window.open(uri, '_blank', 'noopener,noreferrer');
      },
      hover: (_event: MouseEvent, _uri: string) => {
        // Optional: show URL on hover
      },
      leave: (_event: MouseEvent, _uri: string) => {
        // Optional: hide URL on leave
      },
      allowNonHttpProtocols: true
    };
    terminal.options.linkHandler = linkHandler;

    // Initialize web links addon for pattern matching (detects URLs in output)
    const webLinksAddon = new WebLinksAddon(
      (_event: MouseEvent, uri: string) => {
        window.open(uri, '_blank', 'noopener,noreferrer');
      },
      linkHandler
    );
    terminal.loadAddon(webLinksAddon);

    // Open terminal in container
    terminal.open(terminalContainer);

    // Renderer addon, loaded after open() as in its README
    terminal.loadAddon(new CanvasAddon());

    // Wait a moment for the terminal to settle, then type the BIOS boot, which lands on the banner
    window.setTimeout(playBoot, 100);

    // Input handler: a local line editor in front of the shell
    const registerInputHandler = () => {
      if (!terminal) return;
      terminal.onData((data) => {
        // A key pressed during the boot skips it; the key itself is swallowed, like a screensaver wake
        if (booting()) {
          skipBoot();
          return;
        }
        // So does a key pressed while a game launches
        if (skipLaunch()) return;
        // Ignore input if paused, or while a command runs (one that wants keys listens itself)
        if (isPaused() || running) {
          return;
        }

        const code = data.charCodeAt(0);

        // Handle special keys
        if (data === '\t') {
          void complete();
        } else if (code === 13) {
          // Enter key
          terminal?.write('\r\n');
          runLine(currentLine);
        } else if (code === 127 || code === 8) {
          // Backspace
          if (cursorPosition > 0) {
            currentLine = currentLine.slice(0, cursorPosition - 1) + currentLine.slice(cursorPosition);
            cursorPosition--;
            // Move cursor back, erase character, and redraw rest of line if needed
            terminal?.write('\b');
            if (cursorPosition < currentLine.length) {
              const restOfLine = currentLine.slice(cursorPosition);
              terminal?.write(restOfLine + ' ');
              // Move cursor back to correct position
              terminal?.write('\x1b[' + (restOfLine.length + 1) + 'D');
            } else {
              terminal?.write(' ');
              terminal?.write('\b');
            }
          }
        } else if (code === 27) {
          // Escape sequence (arrow keys, etc.)
          if (data.length > 1) {
            const sequence = data.slice(1);
            if (sequence === '[A') {
              // Up arrow - history
              const historyCmd = shell.getHistory('up');
              if (historyCmd !== null) {
                // Clear current line
                const prompt = shell.getPrompt();
                terminal?.write('\r');
                terminal?.write(' '.repeat(prompt.length + currentLine.length));
                terminal?.write('\r');
                currentLine = historyCmd;
                cursorPosition = currentLine.length;
                terminal?.write(prompt);
                terminal?.write(currentLine);
              }
            } else if (sequence === '[B') {
              // Down arrow - history
              const historyCmd = shell.getHistory('down');
              if (historyCmd !== null) {
                // Clear current line
                const prompt = shell.getPrompt();
                terminal?.write('\r');
                terminal?.write(' '.repeat(prompt.length + currentLine.length));
                terminal?.write('\r');
                currentLine = historyCmd;
                cursorPosition = currentLine.length;
                terminal?.write(prompt);
                terminal?.write(currentLine);
              }
            } else if (sequence === '[C') {
              // Right arrow
              if (cursorPosition < currentLine.length) {
                cursorPosition++;
                terminal?.write(data);
              }
            } else if (sequence === '[D') {
              // Left arrow
              if (cursorPosition > 0) {
                cursorPosition--;
                terminal?.write(data);
              }
            }
          }
        } else if (code >= 32 && code <= 126) {
          // Printable characters
          insertText(data);
        }
      });
    };

    registerInputHandler();

    // Mark terminal as ready for CRT scene
    setTerminalReady(terminal);

    // The panel keypad types into the terminal like the keyboard does
    onKeypad = (event: Event) => terminal?.input((event as CustomEvent<string>).detail);
    window.addEventListener(KEYPAD_EVENT, onKeypad);

    // Size the grid from the container's real size. The container-unit layout can still settle after
    // start() runs, and window resizes are not the only way it changes, so observe the element.
    resizeObserver = new ResizeObserver(fitGrid);
    resizeObserver.observe(terminalContainer);
  };

  let onKeypad: ((event: Event) => void) | undefined;
  let resizeObserver: ResizeObserver | undefined;

  onMount(() => {
    // The idle timer and the wake handling live as long as the screen does
    onCleanup(watchIdle());
    // Fall back to the system monospace if the webfont fails to load
    void document.fonts.load(`300 16px ${MONO_FONT}`).finally(start);
  });

  // A paused terminal is off: no screensaver starts on it
  createEffect(() => {
    if (isPaused()) onCleanup(blockScreensaver());
  });

  // Registered here, not inside start(): start() runs after an await, outside the component's owner
  onCleanup(() => {
    resizeObserver?.disconnect();
    if (onKeypad) window.removeEventListener(KEYPAD_EVENT, onKeypad);
    terminal?.dispose();
  });

  // Only switching the set off and on animates the picture; it comes up already on at page load
  const [powerCycled, setPowerCycled] = createSignal(false);

  const togglePause = () => {
    const paused = !isPaused();
    setPowerCycled(true);
    setIsPaused(paused);
    
    if (terminal) {
      if (paused) {
        abortBoot();
        terminal.options.disableStdin = true;
        terminal.write('\r\n\x1b[33m[PAUSED]\x1b[0m\r\n');
      } else {
        terminal.options.disableStdin = false;
        playBoot();
      }
    }
  };

  // The glass alone fills the display, the terminal regridding to it; Esc or the browser's own
  // control brings the console back. Focus follows onto the glass, since the key is left outside it.
  const enterFullscreen = async () => {
    await screenEl?.requestFullscreen();
    if (glassScreen()) document.getElementById('glass-screen-title')?.focus();
    else terminal?.focus();
  };

  return (
    <div class="w-full h-full relative" style={{ 'min-height': '400px' }}>
      {/* Housing: the screen sits in its padding, the moulded frame is drawn over it */}
      <div ref={bezelEl} class="crt-bezel w-full h-full relative">
        {/* Front panel, below the screen: vent grille, full-screen key, power button, status lamp */}
        <div class="crt-vent" aria-hidden="true">
          <For each={VENT_SLOTS}>{() => <span />}</For>
        </div>
        {/* LAST WRITE: a printed strip in a slot between the vent and the keys, the newest line of the
            now log; pressing it runs `now` */}
        <Show when={LAST_WRITE}>
          {(last) => (
            <button
              type="button"
              class="crt-status"
              onClick={runNow}
              aria-label={`Last write, ${dayLabel(last().date)}: ${last().text}. Show what I am working on now`}
            >
              <b>Last write {dayLabel(last().date)}</b>
              <span>{last().text}</span>
            </button>
          )}
        </Show>
        {/* Not every browser lets a page go full screen (iPhone Safari doesn't) */}
        <Show when={document.fullscreenEnabled}>
          <button type="button" onClick={enterFullscreen} class="crt-fullscreen" title="Full screen" aria-label="Full screen">
            {/* four corner marks, like a viewfinder */}
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
            </svg>
          </button>
        </Show>
        <button
          type="button"
          onClick={togglePause}
          class="crt-power"
          classList={{ 'is-off': isPaused() }}
          aria-pressed={isPaused()}
          aria-label="Terminal power"
          title="Terminal power"
        />
        <div class="crt-lamp" classList={{ 'is-off': isPaused() }} title={isPaused() ? 'Terminal off' : 'Terminal on'} />
        {/* Inner screen area - fills the space inside the bezel padding */}
        <div ref={screenEl} class="crt-screen w-full h-full relative">
          {/* Screen background - sits behind all content */}
          <div 
            class="absolute inset-0"
          style={{
            'z-index': 0,
            background: PHOSPHOR.background,
          }}
          />
          {/* Terminal container - very low opacity so canvas renders but is nearly invisible */}
          <div
            ref={terminalContainer}
            class="absolute overflow-hidden"
            style={{
              opacity: 0.01,
              'pointer-events': 'auto',
              'z-index': 1,
              ...XTERM_INSET,
            }}
          />
          {/* The picture: collapses to a line and a dot when the set is switched off, opens back out
              when it comes on. The screen behind it stays, dark. */}
          <div
            class="crt-picture"
            classList={{ 'is-off': isPaused(), 'is-on': !isPaused() && powerCycled() }}
          >
            {(() => {
              const term = terminalReady();
              return term ? (
                <CRTScene 
                  terminal={term} 
                  curvature={0.08}
                  scanlineOpacity={0.25}
                  vignetteStrength={0.18}
                />
              ) : null;
            })()}
            {/* Lists for visitors who don't use the shell, opened from the panel */}
            <ProjectsScreen />
            <ArchiveScreen />
          </div>
          {/* Curved screen effect overlay - creates convex CRT glass appearance */}
          <div class="crt-curve" />
        </div>
        <CRTFrame bezel={() => bezelEl} screen={() => screenEl} />
      </div>
    </div>
  );
};

export default TerminalComponent;

