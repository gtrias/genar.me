// The game launch typing itself on the terminal, if one is: a key pressed meanwhile skips to its end.
// Shared by the shell, which runs it, and the terminal's input; kept here for the hot-update reason
// of glassScreen.
let skip: (() => void) | null = null;

export const setLaunchSkip = (next: (() => void) | null) => {
  skip = next;
};

/** Skips the launch under way; false when there is none, so the key goes on to the line editor. */
export const skipLaunch = () => {
  if (!skip) return false;
  skip();
  return true;
};
