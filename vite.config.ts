import { readdirSync, readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';
import solidPlugin from 'vite-plugin-solid';
import devtools from 'solid-devtools/vite';
import { identity } from './src/brand/identity.js';
import { projects } from './src/brand/projects.js';
import { SHOWCASE } from './src/config/showcase';
import { classicBody, classicHead, type PostSummary } from './src/classic/render';

// Fills %brand.*% placeholders in index.html so metadata never drifts from genar-brand.
function brandHtml(): Plugin {
  const values: Record<string, string> = {
    name: identity.name,
    bio: identity.intro.join(' '),
    site: identity.site,
    thesis: identity.thesis,
  };
  return {
    name: 'brand-html',
    transformIndexHtml: (html) =>
      html.replace(/%brand\.(\w+)%/g, (match, key: string) => {
        if (!(key in values)) throw new Error(`index.html: unknown placeholder ${match}`);
        return values[key].replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      }),
  };
}

// The blog's posts (blog/src/content/posts/<slug>.mdx), newest first, from their frontmatter: one
// `key: value` per line, strings JSON-quoted (the schema is blog/src/content.config.ts)
const POSTS_DIR = new URL('./blog/src/content/posts/', import.meta.url);

function blogPosts(): PostSummary[] {
  return readdirSync(POSTS_DIR)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => {
      const frontmatter = readFileSync(new URL(file, POSTS_DIR), 'utf8').split(/^---$/m)[1];
      const data: Record<string, string> = {};
      for (const line of frontmatter.trim().split('\n')) {
        const [, key, value] = line.match(/^(\w+):\s*(.*)$/) ?? [];
        if (key) data[key] = value.startsWith('"') ? JSON.parse(value) : value;
      }
      return {
        slug: file.slice(0, -'.mdx'.length),
        title: data.title,
        summary: data.description ?? data.excerpt,
        date: new Date(data.date),
        project: data.project,
      };
    })
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}

// The newest post for the terminal's now log (src/config/now.ts), as `virtual:latest-post`
function latestPostModule(): Plugin {
  const id = 'virtual:latest-post';
  return {
    name: 'latest-post',
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    load(resolved) {
      if (resolved !== `\0${id}`) return;
      const [post] = blogPosts();
      const latestPost = post && { slug: post.slug, title: post.title, date: post.date.toISOString().slice(0, 10) };
      return `export const latestPost = ${JSON.stringify(latestPost)};`;
    },
  };
}

// Writes the classic page's content (src/classic/render.ts) into classic.html
function classicHtml(): Plugin {
  return {
    name: 'classic-html',
    transformIndexHtml: (html) =>
      html.replace('<!--classic:head-->', classicHead()).replace('<!--classic:body-->', classicBody(blogPosts())),
  };
}

/**
 * Whether a page lets genar.me show it in a frame, from the headers it answers with: CSP frame-ancestors
 * decides when present (browsers then ignore X-Frame-Options), else any X-Frame-Options refuses.
 */
const frameableBy = (headers: Headers, site: string) => {
  const csp = headers.get('content-security-policy') ?? '';
  const directive = csp
    .split(/[;,]/)
    .map((part) => part.trim().split(/\s+/))
    .find(([name]) => name.toLowerCase() === 'frame-ancestors');
  if (!directive) return !headers.has('x-frame-options');
  const { host, protocol } = new URL(site);
  return directive.slice(1).some((source) => {
    if (source === '*') return true;
    const match = source.match(/^(?:(https?):\/\/)?(\*\.)?([^/:]+)/i);
    if (!match) return false;
    const [, scheme, wildcard, sourceHost] = match;
    if (scheme && `${scheme}:` !== protocol) return false;
    return wildcard ? host.endsWith(`.${sourceHost}`) : host === sourceHost.toLowerCase();
  });
};

const GAME_FRAMES = 'virtual:game-frames';

// Which games may play inside the glass, asked of their sites when the site is built: a game whose site
// starts allowing genar.me to frame it plays inside the glass from the next build on, with no change
// here. A site that can't be reached counts as refusing, so the game still opens, in a new tab.
function gameFrames(): Plugin {
  const games = projects.filter((p) => SHOWCASE[p.id]?.shelf === 'games');
  const probe = async (url: string) => {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
      return frameableBy(response.headers, identity.site);
    } catch (error) {
      console.warn(`game-frames: ${url} unreachable, it will open in a new tab (${error})`);
      return false;
    }
  };
  return {
    name: 'game-frames',
    resolveId: (id) => (id === GAME_FRAMES ? `\0${GAME_FRAMES}` : undefined),
    async load(id) {
      if (id !== `\0${GAME_FRAMES}`) return;
      const entries = await Promise.all(games.map(async (game) => [game.id, await probe(game.url)] as const));
      return `export default ${JSON.stringify(Object.fromEntries(entries))};`;
    },
  };
}

export default defineConfig({
  plugins: [devtools(), solidPlugin(), tailwindcss(), brandHtml(), classicHtml(), gameFrames(), latestPostModule()],
  server: {
    port: 3000,
  },
  build: {
    target: 'esnext',
    // Two pages: the terminal at / and the classic page at /classic
    rollupOptions: {
      input: { main: 'index.html', classic: 'classic.html' },
    },
  },
});
