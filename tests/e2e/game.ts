import type { Page } from '@playwright/test';
import type { GameSimulation, SimulationState } from '../../src/types/simulation';

export interface GameUnderTest {
  state(): Promise<SimulationState>;
  /** Waits until the condition, run inside the page, holds for the current state. */
  waitFor(condition: (state: SimulationState, argument: number) => boolean, argument?: number): Promise<void>;
}

/** Opens the game and waits until the test room is running. */
export async function openGame(page: Page): Promise<GameUnderTest> {
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME__?.scene.isActive('TestRoom'));
  return {
    state: () =>
      page.evaluate(() => (window.__GAME__!.scene.getScene('TestRoom') as unknown as { simulation: GameSimulation }).simulation.state),
    waitFor: async (condition, argument = 0) => {
      // Functions cannot be sent to the page, but their source can.
      await page.waitForFunction(
        ([source, value]) => {
          const check = new Function(`return (${source})`)() as (state: SimulationState, argument: number) => boolean;
          const scene = window.__GAME__!.scene.getScene('TestRoom') as unknown as { simulation: GameSimulation };
          return check(scene.simulation.state, value);
        },
        [condition.toString(), argument] as const,
      );
    },
  };
}
