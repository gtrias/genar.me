import { createSignal } from 'solid-js';

/** The screens of plain HTML that can cover the terminal, each with its own panel key and address (#id). */
export type GlassScreen = 'projects' | 'archive';
const SCREENS: readonly GlassScreen[] = ['projects', 'archive'];

const fromAddress = (): GlassScreen | null => SCREENS.find((id) => window.location.hash === `#${id}`) ?? null;

// Which screen is on the glass, if any, shared by the panel's keys and the screens. It lives apart from
// the components so a hot update of any of them keeps one signal (a copy recreated inside a hot-updated
// component module would leave the keys toggling a signal nobody renders).
const [screen, setScreen] = createSignal<GlassScreen | null>(fromAddress());
// Closing hands focus back to whatever opened the screen
let returnFocus: HTMLElement | null = null;

export const glassScreen = screen;

const show = (next: GlassScreen | null) => {
  if (next === screen()) return;
  if (next) returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  setScreen(next);
  // The address names the screen, so a link, a reload or the Back button lands on the same one
  const { pathname, search } = window.location;
  window.history.replaceState(window.history.state, '', `${pathname}${search}${next ? `#${next}` : ''}`);
  if (next) return;
  returnFocus?.focus();
  returnFocus = null;
};

export const closeGlassScreen = () => show(null);

export const toggleGlassScreen = (id: GlassScreen) => show(screen() === id ? null : id);

window.addEventListener('hashchange', () => show(fromAddress()));
