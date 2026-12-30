export const FEEDBACK = {
  /** px, furthest the view moves when a robot is destroyed */
  destructionShakeDistance: 3,
  /** s */
  destructionShakeTime: 0.2,

  // Keep both blink rates at 3 or lower: faster flashing can trigger seizures.
  // Only the hit flash and muzzle flash may repeat faster, at the fire rate,
  // because they cover a small area. The limit applies to anything larger.
  /** blinks/s (one blink is off and on again), player protected after a hit; starts visible */
  protectionBlinkRate: 3,
  /** blinks/s, a robot's exposed core */
  coreBlinkRate: 2,
} as const;
