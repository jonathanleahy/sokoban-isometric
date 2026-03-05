import * as PIXI from 'pixi.js';
import type { AudioManager } from '../audio/audio-manager.js';

export class SettingsPanel {
  private container: PIXI.Container;
  private audioManager: AudioManager | null;
  private onClose: (() => void) | null = null;
  private onReset: (() => void) | null = null;

  constructor(width: number, height: number, audioManager: AudioManager | null) {
    this.container = new PIXI.Container();
    this.audioManager = audioManager;

    // Background overlay
    const bg = new PIXI.Graphics();
    bg.beginFill(0x000000, 0.7);
    bg.drawRect(0, 0, width, height);
    bg.endFill();
    bg.eventMode = 'static';
    this.container.addChild(bg);

    // Panel
    const panelWidth = 400;
    const panelHeight = 500;
    const panelX = (width - panelWidth) / 2;
    const panelY = (height - panelHeight) / 2;

    const panel = new PIXI.Graphics();
    panel.beginFill(0x2a2a4a);
    panel.drawRoundedRect(panelX, panelY, panelWidth, panelHeight, 12);
    panel.endFill();
    this.container.addChild(panel);

    // Title
    const title = new PIXI.Text('Settings', {
      fontFamily: 'Arial, sans-serif',
      fontSize: 24,
      fill: 0xffffff,
    });
    title.anchor.set(0.5, 0);
    title.x = width / 2;
    title.y = panelY + 20;
    this.container.addChild(title);

    // Volume labels
    const labels = ['Master Volume', 'SFX Volume', 'Music Volume'];
    const yPositions = [panelY + 80, panelY + 150, panelY + 220];
    for (let i = 0; i < labels.length; i++) {
      const label = new PIXI.Text(labels[i], {
        fontFamily: 'Arial, sans-serif',
        fontSize: 16,
        fill: 0xcccccc,
      });
      label.x = panelX + 30;
      label.y = yPositions[i];
      this.container.addChild(label);

      // Slider track
      const track = new PIXI.Graphics();
      track.beginFill(0x444466);
      track.drawRoundedRect(panelX + 30, yPositions[i] + 30, panelWidth - 60, 8, 4);
      track.endFill();
      this.container.addChild(track);
    }

    // Mute button
    const muteBtn = new PIXI.Text('M - Toggle Mute', {
      fontFamily: 'Arial, sans-serif',
      fontSize: 16,
      fill: 0xaaaaaa,
    });
    muteBtn.x = panelX + 30;
    muteBtn.y = panelY + 290;
    this.container.addChild(muteBtn);

    // Controls info
    const controlsTitle = new PIXI.Text('Controls', {
      fontFamily: 'Arial, sans-serif',
      fontSize: 18,
      fill: 0xffffff,
    });
    controlsTitle.x = panelX + 30;
    controlsTitle.y = panelY + 320;
    this.container.addChild(controlsTitle);

    const controls = [
      'Arrow Keys / WASD - Move',
      'Z - Undo',
      'R - Restart Level',
      'M - Toggle Mute',
      'Escape - Menu',
    ];
    for (let i = 0; i < controls.length; i++) {
      const text = new PIXI.Text(controls[i], {
        fontFamily: 'Arial, sans-serif',
        fontSize: 12,
        fill: 0x999999,
      });
      text.x = panelX + 40;
      text.y = panelY + 345 + i * 18;
      this.container.addChild(text);
    }

    // Reset button
    const resetBtn = new PIXI.Text('Reset Progress', {
      fontFamily: 'Arial, sans-serif',
      fontSize: 16,
      fill: 0xff6b6b,
    });
    resetBtn.anchor.set(0.5, 0);
    resetBtn.x = width / 2;
    resetBtn.y = panelY + panelHeight - 50;
    resetBtn.eventMode = 'static';
    resetBtn.cursor = 'pointer';
    resetBtn.on('pointerdown', () => {
      // Confirmation would be shown as a browser confirm dialog
      this.onReset?.();
    });
    this.container.addChild(resetBtn);

    // Close button
    const closeBtn = new PIXI.Text('X', {
      fontFamily: 'Arial, sans-serif',
      fontSize: 24,
      fill: 0xffffff,
    });
    closeBtn.anchor.set(0.5);
    closeBtn.x = panelX + panelWidth - 20;
    closeBtn.y = panelY + 20;
    closeBtn.eventMode = 'static';
    closeBtn.cursor = 'pointer';
    closeBtn.on('pointerdown', () => {
      this.onClose?.();
    });
    this.container.addChild(closeBtn);
  }

  setOnClose(cb: () => void): void {
    this.onClose = cb;
  }

  setOnReset(cb: () => void): void {
    this.onReset = cb;
  }

  getContainer(): PIXI.Container {
    return this.container;
  }

  destroy(): void {
    this.container.destroy({ children: true });
  }
}
