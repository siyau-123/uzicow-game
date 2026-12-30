# Architecture

## Layers

| Folder | Holds | May import |
|---|---|---|
| `src/config/` | Tuning values | nothing |
| `src/mechanics/` | The simulation: movement, bullets, robots, health | config, types |
| `src/core/` | Input, audio, saves, level loading | Phaser, config, types |
| `src/entities/` | Draws the player, robots, bullets and effects | Phaser, config, types |
| `src/ui/` | HUD, menus | Phaser, core, config, types |
| `src/scenes/` | Connects everything | everything |

ESLint enforces the limits on `config` and `mechanics`.

## Decisions

- **Resolution:** 480×270, scaled to fit the window with pixel-art filtering. It scales evenly to 1080p.
- **Simulation:** all game rules run in `src/mechanics/` as a fixed-step simulation (120 steps per second) with its own tile collision. It does not use Phaser's physics. This gives the same result at any frame rate, and rules can be tested without a browser.
- **Data flow, once per frame:** `core` turns keys into an `ActionState`; the scene passes it to `GameSimulation.update()`; `entities` and `ui` draw the resulting state and events. Drawing code never changes the simulation. The contracts are in `src/types/`.
- **Camera:** the simulation decides its position, because bullets end at the screen edge. The scene copies it to Phaser.
- **Long frames:** elapsed time is capped at 0.1 s per update, so the game slows down instead of jumping ahead.
- **Levels:** Tiled JSON (`.json`, orthogonal, uncompressed layer data). Layer names, object types and tile size will be set here when level loading is built.
- **Assets:** imported through Vite (`import url from '../../assets/...'`), so a missing file fails the build.
- **Test access:** dev and `e2e` builds expose the game as `window.__GAME__`. Production builds do not. Browser tests build in `e2e` mode into `dist-e2e/`.
- **TypeScript 6.0:** held back because typescript-eslint does not support version 7 yet.
