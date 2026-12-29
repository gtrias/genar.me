import type { Terminal } from '@xterm/xterm';
import { openGameTab, playsInGlass, type Game } from '../config/games';
import { launchLines } from '../config/launch';
import { openGlassScreen } from '../state/glassScreen';
import { setLaunchSkip } from '../state/launch';

const sleep = (ms: number, skipped: Promise<void>) =>
  Promise.race([new Promise<void>((resolve) => window.setTimeout(resolve, ms)), skipped]);

/**
 * Runs a game from the shell. One that plays in the glass (src/config/games.ts) types its launch lines (any key skips them)
 * and takes the screen; one that refuses to be framed, or any on a phone, opens in a new tab right away, while the key
 * press still counts as the visitor's (a tab opened after a delay would be blocked), and says so.
 */
export const launchGame = async (game: Game, terminal?: Terminal): Promise<string> => {
  const lines = launchLines(game);
  if (!playsInGlass(game)) {
    const opened = openGameTab(game);
    const said = lines.map((line) => line.text).join('\n');
    const why = game.embed ? 'this screen is too small for it' : "it won't run inside this screen";
    return opened
      ? `${said}\n${game.id}: ${why}; opened in a new tab.\n`
      : `${said}\n${game.id}: ${why}, and the browser blocked the new tab: ${game.url}\n`;
  }

  let skip!: () => void;
  const skipped = new Promise<void>((resolve) => (skip = resolve));
  setLaunchSkip(skip);
  let done = false;
  void skipped.then(() => (done = true));
  try {
    for (const line of lines) {
      terminal?.write(line.text + '\r\n');
      if (!done) await sleep(line.pauseMs, skipped);
    }
  } finally {
    setLaunchSkip(null);
  }
  openGlassScreen(`play/${game.id}`);
  return `${game.id}: playing on the screen. "Back to terminal" returns.\n`;
};
