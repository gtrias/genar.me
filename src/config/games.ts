import frames from 'virtual:game-frames';
import { projectsOutsideArchive } from './archive';
import { SHOWCASE } from './showcase';

// The games: the products on the Games shelf of src/config/showcase.ts, named and linked by genar-brand.
// They live in /usr/games of the shell and run by name; a new game on the shelf shows up there on its own.
export interface Game {
  id: string;
  name: string;
  url: string;
  // Plays inside the glass: its site lets genar.me frame it, as the build found (vite.config.ts). The
  // others open in a new tab.
  embed: boolean;
}

export const GAMES: readonly Game[] = projectsOutsideArchive
  .filter((p) => p.kind === 'product' && SHOWCASE[p.id]?.shelf === 'games')
  .map((p) => ({ id: p.id, name: p.name, url: p.url, embed: frames[p.id] ?? false }));

export const findGame = (id: string) => GAMES.find((game) => game.id === id);

/** Opens a game that won't play in the glass in a new tab; false when the browser blocked it. */
export const openGameTab = (game: Game) => {
  const tab = window.open(game.url, '_blank');
  if (tab) tab.opener = null;
  return tab !== null;
};

