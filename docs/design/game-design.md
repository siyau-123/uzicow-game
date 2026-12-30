# Game design

Working title theme: **Bullet Bovine**

## Decided

Confirmed by the user.

- 2D side-on platformer, played in a web browser.
- The hero, Uzicow, is a cow who shoots uzis to kill enemies.
- A traditional run-and-gun bullet platformer in the style of Contra. That covers style of play only: all names, characters, levels and art are our own.
- The player moves with the keyboard.
- Robot enemies are really hard to kill. They take a lot of bullets, so that a kill feels rewarding.
- Single-player first. Two-player co-op may come later and is not in scope now.

## Proposed

**Not yet confirmed by the user.** Everything from here to the open questions is a proposal, including all numbers.

- **Story:** MeatCorp's robot butchers took the herd. Uzicow goes to get them back.
- **Tone:** bloodless cartoon. Robots burst into bolts and springs.
- **Controls:** arrows move and aim in 8 directions, Z jumps, hold X to fire, hold C to stand still while aiming. Down lies prone. Down + Z drops through thin platforms.
- **Uzi:** unlimited ammo, 10 shots per second, 1 damage per shot.
- **Health:** 3 hits per life, 3 lives, frequent checkpoints. Falling off the level costs a life.
- **Enemy bullets:** slower than the player's and brightly coloured.
- **Pickups, later:** dual uzis, spread, piercing or explosive rounds. Lost on death.
- **Levels:** farm, processing plant, freezer, corporate tower. Each ends in a boss. The first boss is a giant combine harvester with weak points.

### Tough robots that are fun to kill

The risk is the "bullet sponge": an enemy that takes many hits while nothing changes. These rules prevent it.

1. **Set toughness by time as well as hits.** Seconds to kill = hits ÷ 10, with every shot landing. A faster weapon shortens the time, so recheck this table when pickups arrive.
2. **Something changes every 10 hits (1 second of fire).** An armour plate breaks off, then sparks fly, then the core is exposed. Robots that take 40 or more hits also change behaviour before they die.
3. **Every hit shows.** A spark appears at the point of impact and only the struck part flashes. Never flash a whole boss or the whole screen, because rapid flashing can trigger seizures.
4. **Few at once.** At most 3 robots on screen, with no more than 80 hits (8 seconds of fire) between them. Bosses are exempt.
5. **A big payoff.** A robot's death brings a brief freeze, a small shake and a shower of parts. Its own bullets vanish.
6. **Dodge while shooting.** Every attack has a visible warning and can be avoided without leaving the fight.
7. **Never a wall.** Robots are not solid, and ordinary ones never lock the way forward. The player can jump over or go around them, but touching one costs a hit.
8. **Damage stays.** Robots do not heal when the player stops firing or moves away. They reset only when the player restarts from a checkpoint.

| Enemy | Hits to kill | Continuous fire | Role |
|---|---|---|---|
| Runner | 20 | 2.0 s | Charges along the ground |
| Flying drone | 20 | 2.0 s | Makes the player aim up |
| Wall turret | 30 | 3.0 s | Controls an area, cannot move |
| Rifle-bot | 40 | 4.0 s | Standard duel, with high and low bursts |
| Shield-bot, from the front | 60 (30 shield + 30 body) | 6.0 s | Rewards getting behind it |
| Shield-bot, from behind | 30 | 3.0 s | |
| Combine harvester boss | 240 (3 weak points × 80) | 24.0 s | Weak points open in turn, so the fight lasts longer than this |

**Consequence for runners.** A runner moves at 90 px/s and appears about 240 px away, so it arrives in about 2.7 s and takes 2.0 s to kill. Only a player who fires at once and rarely misses will stop it in time, so the usual answer must be to jump over it:

- It is 28 px tall and a full jump rises 56 px, so jumping on the spot clears it.
- It is slower than the player (90 against 120 px/s), so running away also works.
- It overshoots by at least 48 px before turning, which gives the player time to shoot it from behind.
- Runners arrive at least 1.5 s apart and never where there is no room to jump.

## Open questions for the user

**About the proposals**

- Do the MeatCorp story and the bloodless cartoon tone suit you?
- Is 4 seconds of non-stop fire right for a standard robot? You can judge this in the [test room](test-room.md).
- May players run past ordinary robots, or should some have to be destroyed to move on?
- Are the controls, health and lives, enemies and levels what you had in mind?

**Still undecided**

- Who is it for, and how hard should it be overall?
- What should make it stand out from other run-and-gun games?
- Keyboard only, or gamepad and touch later?
