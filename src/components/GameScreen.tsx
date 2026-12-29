import { createEffect, createSignal, on, onCleanup, Show } from 'solid-js';
import { Portal } from 'solid-js/web';
import type { Game } from '../config/games';
import { PHOSPHOR } from '../config/phosphor';
import { closeGlassScreen, playingGame } from '../state/glassScreen';

// The walk up to the monitor, and the game fading in once the glass fills the window
const ZOOM_MS = 900;
const FADE_MS = 220;
const ZOOM_EASING = 'cubic-bezier(0.55, 0, 0.3, 1)';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

// What zooms (the console with the switch above it) and what it zooms into (the glass)
const stage = () => document.querySelector<HTMLElement>('.page-stack');
const glass = () => document.querySelector<HTMLElement>('.crt-screen');

/** The transform that brings the glass to the middle of the window, a little past filling it. */
const zoomTransform = (element: HTMLElement, screen: HTMLElement) => {
  const box = element.getBoundingClientRect();
  const target = screen.getBoundingClientRect();
  const scale = Math.max(window.innerWidth / target.width, window.innerHeight / target.height) * 1.04;
  const x = target.left + target.width / 2 - box.left;
  const y = target.top + target.height / 2 - box.top;
  return `translate(${window.innerWidth / 2 - box.left - x * scale}px, ${window.innerHeight / 2 - box.top - y * scale}px) scale(${scale})`;
};

/**
 * A game playing (#play/<id>), from the shell or a Play button. The view walks up to the monitor until
 * the glass fills the window, then the game takes the whole window, with a bar to go back to the
 * terminal, put the game in full screen or open it on its own site. Going back walks away again. Under
 * prefers-reduced-motion the game just appears and goes. The game takes the keyboard, so Esc only
 * returns once focus is out of it, on the bar.
 */
const GameScreen = () => {
  // The game on the layer (kept while it fades out and the view walks back), and whether it shows
  const [shown, setShown] = createSignal<Game>();
  const [visible, setVisible] = createSignal(false);
  let layer: HTMLElement | undefined;
  let frame: HTMLIFrameElement | undefined;
  let zoom: Animation | undefined;
  // Bumped by each change, so a walk that was overtaken by the next one stops where it is
  let turn = 0;

  // Zooms the stage from wherever it is now to `to` (null: its place on the page)
  const zoomTo = async (to: 'glass' | null, ms: number) => {
    const element = stage();
    const screen = glass();
    if (!element || !screen) return;
    const from = getComputedStyle(element).transform;
    zoom?.cancel();
    const target = to ? zoomTransform(element, screen) : 'none';
    element.style.transformOrigin = '0 0';
    zoom = element.animate([{ transform: from }, { transform: target }], {
      duration: ms,
      easing: ZOOM_EASING,
      fill: 'forwards',
    });
    await zoom.finished.catch(() => undefined);
  };

  const open = async (game: Game, instant: boolean) => {
    const mine = ++turn;
    setVisible(false);
    setShown(game);
    document.documentElement.classList.add('is-playing');
    const still = instant || reducedMotion();
    if (!reducedMotion()) await zoomTo('glass', still ? 0 : ZOOM_MS);
    if (mine !== turn) return;
    setVisible(true);
    frame?.focus();
    // Launched from a glass already in full screen: the game takes the full screen over
    if (document.fullscreenElement && document.fullscreenElement !== layer) {
      await layer?.requestFullscreen().catch(() => document.exitFullscreen().catch(() => undefined));
    }
  };

  const close = async () => {
    const mine = ++turn;
    setVisible(false);
    if (document.fullscreenElement === layer) await document.exitFullscreen().catch(() => undefined);
    if (!reducedMotion()) {
      await sleep(FADE_MS);
      if (mine !== turn) return;
      await zoomTo(null, ZOOM_MS);
    }
    if (mine !== turn) return;
    zoom?.cancel();
    zoom = undefined;
    setShown(undefined);
    document.documentElement.classList.remove('is-playing');
  };

  // Opened by the address, the page comes up already at the glass, with no walk
  let pageLoad = true;
  createEffect(
    on(playingGame, (game) => {
      const instant = pageLoad;
      pageLoad = false;
      if (game) void open(game, instant);
      else if (shown()) void close();
    }),
  );
  onCleanup(() => {
    zoom?.cancel();
    document.documentElement.classList.remove('is-playing');
  });

  const toggleFullscreen = () => {
    if (document.fullscreenElement === layer) void document.exitFullscreen();
    else void layer?.requestFullscreen().then(() => frame?.focus());
  };

  return (
    <Show when={shown()}>
      {(game) => (
        <Portal>
          <section
            ref={layer}
            class="game-screen"
            classList={{ 'is-visible': visible() }}
            aria-label={game().name}
            style={{
              '--phosphor-bg': PHOSPHOR.background,
              '--phosphor-fg': PHOSPHOR.glass,
              '--phosphor-dim': PHOSPHOR.dim,
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Escape' || document.fullscreenElement) return;
              event.stopPropagation();
              closeGlassScreen();
            }}
          >
            <header class="game-bar">
              <button type="button" class="game-bar-button" onClick={closeGlassScreen}>
                ‹ Back to terminal
              </button>
              <h2 class="game-bar-title">
                <span aria-hidden="true">▶ </span>
                {game().name}
              </h2>
              <span class="game-bar-actions">
                <Show when={document.fullscreenEnabled}>
                  <button type="button" class="game-bar-button game-bar-fullscreen" onClick={toggleFullscreen}>
                    Full screen
                  </button>
                </Show>
                {/* The game on its own site, in a new tab; this one goes back to the terminal */}
                <a
                  class="game-bar-button game-bar-site"
                  href={game().url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Open ${game().name} on its own site, in a new tab`}
                  onClick={closeGlassScreen}
                >
                  Open <span class="game-bar-host">{new URL(game().url).host}</span>
                  <span class="game-bar-short">game site</span>
                  <span aria-hidden="true"> ↗</span>
                </a>
              </span>
            </header>
            <iframe
              ref={frame}
              class="game-frame"
              src={game().url}
              title={game().name}
              allow="fullscreen; autoplay; gamepad; clipboard-write"
              allowfullscreen
            />
          </section>
        </Portal>
      )}
    </Show>
  );
};

export default GameScreen;
