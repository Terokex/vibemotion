import React from 'react';
import { AccentStyle, CONFIG } from './config';
import { lerp, progress } from './easing';
import { FontSwapWord } from './FontSwapWord';
import { LineSpec, SceneSpec, WordSpec } from './scenes';

interface TextEngineProps {
  t: number;
  fps: number;
  scenes: SceneSpec[];
}

function getAccentColors(accent: AccentStyle | undefined): {
  isGradient: boolean;
  color: string;
  gradientCss?: string;
  glowColor: string;
  baseGlowOpacity: number;
} {
  const { palette } = CONFIG;
  switch (accent) {
    case 'raspberry':
      return {
        isGradient: false,
        color: palette.raspberry,
        glowColor: palette.raspberry,
        baseGlowOpacity: 0.25,
      };
    case 'pink':
      return {
        isGradient: false,
        color: palette.pink,
        glowColor: palette.pink,
        baseGlowOpacity: 0.26,
      };
    case 'navy':
      return {
        isGradient: false,
        color: palette.navy,
        glowColor: palette.navy,
        baseGlowOpacity: 0.24,
      };
    case 'white':
      return {
        isGradient: false,
        color: palette.white,
        glowColor: palette.white,
        baseGlowOpacity: 0.14,
      };
    case 'grad-raspberry-pink':
      return {
        isGradient: true,
        color: palette.raspberry,
        gradientCss: `linear-gradient(100deg, ${palette.raspberry} 0%, ${palette.pink} 55%, ${palette.raspberry} 100%)`,
        glowColor: palette.pink,
        baseGlowOpacity: 0.26,
      };
    case 'grad-navy-raspberry':
      return {
        isGradient: true,
        color: palette.navy,
        gradientCss: `linear-gradient(100deg, ${palette.navy} 0%, ${palette.raspberry} 55%, ${palette.navy} 100%)`,
        glowColor: palette.raspberry,
        baseGlowOpacity: 0.25,
      };
    case 'grad-full':
      return {
        isGradient: true,
        color: palette.raspberry,
        gradientCss: `linear-gradient(100deg, ${palette.navy} 0%, ${palette.raspberry} 45%, ${palette.pink} 85%, ${palette.navy} 100%)`,
        glowColor: palette.raspberry,
        baseGlowOpacity: 0.26,
      };
    default:
      return {
        isGradient: false,
        color: palette.text,
        glowColor: palette.text,
        baseGlowOpacity: 0.15,
      };
  }
}

/**
 * Estimate line width to auto-fit strictly inside the 12% safe margin on every side.
 */
function computeAutoFitScale(line: LineSpec, maxSafeWidth: number): number {
  let estWidth = 0;
  for (let i = 0; i < line.words.length; i++) {
    const w = line.words[i];
    const fs = w.fontSize ?? line.fontSize;
    const charCount = w.text.length + (w.animatedEllipsis ? 3 : 0);
    if (w.fontSwap) {
      estWidth += charCount * fs * 0.62;
    } else {
      estWidth += charCount * fs * 0.56;
    }
    if (i < line.words.length - 1) {
      estWidth += fs * 0.28;
    }
  }
  if (estWidth <= maxSafeWidth || estWidth <= 0) return 1.0;
  return maxSafeWidth / estWidth;
}

