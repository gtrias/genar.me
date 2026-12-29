import { Show } from 'solid-js';
import { PHOSPHOR } from '../config/phosphor';
import { SCREEN_INSET } from '../config/screen';
import { closeGlassScreen, playingGame } from '../state/glassScreen';

/**
 * A game playing in the glass (#play/<id>), launched from the shell or a Play button. The game takes
 * the keyboard, so Esc only returns once focus is out of it: the bar's "Back to terminal" always does.
 */
const GameScreen = () => (
  <Show when={playingGame()}>
    {(game) => (
      <section
        id="game-screen"
        class="crt-projects crt-game"
        aria-label={game().name}
        style={{
          '--phosphor-bg': PHOSPHOR.background,
          '--phosphor-fg': PHOSPHOR.glass,
          '--phosphor-dim': PHOSPHOR.dim,
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return;
          event.stopPropagation();
          closeGlassScreen();
        }}
      >
        <div class="crt-game-body" style={SCREEN_INSET}>
          <header class="crt-projects-header crt-game-header">
            <h2>
              <span aria-hidden="true">▶ </span>
              {game().name}
            </h2>
            <span class="crt-game-actions">
              <a href={game().url} target="_blank" rel="noopener noreferrer" onClick={closeGlassScreen}>
                New tab<span aria-hidden="true"> ↗</span>
              </a>
              <button type="button" class="crt-projects-back" onClick={closeGlassScreen}>
                ‹ Back to terminal
              </button>
            </span>
          </header>
          <iframe
            class="crt-game-frame"
            src={game().url}
            title={game().name}
            allow="fullscreen; autoplay; gamepad; clipboard-write"
            ref={(el) => queueMicrotask(() => el.focus())}
          />
        </div>
      </section>
    )}
  </Show>
);

export default GameScreen;
