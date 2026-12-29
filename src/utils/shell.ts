import { identity } from '../brand/identity.js';
import type { BrandProject } from '../brand/projects.js';
import { archive, projectsOutsideArchive } from '../config/archive';
import { BLOG_URL } from '../config/blog';
import { workFiles } from '../config/workFiles';
import { GAMES, type Game } from '../config/games';
import { launchGame } from './launchGame';
import { LOGO } from '../config/logo';
import { NOW, nowLine } from './nowLog';
import { CommandRegistry } from './CommandRegistry';
import type { CommandResult, CommandContext } from '../commands/types';
import type { Terminal } from '@xterm/xterm';

export interface FileSystemNode {
  name: string;
  type: 'file' | 'directory';
  content?: string;
  // An executable that runs this game
  game?: Game;
  children?: Map<string, FileSystemNode>;
}

class Shell {
  private currentPath: string[] = ['home', 'genar'];
  private history: string[] = [];
  private historyIndex: number = -1;
  private fileSystem: FileSystemNode;
  private commandRegistry: CommandRegistry;

  constructor() {
    this.fileSystem = this.createDefaultFileSystem();
    this.commandRegistry = new CommandRegistry();
  }

  private createDefaultFileSystem(): FileSystemNode {
    const root: FileSystemNode = {
      name: '/',
      type: 'directory',
      children: new Map(),
    };

    // Create some example directories and files
    const home: FileSystemNode = { name: 'home', type: 'directory', children: new Map() };
    const genar: FileSystemNode = { name: 'genar', type: 'directory', children: new Map() };
    const projects: FileSystemNode = { name: 'projects', type: 'directory', children: new Map() };
    const archiveDir: FileSystemNode = { name: 'archive', type: 'directory', children: new Map() };
    const work: FileSystemNode = { name: 'work', type: 'directory', children: new Map() };
    const articles: FileSystemNode = { name: 'articles', type: 'directory', children: new Map() };

    // Work history files live with the other static config
    for (const [name, content] of Object.entries(workFiles)) {
      work.children?.set(name, { name, type: 'file', content });
    }

    // projects/, archive/ and articles/ come from genar-brand, so they match the GitHub profile
    const addProject = (directory: FileSystemNode, project: BrandProject) => {
      const lines = [`# ${project.name}`, '', project.tagline, '', new URL(project.url, identity.site).href];
      if (project.repo && project.repo !== project.url) lines.push(`Source: ${project.repo}`);
      directory.children?.set(`${project.id}.md`, { name: `${project.id}.md`, type: 'file', content: lines.join('\n') });
    };
    for (const project of projectsOutsideArchive) addProject(projects, project);
    if (archive) addProject(archiveDir, archive);
    articles.children?.set('README.md', {
      name: 'README.md',
      type: 'file',
      content: `# Articles\n\nI write at ${BLOG_URL}`,
    });

    if (genar.children) {
      genar.children.set('projects', projects);
      if (archive) genar.children.set('archive', archiveDir);
      genar.children.set('work', work);
      genar.children.set('articles', articles);
    }
    if (home.children) {
      home.children.set('genar', genar);
    }
    if (root.children) {
      root.children.set('home', home);
      root.children.set('etc', {
        name: 'etc',
        type: 'directory',
        children: new Map(),
      });
      // /var/log/now: what I am working on, for cat and tail -f
      const log: FileSystemNode = { name: 'log', type: 'directory', children: new Map() };
      log.children?.set('now', { name: 'now', type: 'file', content: NOW.map((entry) => nowLine(entry, false)).join('\n') });
      root.children.set('var', { name: 'var', type: 'directory', children: new Map([['log', log]]) });
      // The games run by name, like those of a Linux system in /usr/games: each a small launcher script
      const games: FileSystemNode = { name: 'games', type: 'directory', children: new Map() };
      for (const game of GAMES) {
        const content = `#!/bin/sh\n# ${game.name}\nexec xdg-open ${game.url} "$@"`;
        games.children?.set(game.id, { name: game.id, type: 'file', content, game });
      }
      root.children.set('usr', {
        name: 'usr',
        type: 'directory',
        children: new Map([['games', games]]),
      });
    }

    return root;
  }

  // Public API for commands to access shell state
  getCurrentDirectory(): FileSystemNode {
    let current = this.fileSystem;
    for (const segment of this.currentPath) {
      const next = current.children?.get(segment);
      if (!next || next.type !== 'directory') {
        return this.fileSystem; // Fallback to root if path invalid
      }
      current = next;
    }
    return current;
  }

  getCurrentPath(): string[] {
    return [...this.currentPath]; // Return copy for safety
  }

  setCurrentPath(path: string[]): void {
    this.currentPath = path;
  }

  getFileSystem(): FileSystemNode {
    return this.fileSystem;
  }

  getHistoryList(): string[] {
    return [...this.history]; // Return copy
  }

  getCommandRegistry(): CommandRegistry {
    return this.commandRegistry;
  }

  getPrompt(): string {
    const path = this.currentPath.length === 0 ? '/' : '/' + this.currentPath.join('/');
    // Show the home directory as ~, like a real shell
    return `genar@terminal:${path.replace(/^\/home\/genar(?=\/|$)/, '~')}$ `;
  }

