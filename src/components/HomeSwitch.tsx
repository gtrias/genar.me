import { CLASSIC_PATH, rememberHome } from '../config/home';

// Classic/Terminal switch above the console, Terminal on; the classic page has the same one (switch.css)
const HomeSwitch = () => (
  <a
    class="switch"
    data-pos="right"
    href={CLASSIC_PATH}
    aria-label="Switch to the classic version"
    onClick={() => rememberHome('classic')}
  >
    <span class="switch-knob" aria-hidden="true" />
    <span class="switch-cell">
      <span class="switch-lamp" aria-hidden="true" />
      Classic
    </span>
    <span class="switch-cell on">
      <span class="switch-lamp" aria-hidden="true" />
      Terminal
    </span>
  </a>
);

export default HomeSwitch;
