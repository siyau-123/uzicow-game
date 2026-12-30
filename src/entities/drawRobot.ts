import type { GameObjects } from 'phaser';
import { DUMMY, RIFLE_BOT, TURRET } from '../config/robots';
import type { Point, RobotState } from '../types/simulation';
import { PALETTE } from './palette';
import { Pen } from './Pen';

export type RobotPart = 'head' | 'chest' | 'legs' | 'everything';

/** What the view remembers about a robot between frames. */
export interface RobotLook {
  /** Struck part, lit up while `flash` is above 0. */
  struckPart: RobotPart;
  /** 1 just struck, fading to 0. */
  flash: number;
  isFiring: boolean;
  isCoreLit: boolean;
  /** 0 to 1 through the warning, or 0 outside one. */
  warning: number;
  /** Turret only: unit vector along the barrel. */
  barrel: Point;
}

interface Part {
  readonly top: number;
  readonly height: number;
}

/** Upright robots, measured up from the feet. */
const PARTS: Record<RobotPart, Part> = {
  head: { top: -32, height: 9 },
  chest: { top: -23, height: 13 },
  legs: { top: -10, height: 10 },
  everything: { top: -32, height: 32 },
};

/** Falls off at stage 1, then stage 2. */
export const PLATES = [
  { y: PARTS.chest.top, width: 16, height: PARTS.chest.height },
  { y: PARTS.legs.top, width: 14, height: 8 },
] as const;

const FLASH_ALPHA = 0.75;

export const TURRET_COVER = { width: 12, height: 14 } as const;

export function partAt(robot: RobotState, y: number): RobotPart {
  if (robot.kind === 'turret') return 'everything';
  const fromFeet = y - (robot.body.y + robot.body.height);
  if (fromFeet < PARTS.chest.top) return 'head';
  return fromFeet < PARTS.legs.top ? 'chest' : 'legs';
}

export function plateColor(robot: RobotState): number {
  return robot.kind === 'dummy' ? PALETTE.dummyPlate : PALETTE.attackerPlate;
}

export function drawRobot(graphics: GameObjects.Graphics, robot: RobotState, look: RobotLook): void {
  if (robot.kind === 'turret') {
    drawTurret(graphics, robot, look);
    return;
  }
  const { body, facing } = robot;
  const pen = new Pen(graphics, body.x + body.width / 2, body.y + body.height, facing);
  drawUprightRobot(pen, robot, look);
  if (robot.kind === 'rifle-bot') drawRifle(pen, robot, look);
}

function drawUprightRobot(pen: Pen, robot: RobotState, look: RobotLook): void {
  const { damageStage, kind } = robot;
  const armour = plateColor(robot);
  const coreStage = kind === 'dummy' ? DUMMY.coreExposedStage : RIFLE_BOT.coreExposedStage;

  // Bare frame.
  pen.rect(PALETTE.frame, -5, -10, 3, 10);
  pen.rect(PALETTE.frame, 2, -10, 3, 10);
  pen.rect(PALETTE.frameDark, -7, -23, 14, 13);
  pen.rect(PALETTE.frame, -7, -23, 14, 2);
  pen.rect(PALETTE.frame, -7, -12, 14, 2);

  // Armour still attached.
  if (damageStage < 1) {
    pen.rect(armour, -8, -23, 16, 13);
    if (kind === 'dummy') {
      pen.circle(PALETTE.white, 0, -16, 5);
      pen.circle(PALETTE.attackerPlate, 0, -16, 3);
    } else {
      pen.rect(PALETTE.frameDark, -8, -17, 16, 1);
    }
  }
  if (damageStage < 2) {
    pen.rect(armour, -7, -10, 14, 8);
    pen.rect(PALETTE.frameDark, -1, -10, 2, 8);
  }

  // Head: the visor shows which way it faces.
  pen.rect(armour, -6, -32, 12, 8);
  pen.rect(PALETTE.frameDark, 0, -30, 6, 4);
  pen.rect(look.warning > 0 ? PALETTE.enemyBullet : PALETTE.eye, 3, -29, 3, 2);

  if (look.flash > 0) {
    const { top, height } = PARTS[look.struckPart];
    pen.rect(PALETTE.white, -8, top, 16, height, look.flash * FLASH_ALPHA);
  }
  // After the flash, so steady fire does not wash the core out.
  if (damageStage >= 1) drawCore(pen, 0, -16, damageStage >= coreStage, look.isCoreLit);
}

