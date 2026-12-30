import { AUTO, Game, Scale } from 'phaser';
import { BACKGROUND_COLOR, GAME_HEIGHT, GAME_WIDTH } from './config/display';
import { TestRoomScene } from './scenes/TestRoomScene';

declare global {
  interface Window {
    /** Dev and e2e builds only: lets browser tests inspect the running game. */
    __GAME__?: Game;
  }
}

const game = new Game({
  type: AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: BACKGROUND_COLOR,
  pixelArt: true,
  scale: { mode: Scale.FIT, autoCenter: Scale.CENTER_BOTH },
  // The HUD lives in an HTML layer that Phaser scales with the canvas.
  dom: { createContainer: true },
  // The simulation uses fixed steps, so it needs the true elapsed time, not an average.
  fps: { smoothStep: false },
  scene: [TestRoomScene],
});

if (import.meta.env.DEV || import.meta.env.MODE === 'e2e') {
  window.__GAME__ = game;
}
