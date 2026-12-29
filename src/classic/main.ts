import '@fontsource/jetbrains-mono/300.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/barlow-semi-condensed/800.css';
import './classic.css';
import { rememberHome } from '../config/home';

// The classic page is written as HTML at build time (render.ts); this only wires its switches.

// Dark/Light: the inline script in classic.html set the theme before the first paint, from this key or
// the system's preference. Pressing the switch decides it for good; until then it follows the system.
const THEME_KEY = 'genar-theme';
type Theme = 'dark' | 'light';
const root = document.documentElement;
const systemLight = window.matchMedia('(prefers-color-scheme: light)');
const themeSwitches = document.querySelectorAll<HTMLButtonElement>('[data-theme-switch]');

const showTheme = (theme: Theme) => {
  root.dataset.theme = theme;
  const light = theme === 'light';
  themeSwitches.forEach((button) => {
    button.dataset.pos = light ? 'right' : 'left';
    button.setAttribute('aria-pressed', String(light));
    const [dark, lightCell] = button.querySelectorAll('.switch-cell');
    dark.classList.toggle('on', !light);
    lightCell.classList.toggle('on', light);
  });
};

showTheme(root.dataset.theme === 'light' ? 'light' : 'dark');

themeSwitches.forEach((button) =>
  button.addEventListener('click', () => {
    const next: Theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    showTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Storage blocked: the theme holds for this visit only
    }
  }),
);

systemLight.addEventListener('change', (event) => {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(THEME_KEY);
  } catch {
    // Storage blocked: nothing was stored, so the system decides
  }
  if (stored !== 'light' && stored !== 'dark') showTheme(event.matches ? 'light' : 'dark');
});

// Classic/Terminal: going to the terminal makes it the home again
document.querySelectorAll('[data-home-switch]').forEach((link) =>
  link.addEventListener('click', () => rememberHome('terminal')),
);

// Once the header's switches scroll away, the same pair waits in the bottom-right corner
const tools = document.getElementById('tools');
const dock = document.getElementById('dock');
if (tools && dock) {
  new IntersectionObserver(([entry]) => dock.classList.toggle('show', !entry.isIntersecting), {
    rootMargin: '-8px 0px 0px 0px',
  }).observe(tools);
}
