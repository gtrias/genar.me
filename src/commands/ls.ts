import type { FileSystemNode } from '../utils/shell';
import type { Command } from './types';

// One line of `ls -l`: mode, links, owner, group, size, date, name. Everything belongs to root but
// genar's home; the games are executable.
const longLine = (node: FileSystemNode, owner: string) => {
  const isDir = node.type === 'directory';
  const mode = isDir ? 'drwxr-xr-x' : node.game ? '-rwxr-xr-x' : '-rw-r--r--';
  const size = isDir ? 4096 : new TextEncoder().encode(node.content ?? '').length;
  return `${mode} ${isDir ? 2 : 1} ${owner.padEnd(5)} ${owner.padEnd(5)} ${String(size).padStart(5)} Dec 29  1979 ${node.name}${isDir ? '/' : ''}`;
};

const lsCommand: Command = {
  metadata: {
    name: 'ls',
    description: 'List directory contents',
    usage: 'ls [-l] [directory]',
    getSuggestions: async (args, currentArg, { shell }) =>
      args.filter((arg) => !arg.startsWith('-')).length === 0 ? shell.completePath(currentArg, 'directory') : [],
  },

  async execute(args, { shell }) {
    const flags = args.filter((arg) => arg.startsWith('-'));
    const unknown = flags.find((flag) => !/^-[la]+$/.test(flag));
    if (unknown) return { output: `ls: invalid option -- '${unknown.slice(1)}'\n`, exitCode: 2 };
    const long = flags.some((flag) => flag.includes('l'));
    const targetPath = args.find((arg) => !arg.startsWith('-'));
    let targetDir = shell.getCurrentDirectory();
    let segments = shell.getCurrentPath();

    if (targetPath) {
      const resolved = shell.resolvePath(targetPath);
      if (!resolved || resolved.type !== 'directory') {
        return {
          output: `ls: cannot access '${targetPath}': No such file or directory\n`,
          exitCode: 1,
        };
      }
      targetDir = resolved;
      segments = shell.normalizePath(targetPath);
    }

    const nodes = Array.from(targetDir.children?.values() ?? []).sort((a, b) => a.name.localeCompare(b.name));
    if (long) {
      const owner = segments[0] === 'home' && segments[1] === 'genar' ? 'genar' : 'root';
      const total = `total ${nodes.length * 4}`;
      return { output: [total, ...nodes.map((node) => longLine(node, owner))].join('\n') + '\n', exitCode: 0 };
    }
    if (nodes.length === 0) return { output: '', exitCode: 0 };

    const entries = nodes.map((node) => node.name + (node.type === 'directory' ? '/' : '')).join('  ');
    return { output: entries + '\n', exitCode: 0 };
  },
};

export default lsCommand;
