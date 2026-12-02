import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { BackgroundSystem } from './BackgroundSystem';
import { CONFIG } from './config';
import { ensureFontsLoaded } from './fonts';
import { DEFAULT_TIMELINE, TimelineData } from './scenes';
import { TextEngine } from './TextEngine';

export interface KineticLoveProps {
  timeline?: TimelineData;
  motionBlur?: boolean;
}

export const KineticLove: React.FC<KineticLoveProps> = ({
  timeline = DEFAULT_TIMELINE,
  motionBlur = CONFIG.flags.MOTION_BLUR,
}) => {
  ensureFontsLoaded();

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Optional 3-subframe accumulation motion blur when MOTION_BLUR is enabled
  const subframes = motionBlur ? [-0.35 / fps, 0, 0.35 / fps] : [0];

  return (
    <AbsoluteFill style={{ backgroundColor: CONFIG.palette.black, overflow: 'hidden' }}>
      <BackgroundSystem t={t} timeline={timeline} />
      {subframes.length === 1 ? (
        <TextEngine t={t} fps={fps} scenes={timeline.scenes} />
      ) : (
        subframes.map((dt, idx) => (
          <div
            key={idx}
            style={{
              position: 'absolute',
              inset: 0,
              opacity: 1 / subframes.length,
            }}
          >
            <TextEngine t={Math.max(0, t + dt)} fps={fps} scenes={timeline.scenes} />
          </div>
        ))
      )}
    </AbsoluteFill>
  );
};
