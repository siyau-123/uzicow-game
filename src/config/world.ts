export const WORLD = {
  /** px, width and height of one tile */
  tileSize: 16,
  /** s, length of one fixed simulation step */
  simulationStep: 1 / 120,
  /** s, longest elapsed time handled in one update; beyond this the game slows down */
  maxFrameTime: 0.1,
  /** px/s */
  fastestFall: 360,
} as const;
