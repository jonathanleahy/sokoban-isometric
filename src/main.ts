import * as PIXI from 'pixi.js';
import { ScreenState } from './types.js';
import { ScreenManager } from './screens/screen-manager.js';
import { TitleScreen } from './screens/title-screen.js';
import { LevelSelectScreen } from './screens/level-select.js';
import { GameScreen } from './screens/game-screen.js';
import { SettingsPanel } from './screens/settings-panel.js';
import { AudioManager } from './audio/audio-manager.js';
import { calculateStarRating } from './engine/scoring.js';
import { COLORS } from './utils/colors.js';
import type { SaveData } from './engine/types.js';

const SAVE_KEY = 'sokoban-iso-save';

function getDefaultSave(): SaveData {
  return {
    unlockedLevel: 1,
    lastPlayedLevel: 1,
    levelScores: {},
    isMuted: false,
    masterVolume: 50,
    sfxVolume: 50,
    musicVolume: 50,
  };
}

function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // localStorage unavailable
  }
  return getDefaultSave();
}

function saveSave(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // localStorage unavailable
  }
}

async function main(): Promise<void> {
  const app = new PIXI.Application({
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: COLORS.BG_TOP,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });

  document.body.appendChild(app.view as HTMLCanvasElement);

  // Background gradient
  const bgGraphics = new PIXI.Graphics();
  function drawBackground(): void {
    bgGraphics.clear();
    bgGraphics.beginFill(COLORS.BG_TOP);
    bgGraphics.drawRect(0, 0, app.screen.width, app.screen.height / 2);
    bgGraphics.endFill();
    bgGraphics.beginFill(COLORS.BG_BOTTOM);
    bgGraphics.drawRect(0, app.screen.height / 2, app.screen.width, app.screen.height / 2);
    bgGraphics.endFill();
  }
  drawBackground();
  app.stage.addChildAt(bgGraphics, 0);

  // Vignette overlay
  const vignette = new PIXI.Graphics();
  function drawVignette(): void {
    vignette.clear();
    vignette.beginFill(0x000000, 0.3);
    vignette.drawRect(0, 0, app.screen.width, 40);
    vignette.drawRect(0, app.screen.height - 40, app.screen.width, 40);
    vignette.drawRect(0, 0, 40, app.screen.height);
    vignette.drawRect(app.screen.width - 40, 0, 40, app.screen.height);
    vignette.endFill();
  }
  drawVignette();

  // Audio
  const audioManager = new AudioManager();

  // State
  let save = loadSave();
  const screenManager = new ScreenManager();

  // Screens
  let titleScreen: TitleScreen | null = null;
  let levelSelect: LevelSelectScreen | null = null;
  let gameScreen: GameScreen | null = null;
  let settingsPanel: SettingsPanel | null = null;

  // Restore audio state
  audioManager.state.fromSaveData({
    masterVolume: save.masterVolume,
    sfxVolume: save.sfxVolume,
    musicVolume: save.musicVolume,
    isMuted: save.isMuted,
  });

  function showScreen(screen: ScreenState): void {
    // Clear existing
    titleScreen?.destroy();
    titleScreen = null;
    levelSelect?.destroy();
    levelSelect = null;
    gameScreen?.destroy();
    gameScreen = null;
    settingsPanel?.destroy();
    settingsPanel = null;

    // Remove non-permanent children (keep bg and vignette)
    while (app.stage.children.length > 1) {
      app.stage.removeChildAt(app.stage.children.length - 1);
    }

    app.stage.addChild(vignette);

    switch (screen) {
      case ScreenState.TITLE: {
        titleScreen = new TitleScreen(app.screen.width, app.screen.height);
        app.stage.addChild(titleScreen.getContainer());
        break;
      }
      case ScreenState.GAME: {
        gameScreen = new GameScreen(app, audioManager);
        gameScreen.loadLevel(save.lastPlayedLevel);
        gameScreen.setOnLevelComplete((levelId, moves, stars) => {
          // Save progress
          if (!save.levelScores[levelId] || moves < save.levelScores[levelId].bestMoves) {
            save.levelScores[levelId] = { bestMoves: moves, starRating: stars };
          }
          if (levelId < 25) {
            save.unlockedLevel = Math.max(save.unlockedLevel, levelId + 1);
            save.lastPlayedLevel = levelId + 1;
            saveSave(save);
            gameScreen?.loadLevel(levelId + 1);
          } else {
            // Show completion message
            const msg = new PIXI.Text('Congratulations! All levels complete!', {
              fontFamily: 'Georgia, serif',
              fontSize: 36,
              fill: 0xffd700,
              align: 'center',
            });
            msg.anchor.set(0.5);
            msg.x = app.screen.width / 2;
            msg.y = app.screen.height / 2;
            app.stage.addChild(msg);
            saveSave(save);
          }
        });
        gameScreen.setOnEscape(() => {
          screenManager.transitionTo(ScreenState.LEVEL_SELECT);
        });
        break;
      }
      case ScreenState.LEVEL_SELECT: {
        levelSelect = new LevelSelectScreen(app.screen.width, app.screen.height);
        levelSelect.buildGrid(app.screen.width, app.screen.height, save.unlockedLevel, save.levelScores);
        levelSelect.setOnSelect((id) => {
          save.lastPlayedLevel = id;
          saveSave(save);
          screenManager.transitionTo(ScreenState.GAME);
        });
        app.stage.addChild(levelSelect.getContainer());
        break;
      }
      case ScreenState.SETTINGS: {
        settingsPanel = new SettingsPanel(app.screen.width, app.screen.height, audioManager);
        settingsPanel.setOnClose(() => {
          screenManager.goBack();
        });
        settingsPanel.setOnReset(() => {
          if (confirm('Are you sure? This will erase all progress.')) {
            save = getDefaultSave();
            saveSave(save);
            screenManager.transitionTo(ScreenState.TITLE);
          }
        });
        app.stage.addChild(settingsPanel.getContainer());
        break;
      }
    }
  }

  screenManager.onChange((screen) => {
    showScreen(screen);
  });

  // Initial screen
  if (save.lastPlayedLevel > 1 || Object.keys(save.levelScores).length > 0) {
    screenManager.transitionTo(ScreenState.GAME);
  } else {
    showScreen(ScreenState.TITLE);
  }

  // Keyboard input
  let audioInitialized = false;
  window.addEventListener('keydown', async (e) => {
    // Initialize audio on first interaction
    if (!audioInitialized) {
      await audioManager.init();
      audioManager.startAmbient();
      audioInitialized = true;
    }

    const currentScreen = screenManager.getCurrentScreen();

    if (e.key === 'm' || e.key === 'M') {
      audioManager.toggleMute();
      save.isMuted = audioManager.isMuted();
      saveSave(save);
      return;
    }

    switch (currentScreen) {
      case ScreenState.TITLE:
        screenManager.transitionTo(ScreenState.GAME);
        break;
      case ScreenState.GAME:
        gameScreen?.handleKeyDown(e.key);
        break;
      case ScreenState.LEVEL_SELECT:
        if (e.key === 'Escape') {
          screenManager.goBack();
        }
        break;
      case ScreenState.SETTINGS:
        if (e.key === 'Escape') {
          screenManager.goBack();
        }
        break;
    }
  });

  // Click for title screen settings gear and click-to-move
  window.addEventListener('pointerdown', async () => {
    if (!audioInitialized) {
      await audioManager.init();
      audioManager.startAmbient();
      audioInitialized = true;
    }
  });

  // Game loop
  app.ticker.add((delta) => {
    const dt = delta * (1000 / 60); // Convert to ms

    if (titleScreen) {
      titleScreen.update(dt);
    }
    if (gameScreen) {
      gameScreen.update(dt);
    }
  });

  // Resize
  window.addEventListener('resize', () => {
    app.renderer.resize(window.innerWidth, window.innerHeight);
    drawBackground();
    drawVignette();
  });
}

main().catch(console.error);
