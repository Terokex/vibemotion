import { AccentStyle, CONFIG } from './config';

export type AnimationType =
  | 'blurInRise'
  | 'perLetterStagger'
  | 'maskReveal'
  | 'trackingExpand'
  | 'wordCascade'
  | 'noneBurst';

export interface WordSpec {
  text: string;
  accent?: AccentStyle;
  fontWeight?: 300 | 400 | 600;
  fontSize?: number;
  opacity?: number;
  /** Optional relative start offset in seconds from scene.start */
  delaySec?: number;
  /** Optional absolute start time in seconds (set by audio alignment / scenes.json) */
  startSec?: number;
  /** Apply font-swap ("font roulette") effect */
  fontSwap?: {
    startOffsetSec: number;
    durationSec: number;
    intervalsSec: number[];
  };
  /** Fade opacity down while strengthening glow (Scene 6 "have died.") */
  ghostFade?: {
    targetOpacity: number;
    startOffsetSec: number;
    durationSec: number;
  };
  /** Stay slightly blurred and never fully resolve (Scene 9 "can't") */
  unresolvedBlurPx?: number;
  /** Render trailing ellipsis dots one by one */
  animatedEllipsis?: {
    dotDelaySec: number;
    startOffsetSec: number;
  };
}

export interface LineSpec {
  words: WordSpec[];
  fontSize: number;
  fontWeight?: 300 | 400 | 600;
  opacity?: number;
  delaySec?: number;
  /** Custom upward drift (px) for delayed reveal lines */
  driftUpPx?: number;
  /** Letter spacing base in em */
  trackingEm?: number;
}

export interface SceneSpec {
  id: string;
  index: number;
  start: number;
  end: number;
  animation: AnimationType;
  /** Apply subtle 0.96 -> 1.04 scale drift over scene lifetime */
  scaleDrift?: boolean;
  /** Soft exit duration in seconds (default CONFIG.durations.medium = 0.7) */
  exitDuration?: number;
  /** Cascade exit line by line (Scene 5) */
  orderedLineExit?: boolean;
  /** Gradually lose opacity over scene lifetime (Scene 5) */
  clinicalFadeTo?: number;
  backgroundState: 'white' | 'warmPink' | 'blackInvert';
  lines: LineSpec[];
}

export interface TimelineData {
  totalDurationSec: number;
  introEndSec: number;
  outroStartSec: number;
  inversionStartSec: number;
  inversionHoldEndSec: number;
  inversionEndSec: number;
  warmPinkStartSec: number;
  warmPinkEndSec: number;
  audioDriven: boolean;
  scenes: SceneSpec[];
}

