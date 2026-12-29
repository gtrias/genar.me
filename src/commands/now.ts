import { typeNowLog } from '../utils/nowLog';
import type { Command } from './types';

// What I am working on now: short for tail -f /var/log/now without the following
const nowCommand: Command = {
  metadata: {
    name: 'now',
    description: 'What I am working on now',
    usage: 'now',
  },

  async execute(_args, { terminal }) {
    if (terminal) await typeNowLog(terminal, false);
    return { output: '', exitCode: 0 };
  },
};

export default nowCommand;
