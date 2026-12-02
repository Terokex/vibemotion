import React from 'react';
import { CONFIG } from './config';
import { easeInOutSine, progress } from './easing';
import { FONT_SWAP_POOL } from './fonts';

interface FontSwapWordProps {
  text: string;
  t: number;
  fps: number;
  sceneStart: number;
  fontSize: number;
  startOffsetSec: number;
  durationSec: number;
  intervalsSec: number[];
  /** Gradient offset percentage for animated gradients */
  gradShiftPct: number;
  /** Breathing glow multiplier */
  glowBreath: number;
}

const SWAP_COLORS = [
  CONFIG.palette.navy,
  CONFIG.palette.raspberry,
  CONFIG.palette.pink,
];

export const FontSwapWord: React.FC<FontSwapWordProps> = ({
  text,
  t,
  fps,
  sceneStart,
  fontSize,
  startOffsetSec,
  durationSec,
  intervalsSec,
  gradShiftPct,
  glowBreath,
}) => {
  const swapStart = sceneStart + startOffsetSec;
  const swapEnd = swapStart + durationSec;
  const localT = t - swapStart;

  // Reserved box width: wide enough for widest variant (e.g. Syne ExtraBold / Archivo Black)
  // so neighbor words ("mean", "It has to") NEVER shift horizontally.
  const reservedWidthPx = Math.round(text.length * fontSize * 0.56);

  // Determine current swap step purely from localT
  let activePoolIdx = -1; // -1 = pre-swap or landed Inter Regular
  let timeSinceLastSwap = 999;
  let swapStepIndex = 0;

  if (localT >= 0 && localT < durationSec) {
    let acc = 0;
    for (let i = 0; i < intervalsSec.length; i++) {
      const nextAcc = acc + intervalsSec[i];
      if (localT < nextAcc || i === intervalsSec.length - 1) {
        activePoolIdx = i % FONT_SWAP_POOL.length;
        timeSinceLastSwap = localT - acc;
        swapStepIndex = i;
        break;
      }
      acc = nextAcc;
    }
  }

  const isSwapping = localT >= 0 && localT < durationSec;
  const hasLanded = localT >= durationSec;

  // 2-frame blur (3 px) and 4 px vertical micro-shake on each hard cut
  const twoFrameSec = 2 / Math.max(fps, 30);
  const inCutImpulse = (isSwapping || (hasLanded && localT - durationSec < twoFrameSec)) &&
    (isSwapping ? timeSinceLastSwap < twoFrameSec : true);

  const cutBlurPx = inCutImpulse ? 3 : 0;
  const shakeDir = swapStepIndex % 2 === 0 ? -1 : 1;
  const cutShakeY = inCutImpulse ? shakeDir * 4 : 0;

  // Landing pulse: scale 1.00 -> 1.04 -> 1.00 over 0.4 s
  let landingScale = 1.0;
  let landingGradMix = 0;
  if (hasLanded) {
    const landElapsed = localT - durationSec;
    if (landElapsed < 0.4) {
      const p = landElapsed / 0.4;
      landingScale = 1.0 + 0.04 * Math.sin(Math.PI * easeInOutSine(p));
    }
    // Ease to navy -> raspberry gradient over 0.5 s and hold
    landingGradMix = progress(t, swapEnd, 0.5, 'easeInOutSine');
  }

  const activeFont =
    isSwapping && activePoolIdx >= 0
      ? FONT_SWAP_POOL[activePoolIdx]
      : {
          family: 'KL-Inter',
          weight: 400,
          style: 'normal' as const,
          xHeightScale: 1.0,
          baselineOffsetEm: 0,
        };

  const renderedFontSize = fontSize * activeFont.xHeightScale;
  const baselineShiftPx = fontSize * activeFont.baselineOffsetEm;

  // Color during swaps rotates navy -> raspberry -> pink -> navy...
  const solidColor = isSwapping
    ? SWAP_COLORS[swapStepIndex % SWAP_COLORS.length]
    : hasLanded
      ? SWAP_COLORS[(intervalsSec.length - 1) % SWAP_COLORS.length]
      : CONFIG.palette.text;

  const glowColor = isSwapping
    ? solidColor
    : hasLanded
      ? CONFIG.palette.raspberry
      : CONFIG.palette.text;

  const glowOpacity = (isSwapping || hasLanded ? 0.26 : 0.15) * glowBreath * CONFIG.intensity.glow;

  const commonTextStyle: React.CSSProperties = {
    fontFamily: `'${activeFont.family}', 'KL-Inter', sans-serif`,
    fontWeight: activeFont.weight,
    fontStyle: activeFont.style,
    fontSize: `${renderedFontSize.toFixed(2)}px`,
    lineHeight: 1.08,
    letterSpacing: renderedFontSize >= 110 ? '-0.025em' : '-0.01em',
    whiteSpace: 'nowrap',
    display: 'inline-block',
    transform: `translate3d(0, ${(baselineShiftPx + cutShakeY).toFixed(2)}px, 0) scale(${landingScale.toFixed(4)})`,
    transformOrigin: 'center center',
    filter: cutBlurPx > 0 ? `blur(${cutBlurPx}px)` : undefined,
  };

  const gradientBg = `linear-gradient(105deg, ${CONFIG.palette.navy} 0%, ${CONFIG.palette.raspberry} 55%, ${CONFIG.palette.navy} 100%)`;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'baseline',
        justifyContent: 'center',
        width: `${reservedWidthPx}px`,
        position: 'relative',
        verticalAlign: 'baseline',
      }}
    >
      {/* Breathing glow layer behind sharp text */}
      <span
        aria-hidden="true"
        style={{
          ...commonTextStyle,
          position: 'absolute',
          left: '50%',
          transform: `translate3d(-50%, ${(baselineShiftPx + cutShakeY).toFixed(2)}px, 0) scale(${landingScale.toFixed(4)})`,
          color: glowColor,
          opacity: glowOpacity,
          filter: `blur(${16 + cutBlurPx}px)`,
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        {text}
      </span>

      {/* Sharp text (solid during swap, eases to navy->raspberry gradient on landing) */}
      <span
        style={{
          ...commonTextStyle,
          position: 'relative',
          color: solidColor,
        }}
      >
        {text}
        {hasLanded && landingGradMix > 0.001 && (
          <span
            style={{
              position: 'absolute',
              inset: 0,
              opacity: landingGradMix,
              backgroundImage: gradientBg,
              backgroundSize: '220% 100%',
              backgroundPosition: `${gradShiftPct.toFixed(2)}% 50%`,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              color: 'transparent',
            }}
          >
            {text}
          </span>
        )}
      </span>
    </span>
  );
};
