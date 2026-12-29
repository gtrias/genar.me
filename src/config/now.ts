import { now as brandNow, type BrandNowKind } from '../brand/now.js';
import { BLOG_PATH } from './blog';

// What I am doing now, one dated line each: the `now` command and /var/log/now, the LAST WRITE line of
// the BIOS and the front panel, and the Now section of /classic. The lines come from genar-brand
// (now.yaml); the newest blog post joins them as the writing line, so the log never says less than the
// blog does. Pure: the terminal passes the post from a build-time module (virtual:latest-post), the
// classic page from vite.config.ts.

/** The newest post, as vite.config.ts reads it from the blog's frontmatter. date is YYYY-MM-DD */
export interface LatestPost {
  slug: string;
  title: string;
  date: string;
}

export type NowKind = BrandNowKind | 'writing';

export interface NowEntry {
  kind: NowKind;
  /** YYYY-MM-DD */
  date: string;
  text: string;
  url?: string;
}

export const NOW_LOG_PATH = '/var/log/now';

/** Oldest first: the last line is the LAST WRITE */
export const nowLog = (post?: LatestPost): NowEntry[] => {
  const writing: NowEntry[] = post
    ? [{ kind: 'writing', date: post.date, text: post.title, url: `${BLOG_PATH}${post.slug}/` }]
    : [];
  // Stable sort: on the same day a line from now.yaml counts as newer than the post
  return [...writing, ...brandNow].sort((a, b) => a.date.localeCompare(b.date));
};

const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** Dec 29, 2026 */
export const dayLabel = (date: string) => dayFormat.format(new Date(`${date}T00:00:00Z`));
