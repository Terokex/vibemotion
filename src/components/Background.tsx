import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, FONT_FAMILY } from '../theme';

interface BackgroundProps {
  activeAccent: 'cyan' | 'coral';
  beatIndex: number;
  totalBeats: number;
  impactStrength: number;
}

export const Background: React.FC<BackgroundProps> = ({
  activeAccent,
  beatIndex,
  totalBeats,
  impactStrength,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const progress = Math.min(1, frame / (durationInFrames - 1));
  const gridShift = (frame * 1.6) % 80;
  const accentHex = activeAccent === 'cyan' ? COLORS.cyan : COLORS.coral;

  const glowScale = interpolate(impactStrength, [0, 1], [0.92, 1.32]);
  const glowOpacity = interpolate(impactStrength, [0, 1], [0.14, 0.34]);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: 'hidden' }}>
      {/* Moving subtle technical grid */}
      <AbsoluteFill
        style={{
          backgroundImage: `
            linear-gradient(to right, ${COLORS.grid} 1px, transparent 1px),
            linear-gradient(to bottom, ${COLORS.grid} 1px, transparent 1px)
          `,
          backgroundSize: '80px 80px',
          backgroundPosition: `${-gridShift}px ${-gridShift * 0.5}px`,
        }}
      />

      {/* Beat-reactive radial energy glow */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            width: 1100,
            height: 700,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${accentHex} 0%, transparent 68%)`,
            opacity: glowOpacity,
            transform: `scale(${glowScale})`,
            filter: 'blur(90px)',
          }}
        />
      </AbsoluteFill>

      {/* Dark vignette for high contrast */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 42%, rgba(5, 5, 10, 0.88) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Minimal athletic HUD top bar */}
      <div
        style={{
          position: 'absolute',
          top: 48,
          left: 72,
          right: 72,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontFamily: FONT_FAMILY,
          fontSize: 18,
          fontWeight: 700,
          letterSpacing: '0.24em',
          color: COLORS.muted,
          textTransform: 'uppercase',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: accentHex,
              boxShadow: `0 0 14px ${accentHex}`,
            }}
          />
          <span>PACER // AEROBIC PROTOCOL</span>
        </div>
        <div style={{ color: COLORS.white }}>
          0{beatIndex}{' '}
          <span style={{ color: accentHex }}>/</span> 0{totalBeats}
        </div>
      </div>

      {/* Bottom pacer progress track */}
      <div
        style={{
          position: 'absolute',
          bottom: 52,
          left: 72,
          right: 72,
          height: 6,
          backgroundColor: 'rgba(255, 255, 255, 0.09)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${(progress * 100).toFixed(2)}%`,
            background: `linear-gradient(90deg, ${COLORS.cyan} 0%, ${COLORS.coral} 100%)`,
            boxShadow: `0 0 18px ${accentHex}`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
