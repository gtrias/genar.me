import { LAST_WRITE } from '../utils/nowLog';

/**
 * The BIOS POST sequence typed onto the phosphor at boot: page load and every power-button on.
 * `pauseMs` is the delay after the line is written, so pacing reads like a 1979 self-test.
 */
export interface BiosLine {
  text: string;
  pauseMs: number;
}

export const BIOS_LINES: BiosLine[] = [
  { text: 'GEAR BIOS v1.79 (C) 1979 Genar Systems', pauseMs: 450 },
  { text: 'Memory test ... 64K OK', pauseMs: 300 },
  { text: 'Keyboard .... OK', pauseMs: 250 },
  { text: 'Video ....... OK', pauseMs: 300 },
  // The newest line of the now log (src/config/now.ts), written at build
  ...(LAST_WRITE ? [{ text: `Last write .. ${LAST_WRITE.date} ${LAST_WRITE.text}`, pauseMs: 500 }] : []),
  { text: 'Booting shell', pauseMs: 450 },
];
