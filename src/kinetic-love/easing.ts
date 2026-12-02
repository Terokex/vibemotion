/**
 * Strictly smooth, calm cubic-bezier easing functions.
 * No bounce, no elastic, no linear motion.
 */

export type EasingName =
  | 'easeOutExpo'
  | 'easeOutQuart'
  | 'easeInOutCubic'
  | 'easeInOutSine'
  | 'easeInCubic';

const clamp01 = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x);

function cubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const sampleX = (u: number) =>
    3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u;
  const sampleY = (u: number) =>
    3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
  const sampleDX = (u: number) =>
    3 * (1 - u) * (1 - u) * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u * u * (1 - x2);

  return (t: number): number => {
    const x = clamp01(t);
    if (x === 0 || x === 1) return x;
    let u = x;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(u) - x;
      if (Math.abs(err) < 1e-6) break;
      const dx = sampleDX(u);
      if (Math.abs(dx) < 1e-6) break;
      u -= err / dx;
    }
    if (u < 0 || u > 1 || Number.isNaN(u)) {
      let lo = 0;
      let hi = 1;
      u = x;
      for (let i = 0; i < 16; i++) {
        const mid = (lo + hi) * 0.5;
        if (sampleX(mid) < x) lo = mid;
        else hi = mid;
        u = mid;
      }
    }
    return clamp01(sampleY(u));
  };
}

export const easeOutExpo = cubicBezier(0.16, 1, 0.3, 1);
export const easeOutQuart = cubicBezier(0.25, 1, 0.5, 1);
export const easeInOutCubic = cubicBezier(0.65, 0, 0.35, 1);
export const easeInOutSine = cubicBezier(0.37, 0, 0.63, 1);
export const easeInCubic = cubicBezier(0.32, 0, 0.67, 0);

export const EASINGS: Record<EasingName, (t: number) => number> = {
  easeOutExpo,
  easeOutQuart,
  easeInOutCubic,
  easeInOutSine,
  easeInCubic,
};

export function progress(t: number, start: number, duration: number, easing: EasingName): number {
  if (duration <= 0) return t >= start ? 1 : 0;
  const raw = clamp01((t - start) / duration);
  return EASINGS[easing](raw);
}

export function lerp(a: number, b: number, p: number): number {
  return a + (b - a) * p;
}

export function lerpColor(hexA: string, hexB: string, p: number): string {
  const c = clamp01(p);
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const r = Math.round(ar + (br - ar) * c);
  const g = Math.round(ag + (bg - ag) * c);
  const bl = Math.round(ab + (bb - ab) * c);
  return `rgb(${r}, ${g}, ${bl})`;
}
