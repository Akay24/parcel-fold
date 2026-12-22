export type GameState = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
export const PALETTE = { bgDeep: 0x17110a, panel: 0x2a1f13, accent: 0xd97706, accentLight: 0xfcd34d, danger: 0xef4444, textPrimary: '#f8fafc', textSecondary: '#cbd5e1', textMuted: '#94a3b8', accentCss: '#d97706' } as const;
export const GAME_CONSTANTS = { GAME_ID: 'GAME-013', TITLE: 'PARCEL FOLD', STORAGE_KEY: 'parcel_fold_v1', FONT_FAMILY: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif", MONO_FAMILY: "'SF Mono', 'Fira Code', Consolas, monospace" } as const;
export const SCENES = { BOOT: 'BootScene', PRELOAD: 'PreloadScene', MENU: 'MenuScene', GAME: 'GameScene', PAUSE: 'PauseScene', GAME_OVER: 'GameOverScene' } as const;
