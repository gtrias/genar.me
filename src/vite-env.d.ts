/// <reference types="vite/client" />

declare module '*.vert?raw' {
  const content: string;
  export default content;
}

declare module '*.frag?raw' {
  const content: string;
  export default content;
}


// Which games' sites let genar.me frame them, by id (vite.config.ts asks them at build time)
declare module 'virtual:game-frames' {
  const frames: Record<string, boolean>;
  export default frames;
}

// The blog's newest post, read from its frontmatter at build time (vite.config.ts)
declare module 'virtual:latest-post' {
  // LatestPost in src/config/now.ts; an ambient module can't import it by relative path
  export const latestPost: { slug: string; title: string; date: string } | undefined;
}
