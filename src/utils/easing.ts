/** Ease-out quadratic: decelerating to zero velocity */
export function easeOut(t: number): number {
  return t * (2 - t);
}

/** Ease-in quadratic: accelerating from zero velocity */
export function easeIn(t: number): number {
  return t * t;
}

/** Ease-in-out quadratic */
export function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

/** Elastic ease-out for bounce effects */
export function elasticOut(t: number): number {
  if (t === 0 || t === 1) return t;
  const p = 0.3;
  return Math.pow(2, -10 * t) * Math.sin((t - p / 4) * (2 * Math.PI) / p) + 1;
}

/** Linear (identity) */
export function linear(t: number): number {
  return t;
}