  addToHistory(command: string): void {
    if (command.trim() && command !== this.history[this.history.length - 1]) {
      this.history.push(command);
    }
    this.historyIndex = this.history.length;
  }

  getHistory(direction: 'up' | 'down'): string | null {
    if (this.history.length === 0) return null;

    if (direction === 'up') {
      if (this.historyIndex > 0) {
        this.historyIndex--;
        return this.history[this.historyIndex];
      }
      return this.history[this.historyIndex];
    } else {
      if (this.historyIndex < this.history.length - 1) {
        this.historyIndex++;
        return this.history[this.historyIndex];
      }
      this.historyIndex = this.history.length;
      return '';
    }
  }

  async executeCommand(input: string, terminal?: Terminal): Promise<CommandResult> {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', exitCode: 0 };
    }

    this.addToHistory(trimmed);
    // A list of commands, as in sh: after `;` the next one always runs, after `&&` only if this one
    // succeeded. Each output is shown before the next command starts, which may write on its own.
    const steps = trimmed.split(/\s*(&&|;)\s*/);
    let output = '';
    let result: CommandResult = { output: '', exitCode: 0 };
    for (let i = 0; i < steps.length; i += 2) {
      if (i > 0 && steps[i - 1] === '&&' && result.exitCode !== 0) break;
      if (!steps[i]) continue;
      if (output && terminal) {
        terminal.write(output);
        output = '';
      }
      result = await this.executeOne(steps[i], terminal);
      output += result.output;
    }
    return { output, exitCode: result.exitCode };
  }

  private executeOne(command: string, terminal?: Terminal): Promise<CommandResult> {
    const parts = command.split(/\s+/);
    const commandName = parts[0].toLowerCase();
    const args = parts.slice(1);

    const context: CommandContext = {
      shell: this,
      terminal,
    };

    const executable = this.findExecutable(parts[0]);
    if (executable) return this.run(executable, parts[0], terminal);
    return this.commandRegistry.execute(commandName, args, context);
  }

  // What a word names to run, as a shell would: a path when it has a '/', else a name looked up in
  // /usr/games (the PATH). The commands keep precedence over games of the same name.
  private findExecutable(word: string): FileSystemNode | null {
    if (word.includes('/')) return this.resolvePath(word);
    if (this.commandRegistry.has(word.toLowerCase())) return null;
    const game = this.resolvePath(`/usr/games/${word}`);
    return game?.game ? game : null;
  }

  private async run(node: FileSystemNode, word: string, terminal?: Terminal): Promise<CommandResult> {
    if (node.game) return { output: await launchGame(node.game, terminal), exitCode: 0 };
    const reason = node.type === 'directory' ? 'Is a directory' : 'Permission denied';
    return { output: `${word}: ${reason}\n`, exitCode: 126 };
  }

  // Completions for the word before the cursor; each one replaces that whole word.
  // Directories end in '/' so the user can keep completing inside them.
  async getCompletions(input: string): Promise<string[]> {
    const parts = input.trimStart().split(/\s+/);
    const currentArg = parts[parts.length - 1];

    if (parts.length === 1) {
      // A path completes to the files it can run; a name to the commands and the games in the PATH
      if (currentArg.includes('/')) return this.completePath(currentArg, 'file');
      const prefix = currentArg.toLowerCase();
      const names = [...this.commandRegistry.getCommandNames(), ...GAMES.map((game) => game.id)];
      return [...new Set(names)].filter((name) => name.startsWith(prefix));
    }

    const commandName = parts[0].toLowerCase();
    const args = parts.slice(1, -1);
    const context: CommandContext = { shell: this };
    return this.commandRegistry.getSuggestions(commandName, args, currentArg, context);
  }

  completePath(partial: string, want: 'file' | 'directory'): string[] {
    const slash = partial.lastIndexOf('/');
    const dirPart = partial.slice(0, slash + 1);
    const namePart = partial.slice(slash + 1);
    const dir = this.resolvePath(dirPart === '' ? '.' : dirPart);
    if (!dir || dir.type !== 'directory') return [];
    return Array.from(dir.children?.values() || [])
      // Directories always qualify: a file may sit inside one
      .filter((n) => n.name.startsWith(namePart) && (n.type === 'directory' || want === 'file'))
      .map((n) => dirPart + n.name + (n.type === 'directory' ? '/' : ''));
  }

  // Absolute segments for a path typed by the user: handles '/', '.', '..' and trailing slashes
  normalizePath(path: string): string[] {
    const segments = path.startsWith('/') ? [] : [...this.currentPath];
    for (const segment of path.split('/')) {
      if (segment === '..') segments.pop();
      else if (segment && segment !== '.') segments.push(segment);
    }
    return segments;
  }

  resolvePath(path: string): FileSystemNode | null {
    let current = this.fileSystem;
    for (const segment of this.normalizePath(path)) {
      const next = current.children?.get(segment);
      if (!next) return null;
      current = next;
    }
    return current;
  }

  getBanner(): string {
    // Links live on the side panel; the screen only introduces me, then says what to do next
    const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    const hint = touch ? 'Tap the screen to type.' : 'Type "help" or "now", or press PROJECTS.';
    return `
${LOGO.join('\n')}

${identity.intro.join('\n')}

${hint}
Prefer a plain page? Type "classic".
\x1b[90mBored? ls /usr/games\x1b[0m

`;
  }
}

export default Shell;

