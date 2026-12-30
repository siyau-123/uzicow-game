import type { RobotPlacement } from '../types/simulation';
import { Dummy } from './Dummy';
import { RifleBot } from './RifleBot';
import type { Robot, Target } from './Robot';
import { Turret } from './Turret';

export function createRobot(id: number, { kind, position, patrol }: RobotPlacement, target: Target): Robot {
  switch (kind) {
    case 'dummy':
      return new Dummy(id, position, target);
    case 'turret':
      return new Turret(id, position, target);
    case 'rifle-bot':
      return new RifleBot(id, position, patrol, target);
  }
}
