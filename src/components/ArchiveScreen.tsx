import { For, Show } from 'solid-js';
import { archive, archiveSystems } from '../config/archive';
import GlassScreen, { GroupTitle } from './GlassScreen';

/**
 * The collection of fictional operating systems: what it is, the link to all of it, and a few of its
 * systems, each picture opening that one. The links open in the same tab, as another room of the same
 * house: the Back button returns here.
 */
const ArchiveScreen = () => (
  <Show when={archive}>
    {(collection) => (
      <GlassScreen id="archive" title="Archive">
        <section class="crt-projects-group crt-archive-intro" aria-label={collection().name}>
          <GroupTitle title={collection().name} />
          <p>{collection().tagline}</p>
          <p>
            Each one has a sheet that says what comes from a source and what is a guess. They are fan tributes: the
            names and works belong to their owners.
          </p>
          <a class="crt-projects-action" href={collection().url}>
            <span aria-hidden="true">▶ </span>
            Browse the collection
          </a>
        </section>
        <section class="crt-projects-group" aria-label="Some of them">
          <GroupTitle title="Some of them" />
          <ul class="crt-projects-shelf crt-archive-shelf">
            <For each={archiveSystems}>
              {(system) => (
                <li>
                  <a class="crt-projects-card" href={system.url}>
                    <span class="crt-projects-shot">
                      <img src={system.shot} alt="" width="480" height="288" loading="lazy" decoding="async" />
                    </span>
                    <span class="crt-projects-name">{system.name}</span>
                    <span class="crt-projects-tagline">{system.from}</span>
                  </a>
                </li>
              )}
            </For>
          </ul>
        </section>
      </GlassScreen>
    )}
  </Show>
);

export default ArchiveScreen;
