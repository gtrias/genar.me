import { For, Show } from 'solid-js';
import type { BrandProject, BrandProjectKind } from '../brand/projects.js';
import { projectsOutsideArchive as projects } from '../config/archive';
import { isOnSite } from '../config/blog';
import { findGame, openGameTab, playsInGlass } from '../config/games';
import { SHELVES, SHOWCASE, type Shelf } from '../config/showcase';
import GlassScreen, { GroupTitle } from './GlassScreen';

// Headings for the kinds listed as plain text under the shelves
const KIND_TITLES: Record<Exclude<BrandProjectKind, 'product'>, string> = {
  oss: 'Open source',
  writing: 'Writing',
};

const shelfOf = (project: BrandProject): Shelf => SHOWCASE[project.id]?.shelf ?? 'apps';

// Products on picture shelves (games apart from apps), then the rest as text; each in the order
// projects.yaml first lists it
const products = projects.filter((p) => p.kind === 'product');
const shelves = [...new Set(products.map(shelfOf))].map((shelf) => ({
  shelf,
  ...SHELVES[shelf],
  items: products.filter((p) => shelfOf(p) === shelf),
}));
const lists = [...new Set(projects.map((p) => p.kind))]
  .filter((kind): kind is keyof typeof KIND_TITLES => kind !== 'product')
  .map((kind) => ({ title: KIND_TITLES[kind], items: projects.filter((p) => p.kind === kind) }));

// "Open source" → "open-source", for the section anchors the index links to
const slug = (title: string) => title.toLowerCase().replace(/\s+/g, '-');

// Dashed rule, longer than any screen is wide: CSS cuts it at the edge of the text area
const SEPARATOR = '┄'.repeat(160);

/**
 * The projects shown on the glass in place of the terminal, for visitors who don't use a shell: games
 * and apps as screenshots, phosphor-tinted until pointed at, each one a single link with its Play or
 * Try button; open source and writing as plain links below.
 */
const ProjectsScreen = () => (
  <GlassScreen id="projects" title="Projects">
    <ul class="crt-projects-index" aria-label="Sections">
      <For each={[...shelves, ...lists]}>
        {(group) => (
          <li>
            <a href={`#projects-${slug(group.title)}`}>{group.title}</a>
            <span> {group.items.length}</span>
          </li>
        )}
      </For>
    </ul>
    <For each={shelves}>
      {(group) => (
        <section id={`projects-${slug(group.title)}`} class="crt-projects-group" aria-label={group.title}>
          <GroupTitle title={group.title} />
          <ul class="crt-projects-shelf">
            <For each={group.items}>
              {(project) => (
                <li>
                  {/* A game that plays in the glass opens there, as its name typed in the shell does;
                      on a phone it takes a new tab after all */}
                  <a
                    class="crt-projects-card"
                    {...(findGame(project.id)?.embed
                      ? { href: `#play/${project.id}` }
                      : { href: project.url, target: '_blank', rel: 'noopener noreferrer' })}
                    onClick={(event) => {
                      const game = findGame(project.id);
                      if (!game?.embed || playsInGlass(game)) return;
                      event.preventDefault();
                      openGameTab(game);
                    }}
                  >
                    <span class="crt-projects-shot">
                      <Show when={SHOWCASE[project.id]}>
                        {(entry) => (
                          <img src={entry().shot} alt="" width="640" height="400" loading="lazy" decoding="async" />
                        )}
                      </Show>
                    </span>
                    <span class="crt-projects-name">{project.name}</span>
                    <span class="crt-projects-tagline">{project.tagline}</span>
                    <span class="crt-projects-action">
                      <span aria-hidden="true">▶ </span>
                      {group.action}
                    </span>
                  </a>
                </li>
              )}
            </For>
          </ul>
        </section>
      )}
    </For>
    <For each={lists}>
      {(group) => (
        <section id={`projects-${slug(group.title)}`} class="crt-projects-group" aria-label={group.title}>
          <GroupTitle title={group.title} />
          <ul>
            <For each={group.items}>
              {(project, i) => (
                <li>
                  <Show when={i() > 0}>
                    <div class="crt-projects-sep" aria-hidden="true">
                      {SEPARATOR}
                    </div>
                  </Show>
                  <a
                    href={project.url}
                    target={isOnSite(project.url) ? undefined : '_blank'}
                    rel={isOnSite(project.url) ? undefined : 'noopener noreferrer'}
                  >
                    <span aria-hidden="true">› </span>
                    {project.name}
                    <Show when={!isOnSite(project.url)}>
                      <span aria-hidden="true"> ↗</span>
                    </Show>
                  </a>
                  <p>{project.tagline}</p>
                </li>
              )}
            </For>
          </ul>
        </section>
      )}
    </For>
  </GlassScreen>
);

export default ProjectsScreen;
