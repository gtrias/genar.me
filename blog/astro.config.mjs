// The blog at genar.me/blog: a static Astro site built into dist/blog, next to the terminal home
// that Vite builds into dist. Both ship in the same Cloudflare deployment.
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { identity } from '../src/brand/identity.js';

export default defineConfig({
  site: identity.site,
  base: '/blog',
  outDir: '../dist/blog',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  integrations: [mdx(), sitemap()],
  vite: {
    // The prerender bundle runs from dist/blog, where `cookie` would resolve to the old copy hoisted
    // for wrangler (0.7) instead of Astro's own (2.x): bundle Astro's copy in.
    environments: { prerender: { resolve: { noExternal: ['cookie'] } } },
  },
  markdown: {
    // Code is drawn as phosphor on glass (styles/blog.css), not with a syntax theme
    syntaxHighlight: false,
  },
});