const StyledWord: React.FC<{
  text: string;
  accent?: AccentStyle;
  fontSize: number;
  fontWeight: number;
  opacity: number;
  blurPx: number;
  translateY: number;
  letterSpacingEm: number;
  gradShiftPct: number;
  glowBreath: number;
  glowBoost?: number;
}> = ({
  text,
  accent,
  fontSize,
  fontWeight,
  opacity,
  blurPx,
  translateY,
  letterSpacingEm,
  gradShiftPct,
  glowBreath,
  glowBoost = 1.0,
}) => {
  const styleInfo = getAccentColors(accent);
  const glowOpacity = Math.min(
    0.5,
    styleInfo.baseGlowOpacity * glowBreath * glowBoost * CONFIG.intensity.glow * opacity
  );
  const glowBlur = Math.min(24, Math.max(12, Math.round(fontSize * 0.14))) + blurPx;

  const baseStyle: React.CSSProperties = {
    fontFamily: "'KL-Inter', sans-serif",
    fontWeight,
    fontSize: `${fontSize.toFixed(2)}px`,
    lineHeight: 1.12,
    letterSpacing: `${letterSpacingEm.toFixed(4)}em`,
    whiteSpace: 'pre',
    display: 'inline-block',
    transform: `translate3d(0, ${translateY.toFixed(2)}px, 0)`,
    willChange: 'transform, opacity, filter',
  };

  return (
    <span style={{ position: 'relative', display: 'inline-block' }}>
      {/* Soft breathing glow duplicate under sharp text */}
      <span
        aria-hidden="true"
        style={{
          ...baseStyle,
          position: 'absolute',
          inset: 0,
          color: styleInfo.glowColor,
          opacity: glowOpacity,
          filter: `blur(${glowBlur.toFixed(2)}px)`,
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        {text}
      </span>

      {/* Sharp foreground text */}
      <span
        style={{
          ...baseStyle,
          position: 'relative',
          opacity,
          filter: blurPx > 0.05 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
          ...(styleInfo.isGradient
            ? {
                backgroundImage: styleInfo.gradientCss,
                backgroundSize: '220% 100%',
                backgroundPosition: `${gradShiftPct.toFixed(2)}% 50%`,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                color: 'transparent',
              }
            : {
                color: styleInfo.color,
              }),
        }}
      >
        {text}
      </span>
    </span>
  );
};

const SceneRenderer: React.FC<{ scene: SceneSpec; t: number; fps: number }> = ({
  scene,
  t,
  fps,
}) => {
  const exitDur = scene.exitDuration ?? CONFIG.durations.medium;
  const exitStart = scene.end - exitDur;

  // Allow tiny pre-visibility guard; strictly invisible outside [scene.start - 0.02, scene.end]
  if (t < scene.start - 0.02 || t > scene.end + 0.02) {
    return null;
  }

  const maxSafeWidth = CONFIG.width * (1 - CONFIG.safeMarginRatio * 2);
  const maxSafeHeight = CONFIG.height * (1 - CONFIG.safeMarginRatio * 2);

  // Breathing glow oscillation: +-15% over 5.0 s period
  const glowBreath = 1.0 + 0.15 * Math.sin((2 * Math.PI * t) / 5.0);
  // Slowly shifting gradient offset
  const gradShiftPct = 50 + 45 * Math.sin((2 * Math.PI * t) / 9.0);

  // Scene-level slow scale drift (0.96 -> 1.04 over lifetime)
  const lifeP = progress(t, scene.start, Math.max(0.1, scene.end - scene.start), 'easeInOutSine');
  const sceneScale = scene.scaleDrift ? lerp(0.96, 1.04, lifeP) : 1.0;

  // Clinical fade (Scene 5 gradually loses opacity over its lifetime)
  const clinicalMult = scene.clinicalFadeTo ? lerp(1.0, scene.clinicalFadeTo, lifeP) : 1.0;

  // Scene-level soft exit (unless orderedLineExit handles per-line exits)
  const sceneExitP = scene.orderedLineExit
    ? 0
    : progress(t, exitStart, exitDur, 'easeInCubic');
  const sceneExitOpacity = 1 - sceneExitP;
  const sceneExitBlur = lerp(0, 16, sceneExitP);
  const sceneExitY = lerp(0, -20, sceneExitP);

  if (sceneExitOpacity <= 0.002) return null;

  // Ensure <= 3 lines strictly
  const visibleLines = scene.lines.slice(0, 3);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          maxWidth: `${maxSafeWidth}px`,
          maxHeight: `${maxSafeHeight}px`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: `${CONFIG.baselineGridPx}px`,
          transform: `translate3d(0, ${sceneExitY.toFixed(2)}px, 0) scale(${sceneScale.toFixed(4)})`,
          opacity: sceneExitOpacity * clinicalMult,
          filter: sceneExitBlur > 0.05 ? `blur(${sceneExitBlur.toFixed(2)}px)` : undefined,
        }}
      >
        {visibleLines.map((line, lineIdx) => {
          const lineStart = scene.start + (line.delaySec ?? 0);
          const autoFit = computeAutoFitScale(line, maxSafeWidth);
          const lineBaseOpacity = line.opacity ?? 1.0;

          // Ordered line exit (Scene 5: lines fade out in order)
          let lineExitOpacity = 1;
          let lineExitBlur = 0;
          let lineExitY = 0;
          if (scene.orderedLineExit) {
            const lineExitStart = exitStart - 0.25 + lineIdx * 0.14;
            const lep = progress(t, lineExitStart, exitDur * 0.85, 'easeInCubic');
            lineExitOpacity = 1 - lep;
            lineExitBlur = lerp(0, 16, lep);
            lineExitY = lerp(0, -20, lep);
          }

          // Mask reveal clip container for maskReveal scenes
          const isMaskReveal = scene.animation === 'maskReveal';
          const maskP = isMaskReveal
            ? progress(t, lineStart, CONFIG.durations.medium, 'easeOutQuart')
            : 1;
          const maskTranslateY = isMaskReveal ? lerp(line.fontSize * 1.15, 0, maskP) : 0;

          // Extra upward drift for Scene 7 "in that?"
          const extraDriftP = line.driftUpPx
            ? progress(t, lineStart, CONFIG.durations.long, 'easeOutExpo')
            : 1;
          const extraDriftY = line.driftUpPx ? lerp(line.driftUpPx, 0, extraDriftP) : 0;

          // Tracking expand: -4% -> +2% while fading in
          const isTracking = scene.animation === 'trackingExpand';
          const trackP = isTracking
            ? progress(t, lineStart, CONFIG.durations.long, 'easeOutExpo')
            : 1;
          const baseTrackingEm = line.fontSize >= 120 ? -0.025 : -0.01;
          const trackingEm = isTracking ? lerp(-0.04, 0.02, trackP) : baseTrackingEm;

          // Blur-in rise: up 40 px, blur 20 -> 0 px, opacity 0 -> 1, easeOutExpo, 1.2 s
          const isBlurInRise = scene.animation === 'blurInRise';
          const blurRiseP = isBlurInRise
            ? progress(t, lineStart, CONFIG.durations.long, 'easeOutExpo')
            : 1;

          // Scene 8 "None.": fast smooth blur-in 0.5 s
          const isNoneBurst = scene.animation === 'noneBurst';
          const noneP = isNoneBurst
            ? progress(t, lineStart, CONFIG.durations.short, 'easeOutExpo')
            : 1;

          return (
            <div
              key={`${scene.id}-line-${lineIdx}`}
              style={{
                overflow: isMaskReveal ? 'hidden' : 'visible',
                padding: isMaskReveal ? '18px 28px' : '0px',
                margin: isMaskReveal ? '-18px -28px' : '0px',
                opacity: lineExitOpacity,
                filter: lineExitBlur > 0.05 ? `blur(${lineExitBlur.toFixed(2)}px)` : undefined,
                transform: `translate3d(0, ${(lineExitY + extraDriftY).toFixed(2)}px, 0)`,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'baseline',
                  justifyContent: 'center',
                  flexWrap: 'nowrap',
                  gap: `${Math.round(line.fontSize * 0.28 * autoFit)}px`,
                  transform: isMaskReveal
                    ? `translate3d(0, ${maskTranslateY.toFixed(2)}px, 0)`
                    : undefined,
                }}
              >
                {line.words.map((word, wordIdx) => {
                  const wordFontSize = (word.fontSize ?? line.fontSize) * autoFit;
                  const wordWeight = word.fontWeight ?? line.fontWeight ?? 400;
                  const wordBaseOpacity = (word.opacity ?? lineBaseOpacity);

                  // Determine word entrance time (supports audio-driven startSec or relative delaySec)
                  const wordStart =
                    word.startSec !== undefined
                      ? word.startSec
                      : word.delaySec !== undefined
                        ? scene.start + word.delaySec
                        : scene.animation === 'wordCascade'
                          ? lineStart + wordIdx * 0.22
                          : lineStart;

                  // Font-swap word (Scene 3 "something.")
                  if (word.fontSwap) {
                    const swapOpacity = isMaskReveal ? maskP : progress(t, wordStart, 0.5, 'easeOutExpo');
                    return (
                      <span key={`${scene.id}-w-${lineIdx}-${wordIdx}`} style={{ opacity: swapOpacity }}>
                        <FontSwapWord
                          text={word.text}
                          t={t}
                          fps={fps}
                          sceneStart={scene.start}
                          fontSize={wordFontSize}
                          startOffsetSec={word.fontSwap.startOffsetSec}
                          durationSec={word.fontSwap.durationSec}
                          intervalsSec={word.fontSwap.intervalsSec}
                          gradShiftPct={gradShiftPct}
                          glowBreath={glowBreath}
                        />
                      </span>
                    );
                  }

                  // Per-letter stagger (Scene 2)
                  if (scene.animation === 'perLetterStagger') {
                    const chars = Array.from(word.text);
                    return (
                      <span
                        key={`${scene.id}-w-${lineIdx}-${wordIdx}`}
                        style={{ display: 'inline-flex', alignItems: 'baseline' }}
                      >
                        {chars.map((ch, charIdx) => {
                          const charStart = wordStart + charIdx * 0.04;
                          const cp = progress(t, charStart, CONFIG.durations.medium, 'easeOutExpo');
                          return (
                            <StyledWord
                              key={charIdx}
                              text={ch}
                              accent={word.accent}
                              fontSize={wordFontSize}
                              fontWeight={wordWeight}
                              opacity={wordBaseOpacity * cp}
                              blurPx={lerp(16, 0, cp)}
                              translateY={lerp(24, 0, cp)}
                              letterSpacingEm={baseTrackingEm}
                              gradShiftPct={gradShiftPct}
                              glowBreath={glowBreath}
                            />
                          );
                        })}
                      </span>
                    );
                  }

                  // Word-level entrance (wordCascade, explicit per-word delaySec/startSec, or line-level)
                  let wordOpacity = wordBaseOpacity;
                  let wordBlur = 0;
                  let wordY = 0;

                  if (isBlurInRise) {
                    const p = word.startSec !== undefined || word.delaySec !== undefined
                      ? progress(t, wordStart, CONFIG.durations.long, 'easeOutExpo')
                      : blurRiseP;
                    wordOpacity *= p;
                    wordBlur = lerp(20, 0, p);
                    wordY = lerp(42, 0, p);
                  } else if (isNoneBurst) {
                    wordOpacity *= noneP;
                    wordBlur = lerp(22, 0, noneP);
                    wordY = 0;
                  } else if (scene.animation === 'wordCascade' || word.delaySec !== undefined || word.startSec !== undefined) {
                    const wp = progress(t, wordStart, CONFIG.durations.medium, 'easeOutQuart');
                    wordOpacity *= wp;
                    wordBlur = lerp(12, 0, wp);
                    wordY = lerp(22, 0, wp);
                  } else if (isTracking) {
                    wordOpacity *= trackP;
                    wordBlur = lerp(10, 0, trackP);
                    wordY = lerp(14, 0, trackP);
                  } else if (isMaskReveal) {
                    wordOpacity *= Math.min(1, maskP * 1.35);
                  }

                  // Scene 6 "have died." ghostFade: fades to 40% while glow strengthens
                  let glowBoost = 1.0;
                  if (word.ghostFade) {
                    const gfStart = scene.start + word.ghostFade.startOffsetSec;
                    const gfp = progress(t, gfStart, word.ghostFade.durationSec, 'easeInOutSine');
                    wordOpacity *= lerp(1.0, word.ghostFade.targetOpacity, gfp);
                    glowBoost = lerp(1.0, 2.2, gfp);
                  }

                  // Scene 9 "can't": stays slightly blurred and never fully resolves
                  if (word.unresolvedBlurPx) {
                    wordBlur = Math.max(wordBlur, word.unresolvedBlurPx);
                  }

                  return (
                    <span
                      key={`${scene.id}-w-${lineIdx}-${wordIdx}`}
                      style={{ display: 'inline-flex', alignItems: 'baseline' }}
                    >
                      <StyledWord
                        text={word.text}
                        accent={word.accent}
                        fontSize={wordFontSize}
                        fontWeight={wordWeight}
                        opacity={wordOpacity}
                        blurPx={wordBlur}
                        translateY={wordY}
                        letterSpacingEm={trackingEm}
                        gradShiftPct={gradShiftPct}
                        glowBreath={glowBreath}
                        glowBoost={glowBoost}
                      />
                      {word.animatedEllipsis &&
                        [0, 1, 2].map((dotIdx) => {
                          const dotStart =
                            scene.start +
                            word.animatedEllipsis!.startOffsetSec +
                            dotIdx * word.animatedEllipsis!.dotDelaySec;
                          const dp = progress(t, dotStart, CONFIG.durations.short, 'easeOutExpo');
                          return (
                            <StyledWord
                              key={`dot-${dotIdx}`}
                              text="."
                              accent={word.accent}
                              fontSize={wordFontSize}
                              fontWeight={wordWeight}
                              opacity={wordBaseOpacity * dp}
                              blurPx={lerp(10, 2.0, dp)}
                              translateY={lerp(8, 0, dp)}
                              letterSpacingEm={0.04}
                              gradShiftPct={gradShiftPct}
                              glowBreath={glowBreath}
                            />
                          );
                        })}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const TextEngine: React.FC<TextEngineProps> = ({ t, fps, scenes }) => {
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {scenes.map((scene) => (
        <SceneRenderer key={scene.id} scene={scene} t={t} fps={fps} />
      ))}
    </div>
  );
};
