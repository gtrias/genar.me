// The site has two homes: the terminal at / and the classic page at /classic. The switch at the top of
// each, and the `classic` command, remember the visitor's choice so / takes them back to it. The
// inline script in index.html reads the same key before anything renders: keep the two in sync.
export type Home = 'terminal' | 'classic';

export const HOME_KEY = 'genar-home';
export const CLASSIC_PATH = '/classic';
export const TERMINAL_PATH = '/';

export const rememberHome = (home: Home) => {
  try {
    localStorage.setItem(HOME_KEY, home);
  } catch {
    // Storage blocked: the switch still navigates, it just isn't remembered
  }
};
