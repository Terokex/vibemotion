import { continueRender, delayRender, staticFile } from 'remotion';

export interface FontFaceDef {
  family: string;
  file: string;
  weight: number;
  style: 'normal' | 'italic';
  /** Scale multiplier to normalize x-height relative to Inter Regular */
  xHeightScale: number;
  /** Baseline alignment tweak in em */
  baselineOffsetEm: number;
}

export const MAIN_FONTS: FontFaceDef[] = [
  {
    family: 'KL-Inter',
    file: 'fonts/Inter-Light.ttf',
    weight: 300,
    style: 'normal',
    xHeightScale: 1.0,
    baselineOffsetEm: 0,
  },
  {
    family: 'KL-Inter',
    file: 'fonts/Inter-Regular.ttf',
    weight: 400,
    style: 'normal',
    xHeightScale: 1.0,
    baselineOffsetEm: 0,
  },
  {
    family: 'KL-Inter',
    file: 'fonts/Inter-SemiBold.ttf',
    weight: 600,
    style: 'normal',
    xHeightScale: 1.0,
    baselineOffsetEm: 0,
  },
];

/**
 * Fixed shuffled order for Font-Swap ("font roulette").
 * No repeats, no two similar styles in a row (never serif after serif, never sans after sans).
 */
export const FONT_SWAP_POOL: FontFaceDef[] = [
  {
    family: 'KL-Playfair',
    file: 'fonts/PlayfairDisplay-Italic.ttf',
    weight: 400,
    style: 'italic',
    xHeightScale: 1.06,
    baselineOffsetEm: 0.01,
  },
  {
    family: 'KL-SpaceMono',
    file: 'fonts/SpaceMono-Regular.ttf',
    weight: 400,
    style: 'normal',
    xHeightScale: 0.94,
    baselineOffsetEm: 0.0,
  },
  {
    family: 'KL-DMSerif',
    file: 'fonts/DMSerifDisplay-Regular.ttf',
    weight: 400,
    style: 'normal',
    xHeightScale: 1.04,
    baselineOffsetEm: 0.01,
  },
  {
    family: 'KL-Syne',
    file: 'fonts/Syne-ExtraBold.ttf',
    weight: 800,
    style: 'normal',
    xHeightScale: 0.9,
    baselineOffsetEm: 0.02,
  },
  {
    family: 'KL-Caveat',
    file: 'fonts/Caveat-Regular.ttf',
    weight: 400,
    style: 'normal',
    xHeightScale: 1.24,
    baselineOffsetEm: -0.02,
  },
  {
    family: 'KL-ArchivoBlack',
    file: 'fonts/ArchivoBlack-Regular.ttf',
    weight: 400,
    style: 'normal',
    xHeightScale: 0.92,
    baselineOffsetEm: 0.01,
  },
  {
    family: 'KL-Fraunces',
    file: 'fonts/Fraunces-Italic.ttf',
    weight: 400,
    style: 'italic',
    xHeightScale: 1.02,
    baselineOffsetEm: 0.01,
  },
  {
    family: 'KL-BebasNeue',
    file: 'fonts/BebasNeue-Regular.ttf',
    weight: 400,
    style: 'normal',
    xHeightScale: 1.12,
    baselineOffsetEm: 0.02,
  },
  {
    family: 'KL-Cormorant',
    file: 'fonts/CormorantGaramond-Italic.ttf',
    weight: 400,
    style: 'italic',
    xHeightScale: 1.22,
    baselineOffsetEm: 0.0,
  },
  {
    family: 'KL-Inter',
    file: 'fonts/Inter-Light.ttf',
    weight: 300,
    style: 'normal',
    xHeightScale: 1.0,
    baselineOffsetEm: 0.0,
  },
];

export const ALL_FONT_FACES: FontFaceDef[] = [
  ...MAIN_FONTS,
  ...FONT_SWAP_POOL.filter((f) => f.family !== 'KL-Inter'),
];

let fontsLoadedPromise: Promise<void> | null = null;

/**
 * Loads all local .ttf fonts from public/fonts/ using the browser FontFace API.
 * Falls back to Inter and logs a warning if any font file is missing.
 */
export function ensureFontsLoaded(): void {
  if (typeof window === 'undefined' || typeof FontFace === 'undefined') return;
  if (fontsLoadedPromise) return;

  const handle = delayRender('Loading local kinetic typography fonts');
  fontsLoadedPromise = (async () => {
    await Promise.all(
      ALL_FONT_FACES.map(async (f) => {
        try {
          const face = new FontFace(f.family, `url(${staticFile(f.file)}) format('truetype')`, {
            weight: String(f.weight),
            style: f.style,
          });
          const loaded = await face.load();
          document.fonts.add(loaded);
        } catch (err) {
          console.warn(
            `[kinetic-love] Missing or failed font "${f.file}", falling back to Inter:`,
            err
          );
        }
      })
    );
    await document.fonts.ready;
    continueRender(handle);
  })();
}
