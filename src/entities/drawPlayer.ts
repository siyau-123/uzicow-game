import type { GameObjects } from 'phaser';
import { PLAYER } from '../config/player';
import type { PlayerState } from '../types/simulation';
import { PALETTE } from './palette';
import { Pen } from './Pen';

/** px of running between leg swaps */
const STRIDE = 10;

/**
 * Uzicow: a white cow with dark patches, pink snout and horns, holding a gun along the aim.
 * A tint draws the whole cow in that one colour.
 */
export function drawPlayer(graphics: GameObjects.Graphics, player: PlayerState, isFiring: boolean, tint?: number): void {
  const { body, facing, posture } = player;
  const centreX = body.x + body.width / 2;
  const pen = new Pen(graphics, centreX, body.y + body.height, facing, tint);
  const isLying = body.height < PLAYER.standingHeight;
  if (isLying) drawLyingCow(pen);
  else drawUprightCow(pen, posture, Math.floor(centreX / STRIDE) % 2 === 0);
  drawGun(pen, player, isLying, isFiring);
}

function drawUprightCow(pen: Pen, posture: PlayerState['posture'], isEvenStride: boolean): void {
  if (posture === 'airborne') {
    drawLeg(pen, -7, -8, 5);
    drawLeg(pen, 3, -9, 5);
  } else if (posture === 'running') {
    drawLeg(pen, isEvenStride ? -7 : -3, -8, isEvenStride ? 6 : 8);
    drawLeg(pen, isEvenStride ? 4 : 0, -8, isEvenStride ? 8 : 6);
  } else {
    drawLeg(pen, -5, -8, 8);
    drawLeg(pen, 2, -8, 8);
  }

  // Tail, body, udder.
  pen.rect(PALETTE.hide, -9, -17, 3, 2);
  pen.rect(PALETTE.hidePatch, -10, -16, 2, 5);
  pen.rect(PALETTE.hide, -6, -20, 12, 13);
  pen.rect(PALETTE.hidePatch, -6, -17, 5, 6);
  pen.rect(PALETTE.hidePatch, 2, -11, 4, 4);
  pen.rect(PALETTE.snout, -3, -8, 4, 2);

  drawHead(pen, 0, 0);
}

function drawLyingCow(pen: Pen): void {
  drawLeg(pen, -13, -3, 3);
  drawLeg(pen, -4, -3, 3);
  pen.rect(PALETTE.hidePatch, -16, -10, 2, 5);
  pen.rect(PALETTE.hide, -14, -11, 16, 9);
  pen.rect(PALETTE.hidePatch, -12, -11, 5, 5);
  pen.rect(PALETTE.hidePatch, -5, -6, 4, 4);
  // Low enough that a high burst visibly passes over the horns.
  drawHead(pen, 3, 15);
}

function drawLeg(pen: Pen, x: number, y: number, length: number): void {
  pen.rect(PALETTE.hide, x, y, 3, length);
  pen.rect(PALETTE.hoof, x, y + length - 2, 3, 2);
}

function drawHead(pen: Pen, x: number, y: number): void {
  pen.rect(PALETTE.horn, x - 3, y - 31, 2, 4);
  pen.rect(PALETTE.horn, x + 4, y - 31, 2, 4);
  pen.rect(PALETTE.hidePatch, x - 6, y - 27, 3, 2);
  pen.rect(PALETTE.hide, x - 3, y - 28, 9, 8);
  pen.rect(PALETTE.hidePatch, x - 3, y - 28, 4, 5);
  pen.rect(PALETTE.outline, x + 3, y - 26, 1, 2);
  pen.rect(PALETTE.snout, x + 5, y - 25, 4, 5);
  pen.rect(PALETTE.outline, x + 7, y - 24, 1, 1);
}

function drawGun(pen: Pen, { aim, facing }: PlayerState, isLying: boolean, isFiring: boolean): void {
  const y = -(isLying ? PLAYER.proneGunHeight : PLAYER.standingGunHeight);
  const length = Math.hypot(aim.x, aim.y);
  const alongX = (aim.x * facing) / length;
  const alongY = aim.y / length;
  const from = isLying ? 6 : 1;
  const to = isLying ? 20 : 15;
  const gripX = alongX * (from + 4);
  const gripY = y + alongY * (from + 4);

  // Magazine, square to the barrel.
  pen.line(PALETTE.outline, 3, gripX, gripY, gripX - alongY * 6, gripY + Math.abs(alongX) * 6);
  pen.line(PALETTE.outline, 6, alongX * from, y + alongY * from, alongX * (to + 1), y + alongY * (to + 1));
  pen.line(PALETTE.gun, 4, alongX * from, y + alongY * from, alongX * (to - 3), y + alongY * (to - 3));
  pen.line(PALETTE.gun, 2, alongX * from, y + alongY * from, alongX * to, y + alongY * to);
  pen.circle(PALETTE.snout, gripX, gripY, 2);

  if (!isFiring) return;
  pen.circle(PALETTE.playerBullet, alongX * (to + 4), y + alongY * (to + 4), 4);
  pen.circle(PALETTE.white, alongX * (to + 3), y + alongY * (to + 3), 2);
}
