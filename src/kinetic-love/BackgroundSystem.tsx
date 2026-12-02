import React from 'react';
import { CONFIG } from './config';
import { lerp, lerpColor, progress } from './easing';
import { TimelineData } from './scenes';

export interface BackgroundMetrics {
  /** 0 = pure black, 1 = full white/light */
  effectiveLightness: number;
  /** 0 = normal white, 1 = pale warm pink #FDECF3 */
  warmPinkMix: number;
  /** 0 = normal, 1 = Scene 8 black inversion */
  invertMix: number;
  /** CSS rgb(...) base color */
  baseColor: string;
}

export function computeBackgroundMetrics(t: number, timeline: TimelineData): BackgroundMetrics {
  const { introBlackHoldSec, introFadeSec, outroFadeSec, outroBlackHoldSec, palette, flags } =
    CONFIG;

  // Intro: 0.0-0.8 black hold, 0.8-4.0 fade black -> white (easeInOutSine)
  const introIn = progress(t, introBlackHoldSec, introFadeSec, 'easeInOutSine');

  // Outro: fade white -> black over outroFadeSec ending at totalDuration - outroBlackHoldSec
  const outroFadeStart = Math.max(
    timeline.outroStartSec,
    timeline.totalDurationSec - outroBlackHoldSec - outroFadeSec
  );
  const outroOut = progress(t, outroFadeStart, outroFadeSec, 'easeInOutSine');

  const whiteMix = Math.max(0, Math.min(1, introIn * (1 - outroOut)));

  // Scene 8 inversion: white -> black (0.4 s), hold, black -> white (0.6 s, easeInOutCubic)
  let invertMix = 0;
  if (flags.INVERT_ON_NONE) {
    const invIn = progress(t, timeline.inversionStartSec, 0.4, 'easeInOutCubic');
    const invOut = progress(t, timeline.inversionHoldEndSec, 0.6, 'easeInOutCubic');
    invertMix = Math.max(0, Math.min(1, invIn * (1 - invOut)));
  }

  // Scene 6 warm pink tint: 1.5 s in, 1.2 s out
  const pinkIn = progress(t, timeline.warmPinkStartSec, 1.5, 'easeInOutSine');
  const pinkOut = progress(t, timeline.warmPinkEndSec, 1.2, 'easeInOutSine');
  const warmPinkMix = Math.max(0, Math.min(1, pinkIn * (1 - pinkOut)));

  const effectiveLightness = Math.max(0, Math.min(1, whiteMix * (1 - invertMix)));

  const lightHex = warmPinkMix > 0.001 ? palette.warmPinkBg : palette.white;
  // Blend white -> warmPink first, then black -> light
  const rLight = Math.round(lerp(255, 253, warmPinkMix));
  const gLight = Math.round(lerp(255, 236, warmPinkMix));
  const bLight = Math.round(lerp(255, 243, warmPinkMix));
  const r = Math.round(rLight * effectiveLightness);
  const g = Math.round(gLight * effectiveLightness);
  const b = Math.round(bLight * effectiveLightness);
  const baseColor = `rgb(${r}, ${g}, ${b})`;

  void lightHex;
  return {
    effectiveLightness,
    warmPinkMix,
    invertMix,
    baseColor,
  };
}

interface BackgroundSystemProps {
  t: number;
  timeline: TimelineData;
}

