# Architecture

## Layers

| Folder | Holds | May import |
|---|---|---|
| `src/config/` | Tuning values | nothing |
| `src/mechanics/` | Rules, as plain TypeScript | config, types |
| `src/core/` | Input, camera, audio, saves, level loading | Phaser, mechanics, config, types |
| `src/entities/` | Player, enemies, pickups | Phaser, core, mechanics, config, types |
| `src/ui/` | HUD, menus | Phaser, core, config, types |
| `src/scenes/` | Connects everything | everything |

ESLint enforces the limits on `config` and `mechanics`.

## Decisions

- **Resolution:** 480×270, scaled to fit the window with pixel-art filtering. It scales evenly to 1080p.
- **Physics:** Phaser Arcade. It is simple and suits tile-based platformers.
- **Levels:** Tiled JSON (`.json`, orthogonal, uncompressed layer data). Layer names, object types and tile size will be set here when level loading is built.
- **Assets:** imported through Vite (`import url from '../../assets/...'`), so a missing file fails the build.
- **Test access:** dev builds expose the game as `window.__GAME__`. Production builds do not.
- **TypeScript 6.0:** held back because typescript-eslint does not support version 7 yet.
