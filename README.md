# Sokoban Isometric

A premium isometric Sokoban puzzle game with code-drawn 3D tiles, synthesized audio, particle effects, and 25 progressive levels. All graphics are rendered programmatically — zero image assets. All sound effects are generated via Web Audio API — zero audio files.

## Features

- **Isometric rendering** — Classic 2:1 ratio projection with depth-sorted 3D tiles
- **Code-drawn graphics** — Floors, walls, crates, targets, and player built entirely from PixiJS Graphics primitives
- **Synthesized SFX** — Footsteps, push thuds, chimes, arpeggios, and error buzzes generated with Web Audio API oscillators and filters
- **Ambient soundscape** — Warm background pad from detuned oscillators with LFO modulation
- **Smooth movement** — Interpolated player (150ms) and crate (200ms) animations with elastic overshoot
- **Particle effects** — Push dust, target sparkles, and level-complete confetti
- **25 levels** across 4 difficulty phases, from single-crate tutorials to 6-crate master puzzles
- **Undo system** — Unlimited undo depth with reverse animations and visual feedback
- **Star ratings** — 1-3 stars per level based on move count vs par
- **Progress persistence** — Unlock state, scores, and audio settings saved to localStorage
- **Title screen** — Animated isometric demo level with pulsing start prompt
- **Level select** — 5-column grid with mini isometric previews and completion states
- **Settings panel** — Master, SFX, and music volume controls with mute toggle
- **Responsive viewport** — Auto-zoom to fit any screen size with 15% padding

## Quick Start

```bash
npm install
npm run dev     # Vite dev server at localhost:5173
npm run build   # Production build to dist/
npm test        # 128 unit tests
```

## Controls

| Key | Action |
|-----|--------|
| Arrow Keys / WASD | Move (mapped to isometric directions) |
| Z | Undo last move |
| R | Restart current level |
| M | Toggle mute |
| Escape | Open level select |

## Levels

| Phase | Levels | Crates | Description |
|-------|--------|--------|-------------|
| 1 — Learn the Rules | 1–5 | 1–2 | Single pushes, dead ends, basic undo |
| 2 — Think Ahead | 6–12 | 3–4 | Multi-crate planning, corridors, alcoves |
| 3 — Master Puzzler | 13–20 | 5–6 | Warehouses, labyrinths, grand halls |
| 4 — Bonus | 21–25 | 4–6 | Designed for isometric visual impact |

## Tech Stack

- **TypeScript** (strict mode)
- **PixiJS v7** — Isometric rendering, particles, text
- **Web Audio API** — Synthesized SFX and ambient pad
- **Vite** — Bundler and dev server
- **Node.js test runner** — Unit tests via `node:test`

## Architecture

```
src/
  engine/          Pure TypeScript game logic (zero browser dependencies)
    engine.ts        Movement validation, push logic, undo/redo, completion detection
    levels.ts        25 level definitions in standard Sokoban grid notation
    types.ts         Tile, Direction, Position, GameState, Move interfaces
    scoring.ts       Star rating calculation (3★ ≤ par, 2★ ≤ 1.5× par, 1★ above)

  view/            PixiJS rendering layer
    iso-renderer.ts  Isometric coordinate transforms, depth sorting, tile rendering
    tile-factory.ts  Code-drawn floor, wall, crate, target, player graphics
    particle-system.ts  Dust, sparkle, confetti effects (max 200 active)
    camera.ts        Auto-zoom to fit, smooth lerp follow
    animations.ts    Concurrent player+crate interpolation with input queueing
    hud.ts           Move counter, level name, fade-out control hints

  audio/           Web Audio API layer
    synth-sfx.ts     7 synthesized sound effects (oscillators + filters)
    audio-manager.ts Volume state management, mute toggle, ambient pad

  screens/         Screen state machine
    screen-manager.ts  TITLE → GAME → LEVEL_SELECT → SETTINGS transitions
    title-screen.ts    Animated demo level background
    level-select.ts    Grid with mini previews, lock/star states
    game-screen.ts     Main gameplay integration
    settings-panel.ts  Volume sliders, controls, reset progress

  utils/           Shared utilities
    iso-math.ts      Grid ↔ screen coordinate conversion, sort order, zoom-to-fit
    easing.ts        Ease-out and elastic easing functions
    colors.ts        Color palette and isometric dimension constants
```

The engine is pure TypeScript with zero browser dependencies — it runs identically in Node.js and the browser. The view layer subscribes to engine events (`move`, `push`, `complete`, `undo`, etc.) and handles all rendering, animation, and audio.

## Testing

```bash
npm test    # 128 tests across 12 test files
```

Tests cover engine logic, isometric math, tile colors, particle lifecycle, camera calculations, animation state machines, audio manager state, HUD formatting, screen transitions, level data validation, and star rating boundaries.

## Build

```bash
npm run build
```

Produces a single `index.html` + JS bundle in `dist/`. Bundle size ~510 KB. No image or audio asset files — everything is generated at runtime.

## License

MIT
