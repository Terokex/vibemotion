export const CONFIG = {
  // Video output defaults
  width: 1920,
  height: 1080,
  fps: 60, // Set to 30 for faster/preview renders
  totalDurationSec: 38.0,
  introBlackHoldSec: 0.8,
  introFadeSec: 3.2, // 0.8 -> 4.0 s
  outroFadeSec: 3.2, // T_end - 4.0 -> T_end - 0.8
  outroBlackHoldSec: 0.8,

  // Layout & Safe Margins
  safeMarginRatio: 0.12, // 12% on every side
  baselineGridPx: 24,

  // Feature Flags
  flags: {
    INVERT_ON_NONE: true,
    BG_GRAIN: true,
    BG_BLOBS: true,
    BG_GRID: true,
    BG_VIGNETTE: true,
    FONT_SWAP_SECOND: false,
    MOTION_BLUR: false, // 3-4 subframe accumulation when true
    AUDIO_DRIVEN: true,
    USE_EXISTING_SCENES_JSON: true,
    SOUND_DESIGN: true,
    KEEP_FILM_MUSIC: false,
  },

  // Layer intensity multipliers (0.0 - 2.0)
  intensity: {
    grain: 1.0,
    blobs: 1.0,
    grid: 1.0,
    vignette: 1.0,
    glow: 1.0,
  },

  // Strictly 3 distinct durations for rhythm consistency
  durations: {
    short: 0.5,
    medium: 0.7,
    long: 1.2,
  },

  // Palette (strict 2D minimal spec)
  palette: {
    black: '#000000',
    white: '#FFFFFF',
    text: '#0A0A0A',
    raspberry: '#D6246E',
    pink: '#FF5FA2',
    navy: '#0B1F5C',
    warmPinkBg: '#FDECF3',
    blobPink: '#FFD6E8',
    blobLavender: '#D9E0FF',
    blobRaspberry: '#F7C6DA',
    vignetteCorner: '#F4F4F4',
  },

  // Typography hierarchy (px at 1920x1080)
  typography: {
    keyWordSize: 156, // 140-200 px
    noneWordSize: 220, // Scene 8 "None."
    supportingSize: 82, // 70-90 px
    connectingSize: 56, // 50-60 px at 60% opacity
    connectingOpacity: 0.6,
  },

  // Deterministic PRNG seed
  randomSeed: 421983,
} as const;

export type AccentStyle =
  | 'none'
  | 'raspberry'
  | 'pink'
  | 'navy'
  | 'white'
  | 'grad-raspberry-pink'
  | 'grad-navy-raspberry'
  | 'grad-full';
