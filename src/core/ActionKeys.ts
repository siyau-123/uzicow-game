import type { ActionState, Sign } from '../types/actions';

type Action = 'left' | 'right' | 'up' | 'down' | 'jump' | 'fire' | 'hold' | 'restart';

/** Physical key positions, so the layout is the same on every keyboard language. */
const BINDINGS: ReadonlyMap<string, Action> = new Map([
  ['ArrowLeft', 'left'],
  ['ArrowRight', 'right'],
  ['ArrowUp', 'up'],
  ['ArrowDown', 'down'],
  ['KeyZ', 'jump'],
  ['KeyX', 'fire'],
  ['KeyC', 'hold'],
  ['KeyR', 'restart'],
]);

/** Turns key downs and ups into one ActionState per frame. Knows nothing about the browser. */
export class ActionKeys {
  /** Held actions, with the frame each went down in. */
  private readonly held = new Map<Action, number>();
  /** Actions that went down since the last read, even if already released. */
  private readonly pressed = new Set<Action>();
  private frame = 0;

  /** Returns whether the key belongs to the game. Repeats of a held key change nothing. */
  keyDown(code: string, isRepeat = false): boolean {
    const action = BINDINGS.get(code);
    if (!action) return false;
    if (!isRepeat && !this.held.has(action)) {
      this.held.set(action, this.frame);
      this.pressed.add(action);
    }
    return true;
  }

  keyUp(code: string): void {
    const action = BINDINGS.get(code);
    if (action) this.held.delete(action);
  }

  releaseAll(): void {
    this.held.clear();
    this.pressed.clear();
  }

  /** Call exactly once per frame: it ends the frame and clears the pressed flags. */
  read(): ActionState {
    const actions: ActionState = {
      x: this.resolve('left', 'right'),
      y: this.resolve('up', 'down'),
      jumpPressed: this.pressed.has('jump'),
      jumpHeld: this.held.has('jump'),
      firePressed: this.pressed.has('fire'),
      fireHeld: this.held.has('fire'),
      holdHeld: this.held.has('hold'),
      restartPressed: this.pressed.has('restart'),
    };
    this.pressed.clear();
    this.frame += 1;
    return actions;
  }

  /** The later press wins. Two presses in the same frame cancel until one is released. */
  private resolve(negative: Action, positive: Action): Sign {
    const negativeFrame = this.held.get(negative) ?? -1;
    const positiveFrame = this.held.get(positive) ?? -1;
    if (negativeFrame === positiveFrame) return 0;
    return negativeFrame > positiveFrame ? -1 : 1;
  }
}
