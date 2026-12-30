export const UZI = {
  /** shots/s */
  fireRate: 10,
  /** hits per shot */
  damage: 1,
  /** px/s along the direction of travel, diagonals included */
  bulletSpeed: 360,
  /** px */
  bulletWidth: 4,
  /** px */
  bulletHeight: 4,
} as const;

export const ENEMY_BULLET = {
  /** px/s along the direction of travel */
  speed: 140,
  /** px */
  width: 6,
  /** px */
  height: 6,
  /** hits taken from the player */
  damage: 1,
} as const;
