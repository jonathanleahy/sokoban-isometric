/** Screen state for the application state machine */
export enum ScreenState {
  TITLE = 'TITLE',
  GAME = 'GAME',
  LEVEL_SELECT = 'LEVEL_SELECT',
  SETTINGS = 'SETTINGS',
}

/** SFX types for the audio system */
export type SfxType = 'move' | 'push' | 'targetPlace' | 'levelComplete' | 'undo' | 'menuClick' | 'error';

/** Animation configuration */
export interface AnimationConfig {
  duration: number;
  easing: (t: number) => number;
}
