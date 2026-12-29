import type { Component } from 'solid-js';
import GameScreen from './components/GameScreen';
import Terminal from './components/Terminal';
import ControlPanel from './components/ControlPanel';
import HomeSwitch from './components/HomeSwitch';

// One device on a calm page: the monitor and its side panel share a single housing, with the switch
// to the classic page above it.
const App: Component = () => (
  <main class="page">
    <h1 class="sr-only">Genar Trias Ortiz</h1>
    <div class="page-stack">
      <nav class="page-top" aria-label="Site version">
        <HomeSwitch />
      </nav>
      <div class="console">
        <div class="console-monitor">
          <Terminal />
        </div>
        <ControlPanel />
      </div>
    </div>
    {/* A game playing: the view zooms into the glass, then the game fills the window */}
    <GameScreen />
  </main>
);

export default App;
