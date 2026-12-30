# Browser tests cannot start while the game is running locally

**Status:** resolved; see the end.
**Severity:** minor. It affects development only, not the game.
**Owner:** systems-programmer (`playwright.config.ts`).

## Steps to reproduce

1. Run `npm run dev` and leave it open.
2. In another terminal, run `npm run test:e2e`.

## Expected

The browser tests start their own server on port 5199 and run.

## Actual

No test runs, and the command exits with code 1:

```
Error: Found another Vite dev process for this project at http://localhost:56844/
Pass --bypass-lock to bypass this check.
Error: Process from config.webServer was not able to start. Exit code: 1
```

Vite allows one dev server per project unless told otherwise. The same error can appear when `npm run test:e2e` is run twice in a row, because the first server is still closing. With no other server running, all 5 tests pass.

## Resolution

The browser tests now build the game in `e2e` mode into `dist-e2e/` and serve that build, so an open dev server no longer matters. Verified by the systems-programmer, twice with a dev server running and twice without; not re-tested by QA.