export const DEFAULT_TIMELINE: TimelineData = {
  totalDurationSec: CONFIG.totalDurationSec,
  introEndSec: 4.0,
  outroStartSec: 34.0,
  // Scene 8 inversion: white -> black (28.0-28.4), hold black (28.4-29.55), black -> white (29.55-30.15)
  inversionStartSec: 28.0,
  inversionHoldEndSec: 29.55,
  inversionEndSec: 30.15,
  // Scene 6 warm pink tint: 20.2 -> 24.2
  warmPinkStartSec: 20.2,
  warmPinkEndSec: 24.2,
  audioDriven: false,
  scenes: [
    // Scene 1 | 4.2-7.2 | "Love isn't" / "something we invented."
    {
      id: 'scene-1',
      index: 1,
      start: 4.2,
      end: 7.2,
      animation: 'blurInRise',
      scaleDrift: true,
      exitDuration: CONFIG.durations.medium,
      backgroundState: 'white',
      lines: [
        {
          fontSize: 78,
          fontWeight: 300,
          delaySec: 0.0,
          words: [
            { text: 'Love', accent: 'grad-raspberry-pink', fontWeight: 600, fontSize: 108 },
            { text: "isn't", fontWeight: 300, fontSize: 78 },
          ],
        },
        {
          fontSize: 104,
          fontWeight: 400,
          delaySec: 0.3,
          words: [
            { text: 'something', fontWeight: 400 },
            { text: 'we', fontWeight: 300, opacity: 0.72 },
            { text: 'invented.', fontWeight: 400 },
          ],
        },
      ],
    },

    // Scene 2 | 7.2-10.2 | "It's..." then "observable," then "powerful."
    {
      id: 'scene-2',
      index: 2,
      start: 7.2,
      end: 10.2,
      animation: 'perLetterStagger',
      scaleDrift: true,
      exitDuration: CONFIG.durations.medium,
      backgroundState: 'white',
      lines: [
        {
          fontSize: 58,
          fontWeight: 300,
          opacity: 0.6,
          delaySec: 0.0,
          words: [{ text: "It's...", fontWeight: 300, opacity: 0.6 }],
        },
        {
          fontSize: 96,
          fontWeight: 400,
          delaySec: 0.8,
          words: [{ text: 'observable,', fontWeight: 400 }],
        },
        {
          fontSize: 168,
          fontWeight: 600,
          delaySec: 1.45,
          words: [{ text: 'powerful.', accent: 'navy', fontWeight: 600 }],
        },
      ],
    },

    // Scene 3 | 10.2-13.2 | "It has to" / "mean something."
    {
      id: 'scene-3',
      index: 3,
      start: 10.2,
      end: 13.5,
      animation: 'maskReveal',
      scaleDrift: true,
      exitDuration: CONFIG.durations.medium,
      backgroundState: 'white',
      lines: [
        {
          fontSize: 74,
          fontWeight: 300,
          delaySec: 0.0,
          words: [
            { text: 'It', fontWeight: 300, opacity: 0.65 },
            { text: 'has', fontWeight: 300, opacity: 0.8 },
            { text: 'to', fontWeight: 300, opacity: 0.65 },
          ],
        },
        {
          fontSize: 132,
          fontWeight: 600,
          delaySec: 0.12,
          words: [
            { text: 'mean', accent: 'grad-navy-raspberry', fontWeight: 600 },
            {
              text: 'something.',
              fontWeight: 400,
              fontSwap: {
                startOffsetSec: 0.5,
                durationSec: 2.0,
                intervalsSec: [0.1, 0.1, 0.12, 0.14, 0.16, 0.18, 0.2, 0.26, 0.34, 0.4],
              },
            },
          ],
        },
      ],
    },

    // Scene 4 | 13.2-15.7 | "Love has meaning," / "yes."
    {
      id: 'scene-4',
      index: 4,
      start: 13.5,
      end: 16.0,
      animation: 'trackingExpand',
      scaleDrift: true,
      exitDuration: CONFIG.durations.medium,
      backgroundState: 'white',
      lines: [
        {
          fontSize: 104,
          fontWeight: 400,
          delaySec: 0.0,
          words: [
            { text: 'Love', accent: 'raspberry', fontWeight: 600, fontSize: 126 },
            { text: 'has', fontWeight: 300, opacity: 0.72 },
            { text: 'meaning,', fontWeight: 400 },
          ],
        },
        {
          fontSize: 54,
          fontWeight: 300,
          opacity: 0.6,
          delaySec: 0.6,
          words: [{ text: 'yes.', fontWeight: 300, opacity: 0.6 }],
        },
      ],
    },

    // Scene 5 | 15.7-20.2 | "Social utility," / "social bonding," / "child-rearing..."
    {
      id: 'scene-5',
      index: 5,
      start: 15.8,
      end: 20.2,
      animation: 'wordCascade',
      scaleDrift: true,
      exitDuration: CONFIG.durations.medium,
      orderedLineExit: true,
      clinicalFadeTo: 0.78,
      backgroundState: 'white',
      lines: [
        {
          fontSize: 96,
          fontWeight: 400,
          opacity: 1.0,
          delaySec: 0.0,
          words: [
            { text: 'Social', fontWeight: 400 },
            { text: 'utility,', fontWeight: 400 },
          ],
        },
        {
          fontSize: 82,
          fontWeight: 300,
          opacity: 0.88,
          delaySec: 0.75,
          words: [
            { text: 'social', fontWeight: 300 },
            { text: 'bonding,', fontWeight: 300 },
          ],
        },
        {
          fontSize: 70,
          fontWeight: 300,
          opacity: 0.76,
          delaySec: 1.5,
          words: [{ text: 'child-rearing...', fontWeight: 300 }],
        },
      ],
    },

    // Scene 6 | 20.2-24.2 | "We love people" / "who have died."
    // Followed by ~1.0s empty frame (24.2 -> 25.2)
    {
      id: 'scene-6',
      index: 6,
      start: 20.2,
      end: 24.2,
      animation: 'trackingExpand',
      scaleDrift: true,
      exitDuration: CONFIG.durations.medium,
      backgroundState: 'warmPink',
      lines: [
        {
          fontSize: 102,
          fontWeight: 400,
          delaySec: 0.0,
          words: [
            { text: 'We', fontWeight: 300, opacity: 0.75 },
            {
              text: 'love',
              accent: 'pink',
              fontWeight: 600,
              fontSize: 124,
              ...(CONFIG.flags.FONT_SWAP_SECOND
                ? {
                    fontSwap: {
                      startOffsetSec: 0.3,
                      durationSec: 1.0,
                      intervalsSec: [0.08, 0.08, 0.1, 0.12, 0.14, 0.18, 0.3],
                    },
                  }
                : {}),
            },
            { text: 'people', fontWeight: 400 },
          ],
        },
        {
          fontSize: 108,
          fontWeight: 400,
          delaySec: 0.55,
          words: [
            { text: 'who', fontWeight: 300, opacity: 0.7 },
            {
              text: 'have',
              accent: 'navy',
              fontWeight: 600,
              ghostFade: { targetOpacity: 0.4, startOffsetSec: 1.4, durationSec: 1.6 },
            },
            {
              text: 'died.',
              accent: 'navy',
              fontWeight: 600,
              ghostFade: { targetOpacity: 0.4, startOffsetSec: 1.4, durationSec: 1.6 },
            },
          ],
        },
      ],
    },

    // Scene 7 | 25.2-28.0 | "Where's the social utility" / "in that?"
    // Exits cleanly by 28.0 so background inversion at 28.0-28.4 has ZERO text on screen
    {
      id: 'scene-7',
      index: 7,
      start: 25.2,
      end: 28.0,
      animation: 'maskReveal',
      scaleDrift: true,
      exitDuration: CONFIG.durations.short,
      backgroundState: 'white',
      lines: [
        {
          fontSize: 82,
          fontWeight: 400,
          delaySec: 0.0,
          words: [
            { text: "Where's", fontWeight: 400 },
            { text: 'the', fontWeight: 300, opacity: 0.65 },
            { text: 'social', fontWeight: 400 },
            { text: 'utility', fontWeight: 400 },
          ],
        },
        {
          fontSize: 112,
          fontWeight: 600,
          delaySec: 0.95,
          driftUpPx: 26,
          words: [
            { text: 'in', fontWeight: 300, opacity: 0.72 },
            { text: 'that?', fontWeight: 600 },
          ],
        },
      ],
    },

    // Scene 8 | 28.42-29.55 | "None."
    // Strictly inside black inversion hold (28.40 - 29.55)
    {
      id: 'scene-8',
      index: 8,
      start: 28.42,
      end: 29.55,
      animation: 'noneBurst',
      scaleDrift: false,
      exitDuration: 0.25,
      backgroundState: 'blackInvert',
      lines: [
        {
          fontSize: CONFIG.typography.noneWordSize,
          fontWeight: 600,
          delaySec: 0.0,
          words: [{ text: 'None.', accent: 'white', fontWeight: 600 }],
        },
      ],
    },

    // Scene 9 | 30.2-33.9 | "Maybe it means something more," / "something we can't..."
    // Starts after inversion back to white finishes (30.15), exits before outro fade (34.0)
    {
      id: 'scene-9',
      index: 9,
      start: 30.2,
      end: 33.9,
      animation: 'trackingExpand',
      scaleDrift: true,
      exitDuration: CONFIG.durations.medium,
      backgroundState: 'white',
      lines: [
        {
          fontSize: 80,
          fontWeight: 400,
          delaySec: 0.0,
          words: [
            { text: 'Maybe', fontWeight: 300, opacity: 0.78 },
            { text: 'it', fontWeight: 300, opacity: 0.65 },
            { text: 'means', fontWeight: 400 },
            { text: 'something', fontWeight: 400 },
            { text: 'more,', accent: 'raspberry', fontWeight: 600, fontSize: 96 },
          ],
        },
        {
          fontSize: 92,
          fontWeight: 400,
          delaySec: 0.95,
          words: [
            { text: 'something', fontWeight: 400, delaySec: 0.95 },
            { text: 'we', fontWeight: 300, opacity: 0.7, delaySec: 1.25 },
            {
              text: "can't",
              fontWeight: 400,
              delaySec: 1.55,
              unresolvedBlurPx: 4.5,
              animatedEllipsis: {
                startOffsetSec: 1.95,
                dotDelaySec: 0.24,
              },
            },
          ],
        },
      ],
    },
  ],
};
