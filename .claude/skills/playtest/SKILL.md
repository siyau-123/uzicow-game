---
name: playtest
description: Have the QA agent play the current build and report what works and what is broken. Use when the user asks to playtest or check the state of the game.
argument-hint: [area to focus on]
---
Focus: $ARGUMENTS (if empty, cover the whole game)

1. Run `npm run check` and `npm run test:e2e`. If the game does not boot, report that and stop.
2. Have qa-tester play the focus area against the specs in `docs/design/`, taking screenshots and filing bugs.
3. Add confirmed bugs to `docs/backlog.md`, most severe first.
4. Tell the user what works, what is broken, and what only they can judge. Do not fix anything unless they ask.
