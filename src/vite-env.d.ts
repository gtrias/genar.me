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
