# Test room

**Goal:** one small room where the user can play the basic movement and shooting, and judge whether a tough robot is fun to kill. Plain shapes only.

**Status:** approved. The game reads the values below from `src/config/`; keep the two in step.

## Behaviour

**Room.** 60 × 17 tiles, two screens wide. The camera follows the player sideways and stops at the ends. Columns count from 0 on the left; the floor is solid except for the pit.

| Columns | Contents |
|---|---|
| 2 | Player start |
| 12 | Armoured dummy |
| 16–25 | Solid blocks 1, 2 and 3 tiles high, each 2 wide with 2 tiles between |
| 28–32 | Pit, 5 tiles wide |
| 36–43 | Two thin platforms, 3 and 6 tiles above the floor |
| 44–50 | Rifle-bot's patrol |
| 58 | Turret, 3 tiles up, against the end wall |
| 59 | End wall |

**Arrows and aim.** Shots go where the arrows point, or the way Uzicow faces if none are held.

| Arrows held | On the ground | On the ground with C | In the air (C has no effect) |
|---|---|---|---|
| None | Stand, aim forward | Stand, aim forward | Aim forward |
| Side | Run, aim forward | Stand, aim that way | Move, aim that way |
| Up | Stand, aim up | Stand, aim up | Aim up |
| Up + side | Run, aim diagonally up | Stand, aim diagonally up | Move, aim diagonally up |
| Down | **Lie prone**, aim forward | Stand, aim straight down | Aim straight down |
| Down + side | **Run**, aim diagonally down | Stand, aim diagonally down | Move, aim diagonally down |

- **Opposite keys:** the one pressed last wins. When it is released, the other takes over. If both go down in the same frame, they cancel out.
- **Prone:** only Down alone on the ground does this. The player cannot move while prone. Landing with Down held goes prone.
- **Lost focus:** if the browser window loses focus, all keys count as released.

**Jump**
- Holding Z gives the full height. Releasing it early gives a lower jump, never below the shortest height.
- Z still works just after walking off a ledge (coyote time), but not after a jump or a drop.
- Z pressed just before landing jumps on landing (jump buffer). This is always a jump, even with Down held.
- **Prone + Z:** drops through a thin platform. On solid ground, or if any part of the body is over solid ground, it does nothing. If Down and Z are pressed in the same frame, Down counts first.
- **Any other grounded state + Z:** jumps. This includes Down + side and C + Down.
- A drop ignores only the platform being left, so a lower one still catches the player. Thin platforms can be jumped up through.
- Hitting a ceiling ends the rise at once.

**Uzi.** The first shot leaves as soon as X is pressed. Tapping cannot beat the fire rate. Bullets stop at solid tiles, robots and the screen edge, and pass through thin platforms.

**All shots** start at the centre of the shooter's body, at gun height; the turret's start at its own centre. Bullet speed is the total speed along the direction of travel, so diagonal shots are no faster.

**Robots.** They are not solid. Each hit makes a spark and flashes the struck part. Hit and muzzle flashes may repeat at the fire rate because they cover only a small area; anything larger flashes at most 3 times per second. Damage never heals.

| Hits taken | Dummy and rifle-bot (40 hits) | Turret (30 hits) |
|---|---|---|
| 10 | First plate falls off | Cover falls off |
| 20 | Second plate falls off, sparks | Core exposed, sparks |
| 30 | Core exposed and blinking | Destroyed |
| 40 | Destroyed | |

- **Destruction:** brief freeze, small shake, flying parts. That robot's bullets vanish. The freeze pauses the whole simulation; keys pressed during it are remembered and act when it ends.
- **Dummy:** never attacks and is harmless to touch. It returns at full health after a delay, counted from the moment of destruction, freeze included.
- **Turret:** when the player is in range, it glows, then fires one shot at where the player was when the glow began.
- **Rifle-bot:** when the player is in range, it repeats: walk towards the player, raise or lower its rifle as a warning, fire 3 level shots, recover. Bursts alternate **high** (lie prone) and **low** (jump), starting with high after every restart. It turns only while walking and never leaves its patrol.
- **Aimed burst:** if the player is on the ground or a platform, with feet above the rifle-bot's head, when a warning starts, that burst is aimed instead. All 3 shots follow the line from the rifle (at high shot height) to the player's body centre at that moment, at normal bullet speed. They pass through thin platforms. The warning shows the line. An aimed burst does not use up a turn in the high/low order. Running **away** always dodges it: sideways, towards the side of the rifle-bot's centre that the player's centre is already on, however small the offset. In this room that is always left, because the platforms end where the patrol begins. Running towards or past the rifle-bot is a risk and may be hit. Jumping or dropping through can also dodge it, but not when the rifle-bot is almost directly below; there, only running away is safe. A player in the air when the warning starts gets the normal high or low burst.
- **Rifle-bot damage:** each lost plate (hits 10 and 20) makes it stagger; exposing the core at hit 30 does not. But a stagger waits until any warning or burst has finished. With its core exposed, it walks faster and recovers sooner.
- **Range** is the straight-line distance between body centres. A turret or rifle-bot shot from out of range wakes up, attacks, and stays awake until a restart. Once destroyed, both stay destroyed until a restart.

**Taking damage.** An enemy bullet, or touching the turret or rifle-bot, costs 1 hit. The player then blinks, starting visible, and cannot be hurt for a short time; bullets pass through. There is no knockback or loss of control, so a hit in mid-air never ruins a jump. Two hits in the same frame count as one. Still touching a robot when protection ends costs another hit.

**Death and restart.** Losing the third hit, or falling into the pit even while protected, is death. The whole room resets and the player is back at the start. Lives are unlimited here. R restarts at any time. Z held through a restart does nothing until pressed again.

