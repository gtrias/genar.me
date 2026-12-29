import { readdirSync, readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';
import solidPlugin from 'vite-plugin-solid';
import devtools from 'solid-devtools/vite';
import { identity } from './src/brand/identity.js';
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
      };
    })
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}

// Writes the classic page's content (src/classic/render.ts) into classic.html
function classicHtml(): Plugin {
  return {
    name: 'classic-html',
    transformIndexHtml: (html) =>
      html.replace('<!--classic:head-->', classicHead()).replace('<!--classic:body-->', classicBody(blogPosts())),
  };
}

export default defineConfig({
  plugins: [devtools(), solidPlugin(), tailwindcss(), brandHtml(), classicHtml()],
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
