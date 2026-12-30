/** Shared by every robot. */
export const ROBOT = {
  /** hits between visible changes */
  hitsPerDamageStage: 10,
  /** hits the player loses by touching a turret or rifle-bot */
  touchDamage: 1,
  /** s, the whole simulation pauses when a robot is destroyed */
  destructionFreeze: 0.08,
} as const;

export const DUMMY = {
  /** px */
  width: 16,
  /** px */
  height: 32,
  /** hits to destroy */
  toughness: 40,
  /** damage stage (count) at which the core is exposed */
  coreExposedStage: 3,
  /** s, from the moment of destruction, freeze included */
  returnDelay: 2,
} as const;

export const TURRET = {
  /** px */
  width: 16,
  /** px */
  height: 16,
  /** hits to destroy */
  toughness: 30,
  /** damage stage (count) at which the core is exposed */
  coreExposedStage: 2,
  /** px, distance at which it notices the player */
  range: 192,
  /** s, one shot to the next, glow included */
  timeBetweenShots: 1.5,
  /** s, warning glow before each shot */
  glowTime: 0.4,
} as const;

export const RIFLE_BOT = {
  /** px */
  width: 16,
  /** px */
  height: 32,
  /** hits to destroy */
  toughness: 40,
  /** damage stage (count) at which the core is exposed */
  coreExposedStage: 3,
  /** px, distance at which it notices the player */
  range: 192,

  /** px/s */
  walkSpeed: 40,
  /** px/s, once the core is exposed */
  exposedWalkSpeed: 60,
  /** s */
  walkTime: 0.6,
  /** s, rifle raised or lowered before a burst */
  warningTime: 0.5,
  /** shots */
  burstSize: 3,
  /** s, one shot to the next within a burst */
  timeBetweenBurstShots: 0.2,
  /** s, pause after a burst */
  recoveryTime: 0.5,
  /** s, pause after a burst once the core is exposed */
  exposedRecoveryTime: 0.25,
  /** s, stagger on losing a plate */
  staggerTime: 0.2,

  /** px above the floor to the bullet's centre; misses a prone player */
  highShotHeight: 20,
  /** px above the floor to the bullet's centre; can be jumped */
  lowShotHeight: 7,
} as const;
