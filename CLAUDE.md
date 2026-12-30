# Uzicow

A 2D platformer that runs in the browser. Phaser 4, TypeScript, Vite.

## Commands

| Command | Does |
|---|---|
| `npm ci` | Install dependencies (needed in a fresh checkout) |
| `npm run dev` | Run the game locally |
| `npm run check` | Lint, type check, unit and level tests, production build |
| `npm run test:e2e` | Browser tests against the real game |

## Working as a team

The main session is the **lead**. It talks to the user, writes task briefs, delegates to the agents in `.claude/agents/`, and commits. Agents do not delegate to each other or commit.

Each path has one owner. Only the owner edits it; anyone may read it.

| Owner | Paths |
|---|---|
| lead | `CLAUDE.md`, `.claude/`, `docs/backlog.md`, `docs/architecture.md`, `src/types/` |
| game-designer | `docs/design/`, `src/config/` |
| gameplay-programmer | `src/entities/`, `src/mechanics/` |
| systems-programmer | `src/core/`, `src/scenes/`, `src/ui/`, `src/main.ts`, `index.html`, `.github/`, root config files |
| level-builder | `levels/` |
| asset-artist | `assets/`, `docs/art/` |
| qa-tester | `tests/`, `docs/qa/` |

- An agent that needs a change outside its paths says so in its report. The lead passes it on.
- Run agents in parallel only when their paths do not overlap. Settle shared types in `src/types/` first.
- Agents start without the conversation. A brief must name the spec, the files involved, and what done looks like.
- Send a small fix straight to the owner of the path. Use `/new-feature` for new behaviour.
- The user decides whether the game feels good. Do not mark a feel-related task done before they have played it.

## Code rules

- Tuning numbers (speeds, heights, timings, damage) go in `src/config/`, never inline.
- `src/mechanics/` and `src/config/` must not import Phaser. ESLint enforces this.
- Movement and timers scale with elapsed time, not frame count.
- Never skip or weaken a test to make it pass.

See `docs/architecture.md` for technical decisions and `docs/backlog.md` for what is next.
