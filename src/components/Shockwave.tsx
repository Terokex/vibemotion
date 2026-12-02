import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { snappySpring } from '../motion';

interface ShockwaveProps {
  triggerFrame: number;
  color: string;
  maxSize?: number;
}

export const Shockwave: React.FC<ShockwaveProps> = ({
  triggerFrame,
  color,
  maxSize = 1150,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < triggerFrame || frame > triggerFrame + 36) {
    return null;
  }

  const p = snappySpring(
    frame,
    fps,
    { mass: 0.5, stiffness: 220, damping: 20 },
    triggerFrame
  );
  const size = interpolate(p, [0, 1], [140, maxSize]);
  const opacity = interpolate(frame - triggerFrame, [0, 4, 30], [0, 0.75, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const borderWidth = interpolate(p, [0, 1], [14, 2]);

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          border: `${borderWidth}px solid ${color}`,
          opacity,
          boxShadow: `0 0 40px ${color}`,
        }}
      />
    </AbsoluteFill>
  );
};
