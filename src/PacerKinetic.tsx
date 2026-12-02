import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Background } from './components/Background';
import { Shockwave } from './components/Shockwave';
import {
  SPRING_OVERSHOOT,
  SPRING_SLAM,
  SPRING_WIPE,
  getCameraShake,
  getWipeClipPath,
  snappySpring,
} from './motion';
import { COLORS, FONT_FAMILY } from './theme';

const BeatOne: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // "THE" — directional wipe from left
  const theWipe = snappySpring(frame, fps, SPRING_WIPE, 0);
  // "FITNESS" — snappy spring slam from above + scale overshoot
  const fitnessSpring = snappySpring(frame, fps, SPRING_SLAM, 6);
  const fitnessScale = interpolate(fitnessSpring, [0, 1], [1.75, 1]);
  const fitnessY = interpolate(fitnessSpring, [0, 1], [-120, 0]);
  // "GRAM" — hard emphasis cyan slam with overshoot
  const gramSpring = snappySpring(frame, fps, SPRING_OVERSHOOT, 18);
  const gramScale = interpolate(gramSpring, [0, 1], [2.25, 1]);
  const gramX = interpolate(gramSpring, [0, 1], [180, 0]);
  // Underline slash wipe
  const slashWipe = snappySpring(frame, fps, SPRING_WIPE, 22);

  // Fast directional exit whip (frames 76-85)
  const exitP = snappySpring(frame, fps, SPRING_WIPE, 76);
  const exitX = interpolate(exitP, [0, 1], [0, -1920]);

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: FONT_FAMILY,
        transform: `translateX(${exitX}px)`,
      }}
    >
      <Shockwave triggerFrame={18} color={COLORS.cyan} maxSize={1050} />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 10,
        }}
      >
        {/* Kicker: THE */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            clipPath: getWipeClipPath(theWipe, 'left'),
          }}
        >
          <div
            style={{
              width: 56,
              height: 8,
              backgroundColor: COLORS.cyan,
              boxShadow: `0 0 18px ${COLORS.cyan}`,
            }}
          />
          <span
            style={{
              fontSize: 56,
              fontWeight: 800,
              letterSpacing: '0.28em',
              color: COLORS.white,
              lineHeight: 1,
            }}
          >
            THE
          </span>
        </div>

        {/* Main lockup: FITNESS GRAM */}
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 32,
          }}
        >
          <span
            style={{
              fontSize: 178,
              fontWeight: 900,
              letterSpacing: '-0.03em',
              color: COLORS.white,
              lineHeight: 0.94,
              display: 'inline-block',
              opacity: frame >= 6 ? 1 : 0,
              transform: `translateY(${fitnessY}px) scale(${fitnessScale})`,
              transformOrigin: 'center center',
            }}
          >
            FITNESS
          </span>

          <span
            style={{
              fontSize: 178,
              fontWeight: 900,
              letterSpacing: '-0.03em',
              color: COLORS.cyan,
              lineHeight: 0.94,
              display: 'inline-block',
              opacity: frame >= 18 ? 1 : 0,
              transform: `translateX(${gramX}px) scale(${gramScale})`,
              transformOrigin: 'left center',
              textShadow: `0 0 42px rgba(0, 245, 212, 0.45)`,
            }}
          >
            GRAM
          </span>
        </div>

        {/* Dynamic accent underline wipe */}
        <div
          style={{
            width: '100%',
            height: 12,
            marginTop: 14,
            background: `linear-gradient(90deg, ${COLORS.cyan} 0%, ${COLORS.white} 100%)`,
            clipPath: getWipeClipPath(slashWipe, 'left'),
            boxShadow: `0 0 24px rgba(0, 245, 212, 0.5)`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const BeatTwo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // "PACER" — gigantic coral slam with overshoot + rotation snap
  const pacerSpring = snappySpring(frame, fps, SPRING_OVERSHOOT, 2);
  const pacerScale = interpolate(pacerSpring, [0, 1], [2.45, 1]);
  const pacerRotate = interpolate(pacerSpring, [0, 1], [-5, 0]);

  // Accent slash behind PACER
  const barWipe = snappySpring(frame, fps, SPRING_WIPE, 6);

  // "TEST" — crisp directional wipe from bottom + kinetic scale overshoot
  const testWipe = snappySpring(frame, fps, SPRING_WIPE, 16);
  const testPop = snappySpring(frame, fps, SPRING_OVERSHOOT, 16);
  const testScale = interpolate(testPop, [0, 1], [1.22, 1]);

  // Snappy exit wipe upward (frames 81-90)
  const exitP = snappySpring(frame, fps, SPRING_WIPE, 81);
  const exitY = interpolate(exitP, [0, 1], [0, -1080]);

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: FONT_FAMILY,
        transform: `translateY(${exitY}px)`,
      }}
    >
      <Shockwave triggerFrame={2} color={COLORS.coral} maxSize={1320} />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 18,
        }}
      >
        {/* PACER */}
        <div
          style={{
            fontSize: 248,
            fontWeight: 900,
            letterSpacing: '-0.04em',
            color: COLORS.coral,
            lineHeight: 0.88,
            opacity: frame >= 2 ? 1 : 0,
            transform: `scale(${pacerScale}) rotate(${pacerRotate}deg)`,
            textShadow: `0 0 58px rgba(255, 51, 102, 0.52)`,
          }}
        >
          PACER
        </div>

        {/* High-contrast divider bar */}
        <div
          style={{
            width: 820,
            height: 10,
            background: `linear-gradient(90deg, ${COLORS.coral} 0%, ${COLORS.cyan} 100%)`,
            clipPath: getWipeClipPath(barWipe, 'left'),
            boxShadow: `0 0 24px rgba(255, 51, 102, 0.45)`,
          }}
        />

        {/* TEST — directional wipe reveal from bottom */}
        <div
          style={{
            overflow: 'hidden',
            padding: '6px 24px',
          }}
        >
          <div
            style={{
              fontSize: 162,
              fontWeight: 900,
              letterSpacing: '0.18em',
              color: COLORS.white,
              lineHeight: 1,
              clipPath: getWipeClipPath(testWipe, 'bottom'),
              transform: `scale(${testScale})`,
            }}
          >
            TEST
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const BeatThree: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // "IS A" — fast directional wipe from left
  const isaWipe = snappySpring(frame, fps, SPRING_WIPE, 0);

  // "MULTI" — cyan kinetic overshoot pop
  const multiSpring = snappySpring(frame, fps, SPRING_OVERSHOOT, 12);
  const multiScale = interpolate(multiSpring, [0, 1], [0.35, 1]);
  const multiY = interpolate(multiSpring, [0, 1], [90, 0]);

  // "STAGE" — white directional wipe from right + snap
  const stageWipe = snappySpring(frame, fps, SPRING_WIPE, 24);
  const stageSpring = snappySpring(frame, fps, SPRING_SLAM, 24);
  const stageX = interpolate(stageSpring, [0, 1], [140, 0]);

  // Multi-stage stepped bars
  const step1 = snappySpring(frame, fps, SPRING_SLAM, 20);
  const step2 = snappySpring(frame, fps, SPRING_SLAM, 26);
  const step3 = snappySpring(frame, fps, SPRING_SLAM, 32);

  // Exit whip right (frames 81-90)
  const exitP = snappySpring(frame, fps, SPRING_WIPE, 81);
  const exitX = interpolate(exitP, [0, 1], [0, 1920]);

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: FONT_FAMILY,
        transform: `translateX(${exitX}px)`,
      }}
    >
      <Shockwave triggerFrame={12} color={COLORS.cyan} maxSize={920} />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 64,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 10,
          }}
        >
          {/* IS A */}
          <div
            style={{
              fontSize: 74,
              fontWeight: 800,
              letterSpacing: '0.24em',
              color: COLORS.white,
              clipPath: getWipeClipPath(isaWipe, 'left'),
              lineHeight: 1,
            }}
          >
            IS A
          </div>

          {/* MULTI */}
          <div
            style={{
              fontSize: 192,
              fontWeight: 900,
              letterSpacing: '-0.03em',
              color: COLORS.cyan,
              lineHeight: 0.9,
              opacity: frame >= 12 ? 1 : 0,
              transform: `translateY(${multiY}px) scale(${multiScale})`,
              transformOrigin: 'left center',
              textShadow: `0 0 46px rgba(0, 245, 212, 0.45)`,
            }}
          >
            MULTI
          </div>

          {/* STAGE */}
          <div
            style={{
              fontSize: 192,
              fontWeight: 900,
              letterSpacing: '-0.02em',
              color: COLORS.white,
              lineHeight: 0.9,
              clipPath: getWipeClipPath(stageWipe, 'right'),
              transform: `translateX(${stageX}px)`,
            }}
          >
            STAGE
          </div>
        </div>

        {/* Stepped athletic stage bars */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 18,
            height: 360,
            paddingBottom: 14,
          }}
        >
          {[
            { h: 120, color: COLORS.white, p: step1 },
            { h: 230, color: COLORS.cyan, p: step2 },
            { h: 340, color: COLORS.coral, p: step3 },
          ].map((bar, i) => (
            <div
              key={i}
              style={{
                width: 34,
                height: bar.h,
                backgroundColor: bar.color,
                transform: `scaleY(${Math.max(0, bar.p)})`,
                transformOrigin: 'bottom center',
                boxShadow: `0 0 24px ${bar.color}`,
              }}
            />
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const BeatFour: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // "AEROBIC" — cyan directional wipe + overshoot slide
  const aerobicWipe = snappySpring(frame, fps, SPRING_WIPE, 2);
  const aerobicSlide = snappySpring(frame, fps, SPRING_SLAM, 2);
  const aerobicX = interpolate(aerobicSlide, [0, 1], [-140, 0]);

  // "CAPACITY" — crisp white spring slam from right
  const capSpring = snappySpring(frame, fps, SPRING_SLAM, 16);
  const capX = interpolate(capSpring, [0, 1], [190, 0]);
  const capScale = interpolate(capSpring, [0, 1], [1.35, 1]);

  // "TEST" — coral mega slam finale with overshoot!
  const testSpring = snappySpring(frame, fps, SPRING_OVERSHOOT, 34);
  const testScale = interpolate(testSpring, [0, 1], [2.6, 1]);
  const testRotate = interpolate(testSpring, [0, 1], [4.5, 0]);

  // Finale accent underline
  const finaleBar = snappySpring(frame, fps, SPRING_WIPE, 40);

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: FONT_FAMILY,
      }}
    >
      <Shockwave triggerFrame={34} color={COLORS.coral} maxSize={1420} />
      <Shockwave triggerFrame={38} color={COLORS.cyan} maxSize={1080} />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
        }}
      >
        {/* AEROBIC */}
        <div
          style={{
            fontSize: 136,
            fontWeight: 900,
            letterSpacing: '0.06em',
            color: COLORS.cyan,
            lineHeight: 0.95,
            clipPath: getWipeClipPath(aerobicWipe, 'left'),
            transform: `translateX(${aerobicX}px)`,
            textShadow: `0 0 38px rgba(0, 245, 212, 0.45)`,
          }}
        >
          AEROBIC
        </div>

        {/* CAPACITY */}
        <div
          style={{
            fontSize: 158,
            fontWeight: 900,
            letterSpacing: '-0.02em',
            color: COLORS.white,
            lineHeight: 0.92,
            opacity: frame >= 16 ? 1 : 0,
            transform: `translateX(${capX}px) scale(${capScale})`,
          }}
        >
          CAPACITY
        </div>

        {/* TEST — hard emphasis finale */}
        <div
          style={{
            marginTop: 6,
            padding: '10px 44px',
            border: `6px solid ${COLORS.coral}`,
            backgroundColor: 'rgba(255, 51, 102, 0.12)',
            boxShadow: `0 0 54px rgba(255, 51, 102, 0.42)`,
            opacity: frame >= 34 ? 1 : 0,
            transform: `scale(${testScale}) rotate(${testRotate}deg)`,
          }}
        >
          <span
            style={{
              fontSize: 196,
              fontWeight: 900,
              letterSpacing: '0.14em',
              color: COLORS.coral,
              lineHeight: 0.92,
              display: 'block',
              textShadow: `0 0 36px rgba(255, 51, 102, 0.55)`,
            }}
          >
            TEST
          </span>
        </div>

        {/* Finale kinetic bar */}
        <div
          style={{
            width: 720,
            height: 8,
            marginTop: 14,
            background: `linear-gradient(90deg, ${COLORS.cyan} 0%, ${COLORS.coral} 100%)`,
            clipPath: getWipeClipPath(finaleBar, 'left'),
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export const PacerKinetic: React.FC = () => {
  const frame = useCurrentFrame();

  // Combine camera shakes on hard emphasis words:
  // 18 = GRAM, 87 = PACER, 187 = MULTI, 299 = finale TEST
  const shake1 = getCameraShake(frame, 18, 13, 14);
  const shake2 = getCameraShake(frame, 87, 24, 18);
  const shake3 = getCameraShake(frame, 187, 10, 12);
  const shake4 = getCameraShake(frame, 299, 26, 20);

  const camX = shake1.x + shake2.x + shake3.x + shake4.x;
  const camY = shake1.y + shake2.y + shake3.y + shake4.y;
  const camRotate = shake1.rotate + shake2.rotate + shake3.rotate + shake4.rotate;

  // Beat metadata for reactive HUD & radial glow
  let beatIndex = 1;
  let activeAccent: 'cyan' | 'coral' = 'cyan';
  if (frame >= 265) {
    beatIndex = 4;
    activeAccent = frame >= 299 ? 'coral' : 'cyan';
  } else if (frame >= 175) {
    beatIndex = 3;
    activeAccent = 'cyan';
  } else if (frame >= 85) {
    beatIndex = 2;
    activeAccent = 'coral';
  }

  // Sharp impact glow pulse on emphasis hits
  const impactFrames = [18, 87, 187, 299];
  const impactStrength = impactFrames.reduce((acc, hit) => {
    const dt = frame - hit;
    if (dt < 0 || dt > 22) return acc;
    return Math.max(acc, Math.pow(1 - dt / 22, 2));
  }, 0);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <Background
        activeAccent={activeAccent}
        beatIndex={beatIndex}
        totalBeats={4}
        impactStrength={impactStrength}
      />

      {/* Camera shake wrapper */}
      <AbsoluteFill
        style={{
          transform: `translate3d(${camX.toFixed(2)}px, ${camY.toFixed(2)}px, 0) rotate(${camRotate.toFixed(2)}deg)`,
        }}
      >
        <Sequence from={0} durationInFrames={85}>
          <BeatOne />
        </Sequence>

        <Sequence from={85} durationInFrames={90}>
          <BeatTwo />
        </Sequence>

        <Sequence from={175} durationInFrames={90}>
          <BeatThree />
        </Sequence>

        <Sequence from={265} durationInFrames={95}>
          <BeatFour />
        </Sequence>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
