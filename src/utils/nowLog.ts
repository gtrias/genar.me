import type { Terminal } from '@xterm/xterm';
import { latestPost } from 'virtual:latest-post';
import { nowLog, type NowEntry } from '../config/now';

// The now log as the terminal shows it: the BIOS line, the front panel strip, `now`, `tail -f` and
// `cat /var/log/now` all read this one list.
export const NOW = nowLog(latestPost);
export const LAST_WRITE: NowEntry | undefined = NOW[NOW.length - 1];

const KIND_WIDTH = Math.max(...NOW.map((e) => e.kind.length));

// Words of `text` in lines of at most `width` columns (a longer word gets a line of its own)
const wrap = (text: string, width: number) =>
  text.split(' ').reduce<string[]>((lines, word) => {
    const last = lines[lines.length - 1];
    if (last !== undefined && last.length + 1 + word.length <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
    return lines;
  }, []);

/**
 * 2026-12-29 building Age of Slop: ..., the text an OSC 8 link when the line has one. Given the
 * terminal's width, a long text wraps between words and under itself, not under the date.
 */
export const nowLine = (entry: NowEntry, link = true, cols = Infinity) => {
  const prefix = `${entry.date} ${entry.kind.padEnd(KIND_WIDTH)} `;
  const href = link && entry.url ? new URL(entry.url, window.location.href).href : undefined;
  return wrap(entry.text, Math.max(12, cols - prefix.length))
    .map((part, i) => {
      const text = href ? `\x1b]8;;${href}\x07${part}\x1b]8;;\x07` : part;
      const lead = i === 0 ? `${entry.date} \x1b[90m${entry.kind.padEnd(KIND_WIDTH)}\x1b[0m ` : ' '.repeat(prefix.length);
      return lead + text;
    })
    .join('\r\n');
};

const LINE_PAUSE_MS = 320;

/**
 * Writes the log a line at a time, like a log being followed. Any key shows the rest at once; with
 * `follow` the command then keeps following until a key stops it (^C), as tail -f does. The terminal
 * swallows keys while a command runs, so the key that stops it is not typed at the prompt.
 */
export const typeNowLog = (terminal: Terminal, follow: boolean) =>
  new Promise<void>((resolve) => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let next = 0;
    let timer: number | undefined;
    let following = false;
    const done = () => {
      window.clearTimeout(timer);
      keys.dispose();
      resolve();
    };
    const writeRest = () => {
      while (next < NOW.length) terminal.write(nowLine(NOW[next++], true, terminal.cols) + '\r\n');
      if (!follow) return done();
      following = true;
      terminal.write('\x1b[90mFollowing. Any key stops.\x1b[0m\r\n');
    };
    const keys = terminal.onData(() => {
      if (following) {
        terminal.write('^C\r\n');
        done();
      } else {
        window.clearTimeout(timer);
        writeRest();
      }
    });
    const step = () => {
      if (next >= NOW.length) return writeRest();
      terminal.write(nowLine(NOW[next++], true, terminal.cols) + '\r\n');
      timer = window.setTimeout(step, LINE_PAUSE_MS);
    };
    if (still) writeRest();
    else step();
  });
