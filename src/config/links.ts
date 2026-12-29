import { identity, type BrandLink } from '../brand/identity.js';
import { BLOG_PATH, WRITING_IDS } from './blog';

// Links come from genar-brand (identity.yaml); edit them there, not here. The writing is the blog on
// this site, so its link is ours.

export interface SiteLink extends BrandLink {
  text: string;
}

export const socialLinks: SiteLink[] = identity.links
  .filter((l) => !WRITING_IDS.has(l.id))
  .map((l) => ({ ...l, text: l.display ?? l.label }));

export const writingLink: SiteLink = { id: 'blog', label: 'Blog', url: BLOG_PATH, text: 'Articles' };
