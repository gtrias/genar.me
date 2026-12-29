import { projects } from '../brand/projects.js';
import { BLOG_PATH } from './blog';
import systems from './archive.json';

// The collection of fictional operating systems has its own section, so it is left out of the projects.
// Its name, tagline and address come from genar-brand; edit them there, not here.
const ARCHIVE_ID = 'fiction-os';

export const archive = projects.find((p) => p.id === ARCHIVE_ID);
// The writing is the blog on this site, whatever address genar-brand still gives it
export const projectsOutsideArchive = projects
  .filter((p) => p.id !== ARCHIVE_ID)
  .map((p) => (p.kind === 'writing' ? { ...p, id: 'blog', name: 'Blog', url: BLOG_PATH } : p));

// The few systems the section shows, written by `npm run archive` (scripts/archive.mjs) together with
// their pictures in public/archive/: never edit archive.json by hand.
export const archiveSystems = systems.map(({ slug, system, work, years }) => ({
  name: system,
  from: `${work}, ${years}`,
  url: new URL(`${slug}/`, archive?.url).href,
  shot: `/archive/${slug}.webp`,
}));
