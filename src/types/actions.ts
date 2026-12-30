export type Sign = -1 | 0 | 1;

/**
 * What the player is asking for this frame, independent of the device.
 * Opposite directions are already resolved: the last one pressed wins.
 *
 * "Pressed" fields are true only for the frame in which the key went down,
 * even if it was released again within that same frame.
 */
export interface ActionState {
  /** -1 left, 1 right. */
  readonly x: Sign;
  /** -1 up, 1 down (screen coordinates). */
  readonly y: Sign;
  readonly jumpPressed: boolean;
  readonly jumpHeld: boolean;
  readonly firePressed: boolean;
  readonly fireHeld: boolean;
  /** Stand still while aiming. */
  readonly holdHeld: boolean;
  readonly restartPressed: boolean;
}
