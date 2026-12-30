import { AUTO, Game, Scale } from 'phaser';
import { BACKGROUND_COLOR, GAME_HEIGHT, GAME_WIDTH } from './config/display';
import { BootScene } from './scenes/BootScene';

declare global {
  interface Window {
    /** Dev builds only: lets browser tests inspect the running game. */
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
  physics: { default: 'arcade' },
  scene: [BootScene],
});

if (import.meta.env.DEV) {
  window.__GAME__ = game;
}
