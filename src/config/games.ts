import { projectsOutsideArchive } from './archive';
import { SHOWCASE } from './showcase';

// The games: the products on the Games shelf of src/config/showcase.ts, named and linked by genar-brand.
// They live in /usr/games of the shell and run by name; a new game on the shelf shows up there on its own.
export interface Game {
  id: string;
  name: string;
  url: string;
  // Plays inside the glass; false for a site that refuses to be framed (X-Frame-Options, frame-ancestors)
  embed: boolean;
}

export const GAMES: readonly Game[] = projectsOutsideArchive
  .filter((p) => p.kind === 'product' && SHOWCASE[p.id]?.shelf === 'games')
  .map((p) => ({ id: p.id, name: p.name, url: p.url, embed: SHOWCASE[p.id]?.embed !== false }));

export const findGame = (id: string) => GAMES.find((game) => game.id === id);

/** Opens a game that won't play in the glass in a new tab; false when the browser blocked it. */
export const openGameTab = (game: Game) => {
  const tab = window.open(game.url, '_blank');
  if (tab) tab.opener = null;
  return tab !== null;
};

// A phone's glass is too small to play on: there every game opens in a new tab
const narrow = () => window.matchMedia('(max-width: 639px)').matches;

/** Whether the game plays inside the glass here, rather than in a new tab */
export const playsInGlass = (game: Game) => game.embed && !narrow();
