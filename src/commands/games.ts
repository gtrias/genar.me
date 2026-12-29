import { GAMES } from '../config/games';
import type { Command } from './types';

// The games in /usr/games, with how to run them
const gamesCommand: Command = {
  metadata: {
    name: 'games',
    description: 'List the games in /usr/games',
    usage: 'games',
  },

  async execute() {
    const width = Math.max(...GAMES.map((game) => game.id.length));
    const lines = GAMES.map((game) => `  ${game.id.padEnd(width)}   ${game.name}`);
    return { output: `${lines.join('\n')}\n\nType a game's name to play it.\n`, exitCode: 0 };
  },
};

export default gamesCommand;