**On-screen text.** Player hits left, and hits taken by the last robot shot.

## Tuning values

| Name | Value | Unit |
|---|---|---|
| Tile size | 16 | px |
| Player body, standing or in the air | 12 × 28 | px |
| Player body, prone | 12 × 14 | px |
| Run speed, reached and lost instantly, same in the air | 120 | px/s |
| Full jump height | 56 (3.5 tiles) | px |
| Time to top of full jump | 0.40 | s |
| Shortest jump height | 20 | px |
| Fastest fall | 360 | px/s |
| Coyote time | 0.08 | s |
| Jump buffer | 0.10 | s |
| Fire rate | 10 | shots/s |
| Damage per shot | 1 | hit |
| Player bullet speed | 360 | px/s |
| Player bullet size | 4 × 4 | px |
| Gun height above feet, standing / prone | 20 / 7 | px |
| Enemy bullet speed | 140 | px/s |
| Enemy bullet size | 6 × 6 | px |
| Dummy / turret / rifle-bot toughness | 40 / 30 / 40 | hits |
| Dummy body | 16 × 32 | px |
| Turret body | 16 × 16 | px |
| Dummy return delay | 2.0 | s |
| Turret and rifle-bot range | 192 (12 tiles) | px |
| Turret time between shots, including 0.4 s glow | 1.5 | s |
| Rifle-bot body | 16 × 32 | px |
| Rifle-bot walk speed, normal / core exposed | 40 / 60 | px/s |
| Rifle-bot walk time | 0.6 | s |
| Rifle-bot warning time | 0.5 | s |
| Rifle-bot time between shots in a burst | 0.2 | s |
| Rifle-bot recovery, normal / core exposed | 0.5 / 0.25 | s |
| Rifle-bot stagger | 0.2 | s |
| Rifle-bot shot height above floor, high / low | 20 / 7 | px |
| Destruction freeze | 0.08 | s |
| Destruction shake | 3 for 0.2 | px, s |
| Blink rate, protected player / exposed core (never above 3) | 3 / 2 | blinks/s |
| Player health | 3 | hits |
| Protection after a hit | 1.2 | s |
| Death to restart | 0.7 | s |

**How these fit together**
- **Jump:** 56 px in 0.40 s means gravity of 700 px/s² and a take-off speed of 280 px/s. Rise and fall take 0.80 s, so a running jump covers 0.80 × 120 = 96 px (6 tiles). Levels should ask for no more than 5-tile gaps and 3-tile steps.
- **High burst:** the bullets span 17–23 px above the floor, over a prone player 14 px tall.
- **Low burst:** three bullets take 0.53 s to pass a player standing still. A full jump keeps the feet above them (10 px) for 0.73 s.

## Acceptance criteria

Times allow ±0.04 s and heights ±3 px unless stated.

- [ ] Running covers 120 px in 1 second (±4 px).
- [ ] A full jump rises 56 px and lands 0.80 s after take-off on level ground. It gets onto the 3-tile block.
- [ ] The quickest tap of Z rises 20 px.
- [ ] A running jump clears the 5-tile pit.
- [ ] Z pressed 0.05 s after walking off a ledge jumps; at 0.12 s it does not.
- [ ] Z pressed 0.05 s before landing jumps on landing; at 0.15 s before, it does not.
- [ ] Every cell of the arrows and aim table behaves as written, facing left and right.
- [ ] Holding Left then adding Right moves right; releasing Right moves left again.
- [ ] Prone + Z on the upper thin platform lands on the lower one. On solid floor, the player does not leave the ground.
- [ ] Down + side + Z jumps, on both solid floor and thin platforms.
- [ ] Holding X for 5 seconds fires 50 shots (±1).
- [ ] The dummy changes visibly at hits 10, 20 and 30, and is destroyed by hit 40, not 39.
- [ ] With continuous fire from a standstill, the dummy is destroyed 3.9 s (±0.1 s) after the first hit lands: 40 hits have 39 gaps between them.
- [ ] After 15 hits and a 10-second pause, the dummy needs exactly 25 more.
- [ ] The dummy returns undamaged 2.0 s after it is destroyed.
- [ ] The turret is destroyed by its 30th hit and the rifle-bot by its 40th.
- [ ] A player lying prone on the floor is missed by every high burst. A player who stands still on the floor and jumps in time is missed by a whole low burst.
- [ ] A player standing still on either thin platform, within range, is hit by an aimed burst.
- [ ] A player on either thin platform who runs away from the rifle-bot (left, in this room) from the start of the warning, and keeps going, is missed by the whole aimed burst. So is one who drops through at that moment with the rifle-bot at least 2 tiles to the side. A player who runs towards or past it may be hit.
- [ ] The player can jump over the rifle-bot without being hit by touching it.
- [ ] After a hit, no further hit registers for 1.2 s, and movement is not interrupted.
- [ ] The third hit, or a fall into the pit, returns the player to the start, in control, within 1.0 s of the moment of death. For the pit, that is when the player falls below the room, not when they leave the ledge. All robots are undamaged.
- [ ] Jump height and fire rate stay within the limits above at both 60 and 144 frames per second.

## Feel goals

For the user to judge by playing.

- Running and jumping feel quick and obedient.
- Holding X feels powerful, even though robots are tough.
- Four seconds on the rifle-bot feels like a fight, not a wait. You can see that you are winning.
- Its destruction makes you want to do it again.
- When you get hit, you know why.

## Out of scope

Sound, final art, lives, checkpoints, pickups, menus, co-op, gamepad and touch, and the runner, drone, shield-bot and boss.

## Open questions

- Do arrows with Z, X and C suit your hands and keyboard? Some keyboards cannot register certain combinations of several keys at once.
- After playing: should robots be tougher, weaker or about the same?
- After playing: is 3 hits before death right?
