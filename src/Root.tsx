import React from 'react';
import { Composition } from 'remotion';
import { PacerKinetic } from './PacerKinetic';
import { KineticLove, KineticLoveProps } from './kinetic-love/KineticLove';
import { CONFIG } from './kinetic-love/config';
import { DEFAULT_TIMELINE } from './kinetic-love/scenes';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="PacerKinetic"
        component={PacerKinetic}
        durationInFrames={360}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="KineticLove"
        component={KineticLove}
        durationInFrames={Math.round(DEFAULT_TIMELINE.totalDurationSec * CONFIG.fps)}
        fps={CONFIG.fps}
        width={CONFIG.width}
        height={CONFIG.height}
        defaultProps={{
          timeline: DEFAULT_TIMELINE,
          motionBlur: CONFIG.flags.MOTION_BLUR,
        }}
        calculateMetadata={({ props }: { props: KineticLoveProps }) => {
          const tl = props.timeline ?? DEFAULT_TIMELINE;
          return {
            durationInFrames: Math.round(tl.totalDurationSec * CONFIG.fps),
            fps: CONFIG.fps,
            width: CONFIG.width,
            height: CONFIG.height,
          };
        }}
      />
    </>
  );
};
