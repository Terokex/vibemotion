import { spring } from 'remotion';

export const SPRING_SLAM = {
  mass: 0.55,
  stiffness: 340,
  damping: 15,
};

export const SPRING_OVERSHOOT = {
  mass: 0.6,
  stiffness: 300,
  damping: 11,
};

export const SPRING_WIPE = {
  mass: 0.45,
  stiffness: 280,
  damping: 22,
};

export const snappySpring = (
  frame: number,
  fps: number,
  config = SPRING_SLAM,
  delay = 0
): number => {
  return spring({
    frame: Math.max(0, frame - delay),
    fps,
    config,
  });
};

/**
 * Deterministic high-energy camera shake that decays rapidly after an impact frame.
 */
export const getCameraShake = (
  frame: number,
  impactFrame: number,
  intensity = 16,
  duration = 16
): { x: number; y: number; rotate: number } => {
  const dt = frame - impactFrame;
  if (dt < 0 || dt > duration) {
    return { x: 0, y: 0, rotate: 0 };
  }
  const decay = Math.pow(1 - dt / duration, 2.2);
  const x = Math.sin(dt * 3.1) * intensity * decay;
  const y = Math.cos(dt * 4.3) * intensity * 0.75 * decay;
  const rotate = Math.sin(dt * 2.7) * (intensity * 0.07) * decay;
  return { x, y, rotate };
};

/**
 * Directional clip-path wipe reveal (0 = hidden, 1 = fully revealed).
 */
export const getWipeClipPath = (
  progress: number,
  direction: 'left' | 'right' | 'bottom' | 'top' = 'left'
): string => {
  const p = Math.max(0, Math.min(1, progress));
  const rem = (1 - p) * 100;
  switch (direction) {
    case 'left':
      return `inset(0% ${rem.toFixed(2)}% 0% 0%)`;
    case 'right':
      return `inset(0% 0% 0% ${rem.toFixed(2)}%)`;
    case 'bottom':
      return `inset(${rem.toFixed(2)}% 0% 0% 0%)`;
    case 'top':
      return `inset(0% 0% ${rem.toFixed(2)}% 0%)`;
  }
};
