import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { CONFIG } from './config';
import { KineticLove, KineticLoveProps } from './KineticLove';
import { DEFAULT_TIMELINE } from './scenes';

export const KineticLoveRoot: React.FC = () => {
  return (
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
  );
};

registerRoot(KineticLoveRoot);
