import { NOW_LOG_PATH } from '../config/now';
import { typeNowLog } from '../utils/nowLog';
import type { Command } from './types';

// Only one file here is a log worth following
const tailCommand: Command = {
  metadata: {
    name: 'tail',
    description: `Follow a log: tail -f ${NOW_LOG_PATH}`,
    usage: `tail [-f] ${NOW_LOG_PATH}`,
    getSuggestions: async (_args, currentArg, { shell }) => shell.completePath(currentArg, 'file'),
  },

  async execute(args, { shell, terminal }) {
    const follow = args.includes('-f');
    const files = args.filter((arg) => arg !== '-f');
    if (files.length !== 1) return { output: `usage: tail [-f] ${NOW_LOG_PATH}\n`, exitCode: 1 };
    const file = shell.resolvePath(files[0]);
    if (!file) return { output: `tail: ${files[0]}: No such file or directory\n`, exitCode: 1 };
    if (file.type !== 'file') return { output: `tail: ${files[0]}: Is a directory\n`, exitCode: 1 };
    if (shell.normalizePath(files[0]).join('/') !== NOW_LOG_PATH.slice(1) || !terminal) {
      return { output: (file.content || '') + '\n', exitCode: 0 };
    }
    await typeNowLog(terminal, follow);
    return { output: '', exitCode: 0 };
  },
};

export default tailCommand;
