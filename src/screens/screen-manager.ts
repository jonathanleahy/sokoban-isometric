import { ScreenState } from '../types.js';

export class ScreenManager {
  private currentScreen: ScreenState = ScreenState.TITLE;
  private previousScreen: ScreenState = ScreenState.TITLE;
  private callbacks: Array<(screen: ScreenState) => void> = [];

  getCurrentScreen(): ScreenState {
    return this.currentScreen;
  }

  getPreviousScreen(): ScreenState {
    return this.previousScreen;
  }

  transitionTo(screen: ScreenState): void {
    this.previousScreen = this.currentScreen;
    this.currentScreen = screen;
    for (const cb of this.callbacks) {
      cb(screen);
    }
  }

  goBack(): void {
    const target = this.previousScreen;
    this.previousScreen = this.currentScreen;
    this.currentScreen = target;
    for (const cb of this.callbacks) {
      cb(target);
    }
  }

  onChange(callback: (screen: ScreenState) => void): void {
    this.callbacks.push(callback);
  }

  offChange(callback: (screen: ScreenState) => void): void {
    const idx = this.callbacks.indexOf(callback);
    if (idx !== -1) this.callbacks.splice(idx, 1);
  }
}
