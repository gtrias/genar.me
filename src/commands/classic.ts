import { CLASSIC_PATH, rememberHome } from '../config/home';
import type { Command } from './types';

// Leaves the terminal for the classic page, which / then opens until the visitor switches back
const classicCommand: Command = {
  metadata: {
    name: 'classic',
    description: 'Open the classic version of this site',
    usage: 'classic',
  },

  async execute() {
    rememberHome('classic');
    window.location.assign(CLASSIC_PATH);
    return { output: 'Opening the classic version...\n', exitCode: 0 };
  },
};

export default classicCommand;