export const BackgroundSystem: React.FC<BackgroundSystemProps> = ({ t, timeline }) => {
  const { width, height, flags, intensity, palette } = CONFIG;
  const { effectiveLightness, warmPinkMix, baseColor } = computeBackgroundMetrics(t, timeline);

  // 12 fps film-feel stepped grain seed (pure function of t)
  const grainStep = Math.floor(t * 12);
  const grainSeed = (CONFIG.randomSeed + grainStep * 7919) % 9973;
  const grainOnLightOpacity = 0.04 * intensity.grain * effectiveLightness;
  const grainOnDarkOpacity = 0.024 * intensity.grain * (1 - effectiveLightness);

  // Layer 2: 3 huge soft color fields drifting on Lissajous paths near corners/edges (60-90 s period)
  const w1 = (2 * Math.PI) / 68;
  const w2 = (2 * Math.PI) / 79;
  const w3 = (2 * Math.PI) / 89;

  // Kept near corners/edges so center stays ultra-clean
  const blob1X = width * (0.14 + 0.12 * Math.sin(w1 * t + 0.4));
  const blob1Y = height * (0.16 + 0.14 * Math.cos(w1 * 1.5 * t + 0.9));

  const blob2X = width * (0.86 + 0.11 * Math.cos(w2 * t + 1.7));
  const blob2Y = height * (0.22 + 0.15 * Math.sin(w2 * 1.3 * t + 0.3));

  const blob3X = width * (0.78 + 0.14 * Math.sin(w3 * 1.2 * t + 2.5));
  const blob3Y = height * (0.86 + 0.11 * Math.cos(w3 * t + 1.1));

  // Shift blobs slightly pinker during Scene 6
  const blob2Color = lerpColor(palette.blobLavender, palette.blobPink, warmPinkMix * 0.75);
  const blobAlphaBase = 0.085 * intensity.blobs * Math.pow(effectiveLightness, 2);

  // Layer 3: Fine graph-paper grid (96 px cells, 1 px #0A0A0A at 2.5% opacity, 4 px/s diagonal drift)
  const gridDrift = (t * 4) % 96;
  const gridOpacity = 0.025 * intensity.grid * Math.pow(effectiveLightness, 2);

  // Layer 4: Subtle corner vignette to #F4F4F4 with barely visible drift (multiply blend)
  const vigX = 50 + 2.2 * Math.sin((2 * Math.PI * t) / 54);
  const vigY = 50 + 1.8 * Math.cos((2 * Math.PI * t) / 63);
  const vignetteOpacity = 0.85 * intensity.vignette * Math.pow(effectiveLightness, 2);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: baseColor,
        overflow: 'hidden',
      }}
    >
      {/* Layer 2: Soft color fields (edge-weighted, <=4% behind center text) */}
      {flags.BG_BLOBS && blobAlphaBase > 0.0005 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: blobAlphaBase,
            // Radial mask attenuates center so text zone stays >= 12:1 contrast
            WebkitMaskImage:
              'radial-gradient(ellipse 56% 52% at 50% 50%, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.85) 68%, rgba(0,0,0,1) 100%)',
            maskImage:
              'radial-gradient(ellipse 56% 52% at 50% 50%, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.85) 68%, rgba(0,0,0,1) 100%)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: blob1X - 640,
              top: blob1Y - 640,
              width: 1280,
              height: 1280,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${palette.blobPink} 0%, rgba(255,214,232,0) 70%)`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: blob2X - 700,
              top: blob2Y - 700,
              width: 1400,
              height: 1400,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${blob2Color} 0%, rgba(217,224,255,0) 70%)`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: blob3X - 600,
              top: blob3Y - 600,
              width: 1200,
              height: 1200,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${palette.blobRaspberry} 0%, rgba(247,198,218,0) 70%)`,
            }}
          />
        </div>
      )}

      {/* Layer 3: Fine graph-paper grid, 96px cells, 1px lines, radial center fade */}
      {flags.BG_GRID && gridOpacity > 0.0005 && (
        <svg
          width={width}
          height={height}
          style={{
            position: 'absolute',
            inset: 0,
            opacity: gridOpacity,
            WebkitMaskImage:
              'radial-gradient(ellipse 46% 44% at 50% 50%, rgba(0,0,0,0) 0%, rgba(0,0,0,0.15) 55%, rgba(0,0,0,1) 92%)',
            maskImage:
              'radial-gradient(ellipse 46% 44% at 50% 50%, rgba(0,0,0,0) 0%, rgba(0,0,0,0.15) 55%, rgba(0,0,0,1) 92%)',
          }}
        >
          <defs>
            <pattern
              id="kl-fine-grid"
              width={96}
              height={96}
              patternUnits="userSpaceOnUse"
              patternTransform={`translate(${gridDrift.toFixed(2)}, ${gridDrift.toFixed(2)})`}
            >
              <path
                d="M 96 0 L 0 0 0 96"
                fill="none"
                stroke={palette.text}
                strokeWidth={1}
              />
            </pattern>
          </defs>
          <rect width={width} height={height} fill="url(#kl-fine-grid)" />
        </svg>
      )}

      {/* Layer 4: Radial vignette to #F4F4F4 at corners (multiply so mid-fades stay smooth) */}
      {flags.BG_VIGNETTE && vignetteOpacity > 0.001 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: vignetteOpacity,
            mixBlendMode: 'multiply',
            background: `radial-gradient(ellipse 72% 70% at ${vigX.toFixed(2)}% ${vigY.toFixed(2)}%, rgba(244,244,244,0) 48%, ${palette.vignetteCorner} 100%)`,
          }}
        />
      )}

      {/* Layer 1: Tactile paper grain, stepped at 12 fps */}
      {flags.BG_GRAIN && (
        <svg
          width={width}
          height={height}
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            opacity: grainOnLightOpacity + grainOnDarkOpacity,
            mixBlendMode: effectiveLightness >= 0.5 ? 'multiply' : 'screen',
          }}
        >
          <defs>
            <filter id={`kl-grain-${grainSeed}`} x="0%" y="0%" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.72"
                numOctaves="2"
                stitchTiles="stitch"
                seed={grainSeed}
              />
              <feColorMatrix type="saturate" values="0" />
            </filter>
          </defs>
          <rect
            width={width}
            height={height}
            filter={`url(#kl-grain-${grainSeed})`}
            fill="#808080"
          />
        </svg>
      )}
    </div>
  );
};
