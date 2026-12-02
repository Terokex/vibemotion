import { loadFont } from '@remotion/google-fonts/Montserrat';

export const { fontFamily: FONT_FAMILY } = loadFont('normal', {
  weights: ['700', '800', '900'],
  subsets: ['latin'],
});

export const COLORS = {
  bg: '#0A0A0F',
  white: '#FFFFFF',
  muted: 'rgba(255, 255, 255, 0.55)',
  cyan: '#00F5D4',
  coral: '#FF3366',
  grid: 'rgba(255, 255, 255, 0.04)',
} as const;
