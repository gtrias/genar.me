import { Show, type ParentProps } from 'solid-js';
import { PHOSPHOR } from '../config/phosphor';
import { SCREEN_INSET } from '../config/screen';
import { closeGlassScreen, glassScreen, type GlassScreen as GlassScreenId } from '../state/glassScreen';

// ASCII rule, longer than any screen is wide: CSS cuts it at the edge of the text area
const RULE = '─'.repeat(160);

// "── APPS ─────": the rule runs to the edge and is cut there. No-break spaces, since flex items
// drop their edge spaces
export const GroupTitle = (props: { title: string }) => (
  <h3>
    <span aria-hidden="true">{'──\u00a0'}</span>
    {props.title}
    <span class="crt-projects-rule" aria-hidden="true">
      {'\u00a0' + RULE}
    </span>
  </h3>
);

/**
 * A screen of plain HTML on the glass in place of the terminal, for visitors who don't use a shell.
 * The terminal keeps running underneath and comes back on Esc or "Back to terminal".
 */
const GlassScreen = (props: ParentProps<{ id: GlassScreenId; title: string }>) => (
  <Show when={glassScreen() === props.id}>
    <section
      id={`${props.id}-screen`}
      class="crt-projects"
      aria-labelledby="glass-screen-title"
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
      <div class="crt-projects-body" style={SCREEN_INSET}>
        <header class="crt-projects-header">
          <h2 id="glass-screen-title" tabindex="-1" ref={(el) => queueMicrotask(() => el.focus())}>
            {props.title}
          </h2>
          <button type="button" class="crt-projects-back" onClick={closeGlassScreen}>
            ‹ Back to terminal
          </button>
        </header>
        {props.children}
      </div>
    </section>
  </Show>
);

export default GlassScreen;
