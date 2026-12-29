import { identity } from '../brand/identity.js';
import { projectsOutsideArchive as projects } from '../config/archive';
import { BLOG_PATH } from '../config/blog';
import { CLASSIC_PATH, TERMINAL_PATH } from '../config/home';
import { socialLinks } from '../config/links';
import { dayLabel, NOW_LOG_PATH, nowLog, type NowEntry } from '../config/now';
import { PHOSPHOR } from '../config/phosphor';
import { SHELVES, SHOWCASE, type Shelf } from '../config/showcase';

// The classic page (classic.html) as plain HTML, written at build time by vite.config.ts from genar-brand
// and the site's own config, so it reads without JavaScript and never drifts from the terminal. Its
// script (main.ts) only wires the switches.

const KIND: Record<Shelf, string> = { apps: 'App', games: 'Game' };
// How many of the newest posts the Writing section lists
const LATEST_POSTS = 3;

/** A blog post as the Writing section lists it (read from the blog's frontmatter by vite.config.ts) */
export interface PostSummary {
  slug: string;
  title: string;
  summary: string;
  date: Date;
  /** genar-brand project id the post tells how it was made */
  project?: string;
}

const postDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

const esc = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const pad = (n: number) => String(n).padStart(2, '0');

// github.com/gtrias for a profile address, just the host for a longer one
const shortUrl = (url: string) => {
  const { host, pathname } = new URL(url);
  const segments = pathname.split('/').filter(Boolean);
  return host.replace(/^www\./, '') + (segments.length === 1 ? `/${segments[0]}` : '');
};

const products = projects.filter((p) => p.kind === 'product');
const openSource = projects.filter((p) => p.kind === 'oss');
// The first sentence of the medium bio: the rest repeats the hero's last line
const contactLine = identity.bio.medium.split(/(?<=\.)\s/)[0];

/** Phosphor colours as CSS variables, from the same values the terminal uses */
export const classicHead = () =>
  `<style>:root{--phosphor-bg:${PHOSPHOR.background};--phosphor-fg:${PHOSPHOR.foreground};` +
  `--phosphor-glass:${PHOSPHOR.glass};--phosphor-cursor:${PHOSPHOR.cursor};--phosphor-dim:${PHOSPHOR.dim}}</style>`;

const themeSwitch = (extraClass = '') => `
<button type="button" class="switch theme-switch${extraClass}" data-theme-switch aria-label="Light theme" aria-pressed="false">
  <span class="switch-knob" aria-hidden="true"></span>
  <span class="switch-cell on"><span class="switch-lamp" aria-hidden="true"></span>Dark</span>
  <span class="switch-cell"><span class="switch-lamp" aria-hidden="true"></span>Light</span>
</button>`;

const homeSwitch = (id = '') => `
<a class="switch" ${id ? `id="${id}" ` : ''}href="${TERMINAL_PATH}" data-home-switch aria-label="Switch to the terminal version">
  <span class="switch-knob" aria-hidden="true"></span>
  <span class="switch-cell on"><span class="switch-lamp" aria-hidden="true"></span>Classic</span>
  <span class="switch-cell"><span class="switch-lamp" aria-hidden="true"></span>Terminal</span>
</a>`;

// Two doors on each card: Try (or Play) the product, and Read how when a post tells how it was made
const card = (p: (typeof products)[number], readHow?: PostSummary) => {
  const show = SHOWCASE[p.id];
  const shelf = show?.shelf ?? 'apps';
  const action = SHELVES[shelf].action;
  const shot = show
    ? `<div class="shot"><img src="${show.shot}" width="640" height="400" loading="lazy" alt="Screenshot of ${esc(p.name)}"></div>`
    : `<div class="shot shot-empty" aria-hidden="true"><span>${esc(p.name)}</span></div>`;
  const read = readHow
    ? `<a class="read" href="${BLOG_PATH}${readHow.slug}/" aria-label="Read how I made ${esc(p.name)}: ${esc(readHow.title)}">Read how</a>`
    : '';
  return `
<li class="card">
  <a class="shotlink" href="${esc(p.url)}" tabindex="-1" aria-hidden="true">${shot}</a>
  <div class="card-head"><h3>${esc(p.name)}</h3><span class="kind">${KIND[shelf]}</span></div>
  <p>${esc(p.tagline)}</p>
  <div class="doors"><a class="try" href="${esc(p.url)}" aria-label="${action} ${esc(p.name)}">${action}</a>${read}</div>
</li>`;
};

const nowRow = (entry: NowEntry) => {
  const text = entry.url ? `<a href="${esc(entry.url)}">${esc(entry.text)}</a>` : `<span>${esc(entry.text)}</span>`;
  return `<div><dt>${esc(entry.kind)}</dt><dd>${text}</dd><dd><time datetime="${entry.date}">${dayLabel(entry.date)}</time></dd></div>`;
};

