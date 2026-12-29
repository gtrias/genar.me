import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One MDX file per post; the file name is the URL: src/content/posts/<slug>.mdx -> /blog/<slug>/
const posts = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    // Subtitle shown under the title, when the post has one
    description: z.string().optional(),
    // Plain-text summary for the index, the feed and link previews
    excerpt: z.string(),
    date: z.coerce.date(),
    // Image under blog/public used for the index and link previews
    cover: z.string().optional(),
    // Where the post was first published, for posts moved from genar.fika.bar
    fika: z.string().url().optional(),
    // genar-brand project id the post tells how it was made: its card on /classic gets "Read how" here,
    // and the post ends with the way to the project
    project: z.string().optional(),
  }),
});

export const collections = { posts };
