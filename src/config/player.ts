export const PLAYER = {
  /** px, body width in every posture */
  width: 12,
  /** px, body height standing or in the air */
  standingHeight: 28,
  /** px, body height lying prone */
  proneHeight: 14,

  /** px/s, reached and lost instantly, same in the air */
  runSpeed: 120,

  /** px, rise of a full jump */
  jumpHeight: 56,
  /** s, take-off to the top of a full jump */
  timeToJumpTop: 0.4,
  /** px, rise of the quickest tap */
  shortestJumpHeight: 20,
  /** s, how long jump still works after walking off a ledge */
  coyoteTime: 0.08,
  /** s, how early jump can be pressed before landing */
  jumpBuffer: 0.1,

  /** px above the feet, standing or in the air */
  standingGunHeight: 20,
  /** px above the feet, lying prone */
  proneGunHeight: 7,

  /** hits, the last of which is death */
  health: 3,
  /** s, protection after a hit */
  protectionTime: 1.2,
  /** s, death to restart */
  restartDelay: 0.7,
} as const;
