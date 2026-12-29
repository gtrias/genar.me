import type { Game } from './games';

// What the shell prints while a game starts, like a game launched from a Linux terminal, and the pause
// after each line. Any key skips the rest.
export const launchLines = (game: Game) => [
  { text: `${game.id}: loading ${game.name}...`, pauseMs: 260 },
  { text: '\x1b[90m  ld.so: linking libphosphor.so.1\x1b[0m', pauseMs: 180 },
  { text: '\x1b[90m  snd: /dev/dsp ready, 22050 Hz\x1b[0m', pauseMs: 180 },
  { text: `\x1b[90m  net: ${new URL(game.url).host} ... connected\x1b[0m`, pauseMs: 320 },
  { text: `${game.id}: starting`, pauseMs: 360 },
];
