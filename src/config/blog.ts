import { identity } from '../brand/identity.js';

// The blog lives on this site, at /blog (an Astro build from blog/, deployed with the terminal home).
// genar-brand's writing link and project still name the old address; on this site they lead to the blog.
export const BLOG_PATH = '/blog/';
export const BLOG_URL = new URL(BLOG_PATH, identity.site).href;

// Ids genar-brand uses for the writing, before and after it moved here
export const WRITING_IDS = new Set(['fika', 'blog']);

// Links that stay on this site open in the same tab: it is another room of the same house
export const isOnSite = (url: string) => url.startsWith('/');
