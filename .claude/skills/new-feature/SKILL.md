---
name: new-feature
description: Take a gameplay or system feature from idea to playtest using the agent team. Use when the user asks for new game behaviour, not for small fixes.
argument-hint: [feature description]
---
Feature: $ARGUMENTS

You are the lead. Follow the ownership table in `CLAUDE.md`.

1. **Spec.** Have game-designer write `docs/design/<feature>.md` and any tuning values. Show the user a short summary with the open questions, and wait for their approval.
2. **Contract.** If more than one agent will build this, define what they share in `src/types/`. Record lasting technical decisions in `docs/architecture.md`.
3. **Build.** Brief only the agents the feature needs. Run them in parallel when their paths do not overlap and neither needs the other's output.
4. **Integrate.** Run `npm run check` and `npm run test:e2e` yourself. Send failures to the owner of the path.
5. **Test.** Have qa-tester check the build against the spec. Send bugs to their owners, then have qa-tester retest. If a bug survives two rounds, stop and tell the user.
6. **Review.** Run `/code-review` on the changes and pass on the findings that matter.
7. **Hand over.** Update `docs/backlog.md`. Tell the user what to try, what was verified, and which feel questions need their judgement.
