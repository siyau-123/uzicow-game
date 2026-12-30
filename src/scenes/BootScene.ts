import { Scene } from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/display';

/** First scene to run. Placeholder until the test room replaces its content. */
export class BootScene extends Scene {
  static readonly KEY = 'Boot';

  constructor() {
    super(BootScene.KEY);
  }

  create(): void {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'UZICOW', { fontFamily: 'monospace', fontSize: '32px', color: '#ffffff' })
      .setOrigin(0.5);
  }
}
