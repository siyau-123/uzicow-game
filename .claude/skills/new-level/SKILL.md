---
name: new-level
description: Design, build and test a new level using the agent team. Use when the user asks for a new level or a major rework of one.
argument-hint: [level idea]
---
Level: $ARGUMENTS

You are the lead. This needs working player movement and level loading. If either is missing, say so and stop.

1. **Brief.** Have game-designer write `docs/design/levels/<level>.md`: the idea it teaches, its difficulty, length, a beat-by-beat outline, and which existing enemies and hazards it uses. Get the user's approval.
2. **Gaps.** If it needs a new enemy, mechanic or tile, tell the user. Build new behaviour with `/new-feature` first.
3. **Build.** Have level-builder make the level in `levels/`.
4. **Test.** Have qa-tester check the file, and play from start to goal with real input where possible. Send problems back to level-builder.
5. **Hand over.** Show the user a screenshot, and state whether the level was actually completed from start to finish or only checked on paper.
