import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { identity } from '../../../src/brand/identity.js';
import { getPosts, postUrl } from '../lib/posts';

export async function GET(context: APIContext) {
  const posts = await getPosts();
  return rss({
    title: `${identity.shortName}: blog`,
    description: identity.bio.short,
    site: new URL(import.meta.env.BASE_URL, context.site).href,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.description ?? post.data.excerpt,
      link: postUrl(post),
    })),
    customData: '<language>en</language>',
  });
}
