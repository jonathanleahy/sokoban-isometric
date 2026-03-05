# Sokoban Isometric

A Sokoban puzzle game with isometric rendering, synthesized audio, and 25 progressive levels. Built with TypeScript, PixiJS v7, and Web Audio API.

## Quick Start

```bash
npm install
npm run dev     # Vite dev server at localhost:5173
npm run build   # Production build to dist/
npm test        # Run all unit tests
```

## Architecture

### Engine (from P021 — zero modifications)
Pure TypeScript game engine with zero browser dependencies. Handles grid state, movement validation, push logic, undo/redo, and completion detection.

### View Layer (new for P041)
- **Isometric Renderer**: 2:1 ratio projection with depth sorting
- **Tile Factory**: All tiles drawn as PixiJS Graphics (no image assets)
- **Particle System**: Dust, sparkle, confetti effects (max 200 active)
- **Camera**: Auto-zoom to fit with smooth lerp follow
- **Animations**: Interpolated movement with input queueing
- **HUD**: Move counter, level name, fade-out hints

### Audio (pure Web Audio API)
- Synthesized SFX via oscillators and filters
- Ambient pad via detuned oscillators + LFO
- Volume controls with localStorage persistence

### Screens
- Title screen with animated isometric demo
- Level select grid (5 columns, mini previews, star ratings)
- Game screen (engine + renderer + audio + particles)
- Settings panel (volume sliders, controls, reset progress)

## Controls

| Key | Action |
|-----|--------|
| Arrow Keys / WASD | Move |
| Z | Undo |
| R | Restart |
| M | Toggle mute |
| Escape | Level select |

## Levels

25 levels across 4 phases:
- **Phase 1** (1-5): Learn the Rules — 1-2 crates
- **Phase 2** (6-12): Think Ahead — 3-4 crates
- **Phase 3** (13-20): Master Puzzler — 5-6 crates
- **Phase 4** (21-25): Bonus — designed for isometric visual impact

## Technical Details

- **Zero image files**: All graphics drawn with PixiJS Graphics
- **Zero audio files**: All SFX via Web Audio API oscillators
- **Bundle size**: ~509 KB (under 1MB target)
- **Save key**: `sokoban-iso-save` in localStorage
