import type { SimulationState } from '../types/simulation';

const TEXT_STYLE =
  'position: absolute; white-space: pre; font: bold 10px/12px monospace; color: #ffffff; text-shadow: 0 1px 0 #12141c;';

const CONTROLS = 'Arrows move/aim   Z jump   X fire   C stand still   R restart';

/**
 * On-screen text. Uses HTML over the canvas, in game pixels, so it stays sharp
 * when the picture is scaled up and does not move with the camera or its shake.
 */
export class Hud {
  private readonly root = document.createElement('div');
  private readonly player = this.addText('left: 8px; top: 6px;');
  private readonly robot = this.addText('right: 8px; top: 6px;');

  constructor(parent: HTMLElement) {
    this.root.id = 'hud';
    // Inside the floor, where nothing happens.
    this.addText('left: 0; right: 0; bottom: 7px; text-align: center;').textContent = CONTROLS;
    parent.append(this.root);
  }

  update(state: SimulationState): void {
    const robot = state.robots.find(({ id }) => id === state.lastRobotHitId);
    setText(this.player, `Hits left ${state.player.hitsLeft}`);
    setText(this.robot, robot ? `Robot hits ${robot.hitsTaken}/${robot.toughness}` : '');
  }

  destroy(): void {
    this.root.remove();
  }

  private addText(position: string): HTMLElement {
    const element = document.createElement('div');
    element.style.cssText = TEXT_STYLE + position;
    this.root.append(element);
    return element;
  }
}

/** Skips unchanged text, so the browser has nothing to redraw on most frames. */
function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}
