import type { ActionState } from '../types/actions';
import { ActionKeys } from './ActionKeys';

/** Feeds browser key events to ActionKeys. Call destroy() when the scene ends. */
export class KeyboardInput {
  private readonly keys = new ActionKeys();
  private readonly listeners = new AbortController();

  constructor() {
    const { signal } = this.listeners;
    window.addEventListener('keydown', (event) => this.onKeyDown(event), { signal });
    window.addEventListener('keyup', (event) => this.keys.keyUp(event.code), { signal });
    window.addEventListener('blur', () => this.keys.releaseAll(), { signal });
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.keys.releaseAll();
      },
      { signal },
    );
  }

  /** Call exactly once per frame. */
  read(): ActionState {
    return this.keys.read();
  }

  destroy(): void {
    this.listeners.abort();
    this.keys.releaseAll();
  }

  private onKeyDown(event: KeyboardEvent): void {
    // macOS sends no keyup for keys released while Cmd is down, so they would stick.
    if (event.key === 'Meta') this.keys.releaseAll();
    // Leave browser shortcuts such as Ctrl+R alone.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    // Stops the arrows scrolling the page.
    if (this.keys.keyDown(event.code, event.repeat)) event.preventDefault();
  }
}
