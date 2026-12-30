import { Math as PhaserMath, Scene, Scenes } from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/display';
import { FEEDBACK } from '../config/feedback';
import { KeyboardInput } from '../core/KeyboardInput';
import { WorldView } from '../entities/WorldView';
import { Simulation } from '../mechanics/Simulation';
import type { GameSimulation } from '../types/simulation';
import { Hud } from '../ui/Hud';
import { drawRoom } from './drawRoom';
import { TEST_ROOM } from './testRoomLayout';

export class TestRoomScene extends Scene {
  static readonly KEY = 'TestRoom';

  private room!: Simulation;
  private view!: WorldView;
  private keyboard!: KeyboardInput;
  private hud!: Hud;

  constructor() {
    super(TestRoomScene.KEY);
  }

  /** Read by browser tests. */
  get simulation(): GameSimulation {
    return this.room;
  }

  create(): void {
    this.room = new Simulation(TEST_ROOM);
    drawRoom(this, TEST_ROOM);
    this.view = new WorldView(this);
    this.keyboard = new KeyboardInput();
    this.hud = new Hud(this.game.domContainer);
    // Keeps the shake on whole pixels.
    this.cameras.main.setRoundPixels(true);

    this.events.once(Scenes.Events.SHUTDOWN, () => {
      this.keyboard.destroy();
      this.hud.destroy();
      this.view.destroy();
    });
  }

  override update(_time: number, deltaMs: number): void {
    const elapsedSeconds = deltaMs / 1000;
    const events = this.room.update(elapsedSeconds, this.keyboard.read());
    const { state } = this.room;

    this.cameras.main.setScroll(Math.round(state.camera.x), Math.round(state.camera.y));
    this.view.render(state, events, elapsedSeconds);
    this.hud.update(state);
    if (events.some((event) => event.type === 'robot-destroyed')) this.shake();
  }

  private shake(): void {
    const { destructionShakeDistance: distance, destructionShakeTime: seconds } = FEEDBACK;
    // Phaser measures shake as a fraction of the view's size.
    const intensity = new PhaserMath.Vector2(distance / GAME_WIDTH, distance / GAME_HEIGHT);
    this.cameras.main.shake(seconds * 1000, intensity, true);
  }
}
