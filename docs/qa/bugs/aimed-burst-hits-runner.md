# Aimed burst can hit a player who runs right off the platform

**Status:** resolved by a design decision; see the end.
**Severity:** minor. It costs one hit, and running left is always safe.
**Owner:** game-designer (`docs/design/test-room.md`). The code follows the rules for aimed bursts as written; the criterion and the rules disagree.
**Found by:** a test in `tests/unit/robots.test.ts` that ran right from the start of the warning. It has been replaced to match the decision.

## Steps to reproduce

1. Get past the rifle-bot, so that it follows you to the right part of its patrol (its centre at x 744 or more).
2. Jump back over it and onto a thin platform.
3. When the aimed warning starts, hold Right and keep running.

In the simulation: rifle-bot fixed at x 776, player at x 640 on the lower platform, hold Right from the first frame of the warning.

## Expected

From the acceptance criteria at the time: a player on either thin platform who starts running when the warning starts, and keeps going, is missed by the whole aimed burst.

## Actual

The player runs off the right end of the platform and falls through the line of fire. Every hit found happened after leaving the platform.

- Rifle-bot at each of 25 fixed positions, player every 2 px: hit in 737 of 1,556 cases from the lower platform and 416 of 1,401 from the upper one.
- Running left, or dropping through from at least 2 tiles to the side: never hit.
- If the player stays on the platform and lets the rifle-bot come, it stands at the left end of its patrol and running right was never hit by the burst.

## Decision

The game-designer changed the requirement in `docs/design/test-room.md`. Only running **away** from the rifle-bot promises a miss: towards the side of its centre the player is already on, which is always left in this room. Running towards or past it is a risk and may be hit. The game code did not change.

Tests now cover running away from both platforms, on both sides of a rifle-bot almost directly below, and dropping through with it at least 2 tiles to the side.
