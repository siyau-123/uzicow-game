/** Far below one simulation step; absorbs rounding from adding up many steps. */
const ROUNDING = 1e-9;

/**
 * Timers count down in seconds. To repeat without drift, add the next duration
 * to a finished timer instead of replacing it.
 */
export function isDone(secondsLeft: number): boolean {
  return secondsLeft <= ROUNDING;
}