function drawCore(pen: Pen, x: number, y: number, isExposed: boolean, isLit: boolean): void {
  if (!isExposed) {
    pen.circle(PALETTE.frame, x, y, 4);
    return;
  }
  if (isLit) pen.circle(PALETTE.core, x, y, 8, 0.35);
  pen.circle(isLit ? PALETTE.core : PALETTE.coreDim, x, y, 4);
  if (isLit) pen.circle(PALETTE.white, x, y, 2);
}

/** Held along the line of the coming shots, with a dashed line and a marker, so high, low and aimed are unmistakable. */
function drawRifle(pen: Pen, { phase, burst, facing, shotDirection }: RobotState, look: RobotLook): void {
  const isAttacking = phase === 'warning' || phase === 'firing';
  if (!isAttacking || !shotDirection) {
    pen.line(PALETTE.outline, 5, -2, -17, 13, -10);
    pen.line(PALETTE.gun, 3, -2, -17, 12, -10);
    return;
  }
  const alongX = shotDirection.x * facing;
  const alongY = shotDirection.y;
  const y = -(burst === 'low' ? RIFLE_BOT.lowShotHeight : RIFLE_BOT.highShotHeight);
  const lineAlong = (color: number, thickness: number, from: number, to: number): void =>
    pen.line(color, thickness, alongX * from, y + alongY * from, alongX * to, y + alongY * to);

  lineAlong(PALETTE.outline, 6, -4, 19);
  lineAlong(PALETTE.gun, 4, -3, 18);
  if (phase === 'warning') {
    const dashes = 3 + Math.floor(look.warning * 4);
    for (let i = 0; i < dashes; i++) lineAlong(PALETTE.enemyBullet, 2, 24 + i * 10, 30 + i * 10);
    pen.circle(PALETTE.enemyBullet, alongX * 19, y + alongY * 19, 2 + look.warning * 3);
  }
  if (look.isFiring) {
    pen.circle(PALETTE.enemyBullet, alongX * 21, y + alongY * 21, 6);
    pen.circle(PALETTE.white, alongX * 21, y + alongY * 21, 3);
  }
  drawBurstMarker(pen, burst);
}

/** Above the head: arrow up for high, arrow down for low, crosshair for aimed. */
function drawBurstMarker(pen: Pen, burst: RobotState['burst']): void {
  if (burst === 'high') pen.triangle(PALETTE.enemyBullet, -6, -37, 6, -37, 0, -45);
  else if (burst === 'low') pen.triangle(PALETTE.enemyBullet, -6, -45, 6, -45, 0, -37);
  else {
    pen.rect(PALETTE.enemyBullet, -6, -42, 4, 2);
    pen.rect(PALETTE.enemyBullet, 2, -42, 4, 2);
    pen.rect(PALETTE.enemyBullet, -1, -47, 2, 4);
    pen.rect(PALETTE.enemyBullet, -1, -39, 2, 4);
  }
}

function drawTurret(graphics: GameObjects.Graphics, robot: RobotState, look: RobotLook): void {
  const { body, facing, damageStage } = robot;
  const pen = new Pen(graphics, body.x + body.width / 2, body.y + body.height / 2, facing);
  const barrelX = look.barrel.x * facing;
  const barrelY = look.barrel.y;

  if (look.warning > 0) pen.circle(PALETTE.enemyBullet, 0, 0, 10 + look.warning * 8, 0.2 + look.warning * 0.3);
  pen.line(PALETTE.outline, 8, 0, 0, barrelX * 15, barrelY * 15);
  pen.line(PALETTE.gun, 5, 0, 0, barrelX * 14, barrelY * 14);
  pen.rect(PALETTE.attackerPlate, -8, -8, 16, 16);
  pen.rect(PALETTE.frameDark, -6, -6, 12, 12);
  if (damageStage < 1) {
    pen.rect(PALETTE.attackerPlate, -6, -7, TURRET_COVER.width, TURRET_COVER.height);
    pen.rect(PALETTE.frameDark, -4, -1, 8, 2);
  }
  if (look.flash > 0) pen.rect(PALETTE.white, -8, -8, 16, 16, look.flash * FLASH_ALPHA);
  if (damageStage >= 1) drawCore(pen, 0, 0, damageStage >= TURRET.coreExposedStage, look.isCoreLit);
  if (look.warning > 0) pen.circle(PALETTE.enemyBullet, 0, 0, 2 + look.warning * 3);
  if (look.isFiring) {
    pen.circle(PALETTE.enemyBullet, barrelX * 17, barrelY * 17, 6);
    pen.circle(PALETTE.white, barrelX * 17, barrelY * 17, 3);
  }
}
