import { createSignal } from 'solid-js';
import { GAMES } from '../config/games';

/**
 * The screens that can cover the terminal, each with its own address (#id): the two of plain HTML
 * with their panel keys, and a game playing in the glass (#play/<game>).
 */
export type GlassScreen = 'projects' | 'archive' | `play/${string}`;
const SCREENS: readonly GlassScreen[] = [
  'projects',
  'archive',
  ...GAMES.filter((game) => game.embed).map((game) => `play/${game.id}` as const),
];

const fromAddress = (): GlassScreen | null => SCREENS.find((id) => window.location.hash === `#${id}`) ?? null;

// Which screen is on the glass, if any, shared by the panel's keys and the screens. It lives apart from
// the components so a hot update of any of them keeps one signal (a copy recreated inside a hot-updated
// component module would leave the keys toggling a signal nobody renders).
const [screen, setScreen] = createSignal<GlassScreen | null>(fromAddress());
// Closing hands focus back to whatever opened the screen
let returnFocus: HTMLElement | null = null;

export const glassScreen = screen;

/** The game playing in the glass, if any */
export const playingGame = () => {
  const id = screen();
  return id?.startsWith('play/') ? GAMES.find((game) => `play/${game.id}` === id) : undefined;
};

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

export const openGlassScreen = (id: GlassScreen) => show(id);

export const toggleGlassScreen = (id: GlassScreen) => show(screen() === id ? null : id);

window.addEventListener('hashchange', () => show(fromAddress()));
