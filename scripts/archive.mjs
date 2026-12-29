// Refreshes the systems shown in the Archive section, from a checkout of the collection:
//
//   npm run archive [-- <path to the checkout>]      (default: ~/src/fake-os)
//
// Shows the systems in KEEP, then the newest ones that are already online. Writes src/config/archive.json
// and the pictures in public/archive/; commit both.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { projects } from '../src/brand/projects.js';

const KEEP = ['2001-hal-9000', 'kitt-dash', 'eva-magi'];
const NEWEST = 3;

const root = join(import.meta.dirname, '..');
const collection = process.argv[2] ?? join(homedir(), 'src/fake-os');
const site = projects.find((p) => p.id === 'fiction-os').url;

// One system per line, the newest last
const all = readFileSync(join(collection, 'systems.jsonl'), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
const kept = KEEP.map((slug) => {
  const system = all.find((s) => s.slug === slug);
  if (!system) throw new Error(`${slug} is not in the collection: change KEEP`);
  return system;
});

// The checkout can be ahead of the site: a system that isn't online yet waits for the next run
const isOnline = async ({ slug }) => (await fetch(new URL(`${slug}/`, site), { method: 'HEAD' })).status === 200;
const newest = [];
for (const system of all.filter((s) => !KEEP.includes(s.slug)).reverse()) {
  if (newest.length === NEWEST) break;
  if (await isOnline(system)) newest.push(system);
}
const chosen = [...kept, ...newest];

const pictures = join(root, 'public/archive');
rmSync(pictures, { recursive: true, force: true });
mkdirSync(pictures);
for (const { slug } of chosen) copyFileSync(join(collection, 'thumbs', `${slug}.webp`), join(pictures, `${slug}.webp`));
const entries = chosen.map(({ slug, system, work, years }) => ({ slug, system, work, years }));
writeFileSync(join(root, 'src/config/archive.json'), `${JSON.stringify(entries, null, 2)}\n`);
console.log(entries.map((s) => `${s.system} (${s.work}, ${s.years})`).join('\n'));