// Now: the terminal's now log, newest first, each line with its own date so a stale one shows it
const nowSection = (posts: PostSummary[]) => {
  const newest = posts[0];
  const log = nowLog(newest && { slug: newest.slug, title: newest.title, date: newest.date.toISOString().slice(0, 10) }).reverse();
  if (!log.length) return '';
  return `
  <section class="now" aria-labelledby="now-h">
    <div class="wrap">
      <div class="sechead"><h2 id="now-h">Now</h2><span class="count">Updated ${dayLabel(log[0].date)}</span></div>
      <dl>
        ${log.map(nowRow).join('\n        ')}
      </dl>
      <p class="src"><a href="${TERMINAL_PATH}" data-home-switch>Same log in the terminal: tail -f ${NOW_LOG_PATH}</a></p>
    </div>
  </section>
`;
};

export const classicBody = (posts: PostSummary[]) => `
<a class="skip" href="#main">Skip to content</a>

<header class="masthead">
  <div class="wrap">
    <a class="ident" href="${CLASSIC_PATH}">
      <img src="/genar-avatar-4x.png" width="256" height="256" alt="">
      <span><b>${esc(identity.shortName)}</b><span>${esc(identity.headline)}</span></span>
    </a>
    <div class="tools" id="tools">${themeSwitch()}${homeSwitch()}</div>
  </div>
</header>

<main id="main">
  <div class="hero">
    <div class="wrap">
      <h1>
        <span class="thesis">${esc(identity.thesis)}<span class="dot">.</span></span>
        <span class="h1sub">${esc(identity.name)}, ${esc(identity.headline)}.</span>
      </h1>
      <p class="lede">${esc(identity.bio.short)}</p>
      <p class="prompt">${esc(identity.intro[identity.intro.length - 1])}<span class="caret" aria-hidden="true"></span></p>
    </div>
  </div>

${nowSection(posts)}
  <section aria-labelledby="pillars-h">
    <div class="wrap">
      <div class="sechead"><h2 id="pillars-h">What I do</h2><span class="count">${pad(identity.pillars.length)} areas</span></div>
      <ol class="pillars">
        ${identity.pillars.map((pillar, i) => `<li><span class="num" aria-hidden="true">${pad(i + 1)}</span><h3>${esc(pillar)}</h3></li>`).join('\n        ')}
      </ol>
    </div>
  </section>

  <section aria-labelledby="work-h">
    <div class="wrap">
      <div class="sechead"><h2 id="work-h">Selected work</h2><span class="count">${products.length} projects</span></div>
      <ul class="rail">${products.map((p) => card(p, posts.find((post) => post.project === p.id))).join('')}
      </ul>
      <p class="railhint">Scroll sideways for the rest.</p>
    </div>
  </section>
${
  posts.length
    ? `
  <section aria-labelledby="writing-h">
    <div class="wrap">
      <div class="sechead"><h2 id="writing-h">Writing</h2><span class="count">Latest ${Math.min(LATEST_POSTS, posts.length)} of ${posts.length}</span></div>
      <ul class="posts">
        ${posts
          .slice(0, LATEST_POSTS)
          .map(
            (post) => `<li><a href="${BLOG_PATH}${post.slug}/">
          <time datetime="${post.date.toISOString().slice(0, 10)}">${postDate.format(post.date)}</time>
          <h3>${esc(post.title)}</h3>
          <span class="summary">${esc(post.summary)}</span>
        </a></li>`,
          )
          .join('\n        ')}
      </ul>
      <a class="more" href="${BLOG_PATH}">All writing on the blog →</a>
    </div>
  </section>
`
    : ''
}
  <section aria-labelledby="oss-h">
    <div class="wrap">
      <div class="sechead"><h2 id="oss-h">Open source</h2><span class="count">${openSource.length} repositories</span></div>
      <ul class="oss">
        ${openSource.map((p) => `<li><a href="${esc(p.url)}"><h3>${esc(p.name)}</h3><p>${esc(p.tagline)}</p></a></li>`).join('\n        ')}
      </ul>
    </div>
  </section>

  <section class="contact" aria-labelledby="contact-h">
    <div class="wrap">
      <h2 id="contact-h">Elsewhere<small>${esc(contactLine)}</small></h2>
      <ul class="channels">
        ${socialLinks.map((l) => `<li><a href="${esc(l.url)}">${esc(l.label)}${l.note ? `<span class="note">${esc(l.note)}</span>` : ''}<span class="at">${esc(l.display ?? shortUrl(l.url))}</span></a></li>`).join('\n        ')}
      </ul>
      <p class="colophon"><span>Made by ${esc(identity.shortName)}</span><span>${esc(new URL(identity.site).host)}</span></p>
    </div>
  </section>
</main>

<div class="dock" id="dock">${themeSwitch()}${homeSwitch()}</div>
`;
